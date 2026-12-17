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
/** Drops empty values: the backend's query schemas are strict. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

/** Uploads get longer than the default 15 s request timeout. */
const UPLOAD_TIMEOUT_MS = 90_000;

/** One image in "image", plus (create only) the JSON body in "data". */
function imageForm(image, data) {
  const form = new FormData();
  if (data !== undefined) form.append('data', JSON.stringify(data));
  form.append('image', image);
  return form;
}

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Match', 'Registration', 'Leaderboard', 'Dashboard'] });

/** Everything a status change can affect. */
const matchTags = (id) => [
  { type: 'Match', id },
  { type: 'Match', id: 'LIST' }
];
/** Actions that move money also change the dashboard's figures. */
const moneyTags = (id) => [...matchTags(id), { type: 'Registration', id }, 'Dashboard'];

/**
 * Admin match endpoints (backend: routes/v1/app/match.route.js,
 * register.route.js). Lifecycle:
 *
 *   open ─start→ live ─processing→ processing ─complete→ completed ─transfer-balance→ (escrow empty)
 *   open ─cancel→ cancelled (every active team refunded in the same step)
 *   live | processing ─cancel (reason required)→ cancelled, "voided", until any
 *     team is paid: every team is refunded, except (from processing) teams
 *     disqualified on the leaderboard, which forfeit their fee; refunded
 *     teams' leaderboard results become void
 */
export const matchesApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** GET /app/match → newest first. `fromDate` / `toDate` filter on creation time (ISO). */
    listMatches: build.query({
      query: ({ page = 1, limit = 20, status, game, mode, fromDate, toDate } = {}) => ({
        url: '/app/match',
        params: compact({ page, limit, status, game, mode, fromDate, toDate })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Match', id: 'LIST' }, ...(res?.items ?? []).map((m) => ({ type: 'Match', id: m._id }))]
    }),

    getMatch: build.query({
      query: (id) => `/app/match/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Match', id }]
    }),

    /**
     * multipart/form-data: the banner in "image" (required) and the match
     * fields as JSON in "data". The backend re-encodes the image to JPEG.
     */
    createMatch: build.mutation({
      query: ({ data, image }) => ({ url: '/app/match', method: 'POST', body: imageForm(image, data), timeout: UPLOAD_TIMEOUT_MS }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Match', id: 'LIST' }, 'Dashboard']
    }),

    /** Replaces the banner while the match is open or live. */
    updateMatchImage: build.mutation({
      query: ({ id, image }) => ({ url: `/app/match/${idPath(id)}/image`, method: 'PUT', body: imageForm(image), timeout: UPLOAD_TIMEOUT_MS }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => matchTags(id)
    }),

    /**
     * Uploads (or replaces) the final-standings screenshot while processing.
     * Completing the match requires it; a replaced one is kept as evidence.
     */
    uploadLeaderboardImage: build.mutation({
      query: ({ id, image }) => ({
        url: `/app/match/${idPath(id)}/leaderboard-image`,
        method: 'PUT',
        body: imageForm(image),
        timeout: UPLOAD_TIMEOUT_MS
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => matchTags(id)
    }),

    /** Partial edit of an open match: send only the changed fields. */
    updateMatch: build.mutation({
      query: ({ id, changes }) => ({ url: `/app/match/${idPath(id)}`, method: 'PUT', body: changes }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => matchTags(id)
    }),

    /** Only open or cancelled matches nobody ever registered for. → { id, matchId } */
    deleteMatch: build.mutation({
      query: (id) => ({ url: `/app/match/${idPath(id)}`, method: 'DELETE' }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Match', id: 'LIST' }, 'Dashboard']
    }),

    /** open → live. Free matches get their prize pool funded. → { match, prizeFunding, roomDetailsSent } */
    startMatch: build.mutation({
      query: ({ id, roomId, roomPassword }) => ({
        url: `/app/match/${idPath(id)}/start`,
        method: 'PUT',
        body: { roomId, roomPassword }
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => moneyTags(id)
    }),

    /**
     * live → processing. Every active team is put on the leaderboard in the
     * same step. → { match, leaderboard: { teams, created } }
     */
    processMatch: build.mutation({
      query: (id) => ({ url: `/app/match/${idPath(id)}/processing`, method: 'PUT' }),
      transformResponse: (res) => ({ match: res?.data ?? null, leaderboard: res?.meta?.leaderboard ?? null }),
      invalidatesTags: (_r, _e, id) => [...matchTags(id), { type: 'Leaderboard', id }]
    }),

    /** processing → completed, once the leaderboard image is in, every team has a result and every winner is paid. */
    completeMatch: build.mutation({
      query: (id) => ({ url: `/app/match/${idPath(id)}/complete`, method: 'PUT' }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, id) => [...moneyTags(id), { type: 'Leaderboard', id }]
    }),

    /**
     * Moves a completed match's leftover escrow out, once: paid match →
     * platform revenue; free match → back to platform expense.
     * → { match, amount, walletType, transaction }
     */
    transferBalance: build.mutation({
      query: (id) => ({ url: `/app/match/${idPath(id)}/transfer-balance`, method: 'PUT' }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, id) => moneyTags(id)
    }),

    /**
     * Cancels the match and every active team in the same step; on a
     * processing match it voids it (reason required).
     * → { match, cancelledFrom, cancelledRegistrations, refundedRegistrations, refundedAmount,
     *     forfeitedRegistrations, forfeitedAmount, prizeFundingReturned, notificationsSent }
     */
    cancelMatch: build.mutation({
      query: ({ id, reason }) => ({
        url: `/app/match/${idPath(id)}/cancel`,
        method: 'PUT',
        body: reason ? { reason } : {}
      }),
      transformResponse: unwrap,
      // Voiding from processing also marks the refunded teams' leaderboard results void.
      invalidatesTags: (_r, _e, { id }) => [...moneyTags(id), { type: 'Leaderboard', id }]
    }),

    /**
     * Cancels one team and refunds its entry (open match: the slot is freed;
     * cancelled match: a team left active).
     * → { registrationId, slot, amount, match: { status, filledSlots, totalSlots }, notificationSent }
     */
    cancelRegistration: build.mutation({
      query: ({ registrationId, reason }) => ({
        url: `/app/match/registrations/${idPath(registrationId)}/cancel`,
        method: 'POST',
        body: reason ? { reason } : {}
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { matchId }) => moneyTags(matchId)
    }),

    /** Resend to registrations and/or Telegram ids (max 100 each). → { notifiedCount, match } */
    resendRoomDetails: build.mutation({
      query: ({ id, registrationIds = [], telegramIds = [] }) => ({
        url: `/app/match/${idPath(id)}/resend-room-details`,
        method: 'PUT',
        body: { registrationIds, telegramIds }
      }),
      transformResponse: unwrap
    }),

    /** GET /app/register — teams of a match. `status`: 'paid' (active) | 'refund' | 'forfeited'. */
    listRegistrations: build.query({
      query: ({ matchId, page = 1, limit = 25, status, telegramId }) => ({
        url: '/app/register',
        params: compact({ match: idPath(matchId), page, limit, status, telegramId })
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
  useUpdateMatchImageMutation,
  useUploadLeaderboardImageMutation,
  useUpdateMatchMutation,
  useDeleteMatchMutation,
  useStartMatchMutation,
  useProcessMatchMutation,
  useCompleteMatchMutation,
  useTransferBalanceMutation,
  useCancelMatchMutation,
  useCancelRegistrationMutation,
  useResendRoomDetailsMutation,
  useListRegistrationsQuery
} = matchesApi;

export const isObjectId = (id) => OBJECT_ID.test(String(id));
