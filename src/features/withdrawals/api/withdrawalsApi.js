import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
export const isObjectId = (id) => OBJECT_ID.test(String(id));

/** Only real Mongo ids ever reach a URL. */
const idPath = (id) => {
  if (!isObjectId(id)) throw new Error('Invalid withdrawal id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});
/** The backend's query schemas are strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Withdrawal', 'Wallet', 'Dashboard', 'Player', 'PlayerActivity'] });

/**
 * Every action changes the withdrawal and the queue; paying or rejecting
 * also moves ledger money (payout hold → platform cash, or back to the
 * player), so wallets, the dashboard and the player refresh too.
 */
const changed = (res, _e, arg) => {
  const id = typeof arg === 'string' ? arg : arg?.id;
  const userId = res?.userId?._id ?? res?.userId;
  return [
    { type: 'Withdrawal', id },
    { type: 'Withdrawal', id: 'LIST' },
    'Wallet',
    'Dashboard',
    ...(userId ? [{ type: 'Player', id: String(userId) }, { type: 'PlayerActivity', id: String(userId) }] : [])
  ];
};

/**
 * Admin withdrawal endpoints (backend: routes/v1/app/withdrawal.route.js).
 * Players request from the bot (cash is held at once). An admin claims one,
 * sends the money by UPI by hand, then marks it paid with the UTR. Only the
 * claimer or a super admin can then pay, reject or release it.
 */
export const withdrawalsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * GET /app/withdrawal. `order: 'oldest'` is the queue order; `search`
     * is a UTR or a withdrawal id; `from` / `to` ISO request dates.
     */
    listWithdrawals: build.query({
      query: ({ page = 1, limit = 25, status, userId, claimedBy, from, to, search, order } = {}) => ({
        url: '/app/withdrawal',
        params: compact({ page, limit, status, userId, claimedBy, from, to, search, order })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Withdrawal', id: 'LIST' }, ...(res?.items ?? []).map((w) => ({ type: 'Withdrawal', id: w._id }))]
    }),

    /** One withdrawal with its player, staff and `upiChangedSinceRequest`. */
    getWithdrawal: build.query({
      query: (id) => `/app/withdrawal/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Withdrawal', id }]
    }),

    /** requested → processing (yours). Refused for a banned player or low platform cash. */
    claimWithdrawal: build.mutation({
      query: (id) => ({ url: `/app/withdrawal/${idPath(id)}/claim`, method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: changed
    }),

    /** processing → requested, unpaid. */
    releaseWithdrawal: build.mutation({
      query: (id) => ({ url: `/app/withdrawal/${idPath(id)}/release`, method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: changed
    }),

    /** processing → paid. `utr` 10–30 letters/digits; `paidAt` ISO, not in the future. */
    markWithdrawalPaid: build.mutation({
      query: ({ id, utr, paidAt, note }) => ({
        url: `/app/withdrawal/${idPath(id)}/paid`,
        method: 'POST',
        body: compact({ utr, paidAt, note })
      }),
      transformResponse: unwrap,
      invalidatesTags: changed
    }),

    /** requested / processing → rejected; the amount goes back to the player's cash. */
    rejectWithdrawal: build.mutation({
      query: ({ id, reason }) => ({ url: `/app/withdrawal/${idPath(id)}/reject`, method: 'POST', body: { reason } }),
      transformResponse: unwrap,
      invalidatesTags: changed
    })
  })
});

export const {
  useListWithdrawalsQuery,
  useGetWithdrawalQuery,
  useClaimWithdrawalMutation,
  useReleaseWithdrawalMutation,
  useMarkWithdrawalPaidMutation,
  useRejectWithdrawalMutation
} = withdrawalsApi;
