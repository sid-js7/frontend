import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
/** Guards path segments: only real Mongo ids ever reach the URL. */
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid match id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Match', 'Registration'] });

/** Lifecycle actions share one shape: PUT /app/match/:id/<action>. */
const lifecycle = (build, action) =>
  build.mutation({
    query: (id) => ({ url: `/app/match/${idPath(id)}/${action}`, method: 'PUT' }),
    transformResponse: unwrap,
    invalidatesTags: (_r, _e, id) => [{ type: 'Match', id }, { type: 'Match', id: 'LIST' }]
  });

export const matchesApi = api.injectEndpoints({
  endpoints: (build) => ({
    listMatches: build.query({
      query: ({ page = 1, limit = 15, status } = {}) => ({
        url: '/app/match',
        params: { page, limit, ...(status ? { status } : {}) }
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [
        { type: 'Match', id: 'LIST' },
        ...(res?.items ?? []).map((m) => ({ type: 'Match', id: m._id }))
      ]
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

    /** Only title and schedule are editable (see EditMatchDialog for why). */
    updateMatch: build.mutation({
      query: ({ id, title, registrationClose, matchStart }) => ({
        url: `/app/match/${idPath(id)}`,
        method: 'PUT',
        body: { title, registrationClose, matchStart }
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Match', id }, { type: 'Match', id: 'LIST' }]
    }),

    startMatch: build.mutation({
      query: ({ id, roomId, roomPassword }) => ({
        url: `/app/match/${idPath(id)}/start`,
        method: 'PUT',
        body: { roomId, roomPassword }
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Match', id }, { type: 'Match', id: 'LIST' }]
    }),

    processMatch: lifecycle(build, 'processing'),
    completeMatch: lifecycle(build, 'complete'),
    cancelMatch: lifecycle(build, 'cancel'),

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
  useStartMatchMutation,
  useProcessMatchMutation,
  useCompleteMatchMutation,
  useCancelMatchMutation,
  useResendRoomDetailsMutation,
  useListRegistrationsQuery
} = matchesApi;

export const isObjectId = (id) => OBJECT_ID.test(String(id));
