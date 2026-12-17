import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid id');
  return encodeURIComponent(id);
};

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Leaderboard', 'Match', 'TopWinners'] });

export const leaderboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * Teams on a match's board. The backend fills it when the match moves to
     * processing; before that it is empty (an old backend answered 404, which
     * is read as an empty board too). A match voided from processing keeps
     * its board: refunded teams have result `void`.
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

    /**
     * Saves one team's result (match processing, team not paid): rank and
     * per-player kills, and `isDisqualified` — `true` with a `reason`
     * (3–300 chars, no rank) disqualifies, `false` (no reason) reinstates.
     */
    updateLeaderboardTeam: build.mutation({
      query: ({ id, rank, players, isDisqualified, reason }) => ({
        url: '/app/leaderboard',
        method: 'PUT',
        body: {
          id: idPath(id) && id,
          rank,
          players,
          ...(isDisqualified === undefined ? {} : { isDisqualified }),
          ...(reason === undefined ? {} : { reason })
        }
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
        { type: 'Match', id: matchId },
        'TopWinners'
      ]
    }),

    /**
     * GET /app/leaderboard/top-winners — players ranked by winnings paid to
     * them this week (Monday 00:00 India time onward): { week, winners }.
     */
    getTopWinners: build.query({
      query: () => '/app/leaderboard/top-winners',
      transformResponse: (res) => res?.data ?? { week: null, winners: [] },
      providesTags: ['TopWinners']
    })
  })
});

export const {
  useGetLeaderboardQuery,
  useUpdateLeaderboardTeamMutation,
  useSettleTeamMutation,
  useGetTopWinnersQuery
} = leaderboardApi;
