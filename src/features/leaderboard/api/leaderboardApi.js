import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid id');
  return encodeURIComponent(id);
};

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Leaderboard', 'Match'] });

export const leaderboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * Teams on a match's board. The backend fills it when the match moves to
     * processing; before that it answers 404, which is an empty board.
     */
    getLeaderboard: build.query({
      async queryFn(matchId, _api, _extra, baseQuery) {
        const res = await baseQuery(`/app/leaderboard/${idPath(matchId)}`);
        if (res.error?.status === 404) return { data: [] };
        if (res.error) return { error: res.error };
        return { data: Array.isArray(res.data?.data) ? res.data.data : [] };
      },
      providesTags: (_r, _e, matchId) => [{ type: 'Leaderboard', id: matchId }]
    }),

    /** Saves one team's rank and per-player kills (match processing, team not settled). */
    updateLeaderboardTeam: build.mutation({
      query: ({ id, rank, players }) => ({
        url: '/app/leaderboard',
        method: 'PUT',
        body: { id: idPath(id) && id, rank, players }
      }),
      transformResponse: (res) => res?.data ?? null,
      invalidatesTags: (_r, _e, { matchId }) => [{ type: 'Leaderboard', id: matchId }]
    }),

    /**
     * Pays one team its saved winnings from the match prize pool and locks
     * its result (PUT /app/match-settlement/:leaderboardId/settlement).
     * The winner gets a Telegram message after it commits.
     * → { team, transaction, cashWin, bonusWin, payout, balances, notificationSent }
     */
    settleTeam: build.mutation({
      query: ({ id }) => ({ url: `/app/match-settlement/${idPath(id)}/settlement`, method: 'PUT' }),
      transformResponse: (res) => res?.data ?? null,
      invalidatesTags: (_r, _e, { matchId }) => [
        { type: 'Leaderboard', id: matchId },
        { type: 'Match', id: matchId }
      ]
    })
  })
});

export const {
  useGetLeaderboardQuery,
  useUpdateLeaderboardTeamMutation,
  useSettleTeamMutation
} = leaderboardApi;
