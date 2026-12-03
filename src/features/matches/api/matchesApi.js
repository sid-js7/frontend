import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
/** Guards path segments: only real Mongo ids ever reach the URL. */
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Match', 'Registration', 'Leaderboard'] });

/** Everything a status change can affect. */
const matchTags = (id) => [
  { type: 'Match', id },
  { type: 'Match', id: 'LIST' }
];

/** PUT /app/match/:id/<action> with no body. */
const lifecycle = (build, action) =>
  build.mutation({
    query: (id) => ({ url: `/app/match/${idPath(id)}/${action}`, method: 'PUT' }),
    transformResponse: unwrap,
    invalidatesTags: (_r, _e, id) => [...matchTags(id), { type: 'Leaderboard', id }]
  });

export const matchesApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** GET /app/match — the query schema is strict, so only known filters are sent. */
    listMatches: build.query({
      query: ({ page = 1, limit = 15, status, game, mode } = {}) => ({
        url: '/app/match',
        params: { page, limit, ...(status && { status }), ...(game && { game }), ...(mode && { mode }) }
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Match', id: 'LIST' }, ...(res?.items ?? []).map((m) => ({ type: 'Match', id: m._id }))]
    }),

    getMatch: build.query({
      query: (id) => `/app/match/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Match', id }]
    }),

    createMatch: build.mutation({
      query: (body) => ({ url: '/app/match', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Match', id: 'LIST' }]
    }),

    /** Partial edit of an open match: send only the changed fields. */
    updateMatch: build.mutation({
      query: ({ id, changes }) => ({ url: `/app/match/${idPath(id)}`, method: 'PUT', body: changes }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => matchTags(id)
    }),

    /** Only open or cancelled matches nobody ever registered for. */
    deleteMatch: build.mutation({
      query: (id) => ({ url: `/app/match/${idPath(id)}`, method: 'DELETE' }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Match', id: 'LIST' }]
    }),

    /** → { match, prizeFunding, roomDetailsSent } */
    startMatch: build.mutation({
      query: ({ id, roomId, roomPassword }) => ({
        url: `/app/match/${idPath(id)}/start`,
        method: 'PUT',
        body: { roomId, roomPassword }
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => matchTags(id)
    }),

    /**
     * live → processing. The backend adds every active team to the leaderboard
     * in the same step. → { match, leaderboard: { teams, created } }
     */
    processMatch: build.mutation({
      query: (id) => ({ url: `/app/match/${idPath(id)}/processing`, method: 'PUT' }),
      transformResponse: (res) => ({ match: res?.data ?? null, leaderboard: res?.meta?.leaderboard ?? null }),
      invalidatesTags: (_r, _e, id) => [...matchTags(id), { type: 'Leaderboard', id }]
    }),
    completeMatch: lifecycle(build, 'complete'),

    /**
     * Cancels the match and every active team in the same step; paid entries
     * are refunded, free ones just cancelled.
     * → { match, cancelledRegistrations, refundedRegistrations, refundedAmount, prizeFundingReturned, notificationsSent }
     */
    cancelMatch: build.mutation({
      query: ({ id, reason }) => ({
        url: `/app/match/${idPath(id)}/cancel`,
        method: 'PUT',
        body: reason ? { reason } : {}
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [...matchTags(id), { type: 'Registration', id }]
    }),

    /**
     * Cancels one team and refunds its entry (open match: the slot is freed
     * and the match stays open; cancelled match: a leftover active team).
     * → { registrationId, slot, amount, match: { status, filledSlots, totalSlots }, notificationSent }
     */
    cancelRegistration: build.mutation({
      query: ({ registrationId, reason }) => ({
        url: `/app/match/registrations/${idPath(registrationId)}/cancel`,
        method: 'POST',
        body: reason ? { reason } : {}
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { matchId }) => [...matchTags(matchId), { type: 'Registration', id: matchId }]
    }),

    resendRoomDetails: build.mutation({
      query: ({ id, registrationIds }) => ({
        url: `/app/match/${idPath(id)}/resend-room-details`,
        method: 'PUT',
        body: { registrationIds }
      }),
      transformResponse: unwrap
    }),

    listRegistrations: build.query({
      query: ({ matchId, page = 1, limit = 25 }) => ({
        url: '/app/register',
        params: { match: idPath(matchId), page, limit }
      }),
      transformResponse: unwrapPage,
      providesTags: (_r, _e, { matchId }) => [{ type: 'Registration', id: matchId }]
    })
  })
});

export const {
  useListMatchesQuery,
  useGetMatchQuery,
  useCreateMatchMutation,
  useUpdateMatchMutation,
  useDeleteMatchMutation,
  useStartMatchMutation,
  useProcessMatchMutation,
  useCompleteMatchMutation,
  useCancelMatchMutation,
  useCancelRegistrationMutation,
  useResendRoomDetailsMutation,
  useListRegistrationsQuery
} = matchesApi;

export const isObjectId = (id) => OBJECT_ID.test(String(id));
