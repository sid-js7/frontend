import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid id');
  return encodeURIComponent(id);
};

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Leaderboard'] });

export const leaderboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Teams on a match's board. The backend answers 404 when none exist yet; that is an empty board. */
    getLeaderboard: build.query({
      async queryFn(matchId, _api, _extra, baseQuery) {
        const res = await baseQuery(`/app/leaderboard/${idPath(matchId)}`);
        if (res.error?.status === 404) return { data: [] };
        if (res.error) return { error: res.error };
        return { data: Array.isArray(res.data?.data) ? res.data.data : [] };
      },
      providesTags: (_r, _e, matchId) => [{ type: 'Leaderboard', id: matchId }]
    }),

    /** Imports every paid team that isn't on the board yet (match must be live). */
    generateLeaderboard: build.mutation({
      query: (matchId) => ({ url: `/app/leaderboard/${idPath(matchId)}/generate`, method: 'POST' }),
      transformResponse: (res) => res?.data ?? null,
      invalidatesTags: (_r, _e, matchId) => [{ type: 'Leaderboard', id: matchId }]
    }),

    /** Saves one team's rank and per-player kills (match must be processing). */
    updateLeaderboardTeam: build.mutation({
      query: ({ id, rank, players }) => ({
        url: '/app/leaderboard',
        method: 'PUT',
        body: { id: idPath(id) && id, rank, players }
      }),
      transformResponse: (res) => res?.data ?? null,
      invalidatesTags: (_r, _e, { matchId }) => [{ type: 'Leaderboard', id: matchId }]
    })
  })
});

export const { useGetLeaderboardQuery, useGenerateLeaderboardMutation, useUpdateLeaderboardTeamMutation } = leaderboardApi;
