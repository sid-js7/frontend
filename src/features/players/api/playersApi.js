import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
export const isObjectId = (id) => OBJECT_ID.test(String(id));

/** Only real Mongo ids ever reach a URL. */
const idPath = (id) => {
  if (!isObjectId(id)) throw new Error('Invalid player id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});
/** The backend's query schemas are strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

const api = baseApi.enhanceEndpoints({
  addTagTypes: ['Player', 'PlayerActivity', 'Dashboard', 'Wallet', 'Match', 'Registration', 'Withdrawal']
});

/** A ban changes the player, their list row, their activity log and the dashboard counts. */
const banTags = (_r, _e, { id }) => [
  { type: 'Player', id },
  { type: 'Player', id: 'LIST' },
  { type: 'PlayerActivity', id },
  'Dashboard'
];
/**
 * A ban also freezes money: open-match entries are refunded (wallets,
 * matches, registrations) and unclaimed withdrawals returned.
 */
const freezeTags = (res, e, arg) => [
  ...banTags(res, e, arg),
  ...(res?.freeze ? ['Wallet', 'Match', 'Registration', 'Withdrawal'] : [])
];

/**
 * Admin player endpoints (backend: routes/v1/app/user.route.js). Players
 * are Telegram accounts; admins can look them up, read their history and
 * ban or unban them. Banning freezes their money (see banPlayer).
 */
export const playersApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * GET /app/user — newest first. `search` is a Telegram id or email
     * (exact), or the start of a username / first name. `banned` and
     * `verified` are 'true' | 'false'; `from` / `to` ISO join dates.
     */
    listPlayers: build.query({
      query: ({ page = 1, limit = 25, search, banned, verified, from, to } = {}) => ({
        url: '/app/user',
        params: compact({ page, limit, search, banned, verified, from, to })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Player', id: 'LIST' }, ...(res?.items ?? []).map((p) => ({ type: 'Player', id: p._id }))]
    }),

    /** One player with profile, wallets and `referral: { referredBy, referrals }`. */
    getPlayer: build.query({
      query: (id) => `/app/user/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Player', id }]
    }),

    /** The player's audit log, newest first. */
    getPlayerActivity: build.query({
      query: ({ id, page = 1, limit = 20, action }) => ({
        url: `/app/user/${idPath(id)}/activity`,
        params: compact({ page, limit, action })
      }),
      transformResponse: unwrapPage,
      providesTags: (_r, _e, { id }) => [{ type: 'PlayerActivity', id }]
    }),

    /**
     * Every bot request is refused from now on; the player is told on
     * Telegram. In the same step their teams in open matches are refunded and
     * their unclaimed withdrawals returned to their cash wallet.
     * → player + freeze: { refundedEntries: { count, amount }, returnedWithdrawals: { count, amount },
     *   claimedWithdrawals } (amounts in paise; claimed withdrawals stay with the admin who claimed them)
     */
    banPlayer: build.mutation({
      query: ({ id, reason }) => ({ url: `/app/user/${idPath(id)}/ban`, method: 'POST', body: { reason } }),
      transformResponse: unwrap,
      invalidatesTags: freezeTags
    }),

    unbanPlayer: build.mutation({
      query: ({ id }) => ({ url: `/app/user/${idPath(id)}/unban`, method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: banTags
    })
  })
});

export const {
  useListPlayersQuery,
  useGetPlayerQuery,
  useGetPlayerActivityQuery,
  useBanPlayerMutation,
  useUnbanPlayerMutation
} = playersApi;
