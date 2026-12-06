import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
/** Only real Mongo ids ever reach a URL. */
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid id');
  return encodeURIComponent(id);
};
export const isObjectId = (id) => OBJECT_ID.test(String(id));

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});
/** The backend's query schemas are strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Wallet', 'LedgerCheck'] });

/**
 * Admin wallet + ledger endpoints (backend: routes/v1/app/wallet.route.js,
 * transaction.route.js). Read-only: balances only change through payments,
 * matches, settlements and referrals.
 */
export const walletsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** GET /app/wallet/overview → [{ _id: { ownerType, walletType }, totalBalance, walletCount }] */
    getWalletOverview: build.query({
      query: () => '/app/wallet/overview',
      transformResponse: (res) => (Array.isArray(res?.data) ? res.data : []),
      providesTags: [{ type: 'Wallet', id: 'OVERVIEW' }]
    }),

    /** GET /app/wallet — newest first, exact filters. */
    listWallets: build.query({
      query: ({ page = 1, limit = 20, walletType, accountType, ownerType, owner, status } = {}) => ({
        url: '/app/wallet',
        params: compact({ page, limit, walletType, accountType, ownerType, owner, status })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Wallet', id: 'LIST' }, ...(res?.items ?? []).map((w) => ({ type: 'Wallet', id: w._id }))]
    }),

    getWallet: build.query({
      query: (id) => `/app/wallet/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Wallet', id }]
    }),

    /** GET /app/wallet/:id/transactions — `from` / `to` are ISO instants. */
    getWalletTransactions: build.query({
      query: ({ id, page = 1, limit = 20, event, from, to }) => ({
        url: `/app/wallet/${idPath(id)}/transactions`,
        params: compact({ page, limit, event, from, to })
      }),
      transformResponse: unwrapPage,
      providesTags: (_r, _e, { id }) => [{ type: 'Wallet', id: `TX:${id}` }]
    }),

    /** Stored balance vs its ledger entries. → { consistent, stored, ledger, difference, ... } */
    verifyWallet: build.query({
      query: (id) => `/app/wallet/${idPath(id)}/verify`,
      transformResponse: unwrap,
      keepUnusedDataFor: 0
    }),

    /** The last full ledger check, or null when none ran in the last 7 days. */
    getLedgerCheck: build.query({
      query: () => '/app/wallet/ledger-check',
      transformResponse: unwrap,
      providesTags: ['LedgerCheck']
    }),

    /** Queues a check (202); one already queued or running is reused. → { jobId } */
    requestLedgerCheck: build.mutation({
      query: () => ({ url: '/app/wallet/ledger-check', method: 'POST' }),
      transformResponse: unwrap
    }),

    /**
     * GET /app/transaction — newest first, each entry's wallet populated.
     * `userId` keeps those touching the player's wallets; `walletId` one
     * wallet; `refType` + `refId` what it belongs to. `from` / `to` ISO.
     */
    listTransactions: build.query({
      query: ({ page = 1, limit = 25, userId, walletId, event, refType, refId, from, to } = {}) => ({
        url: '/app/transaction',
        params: compact({ page, limit, userId, walletId, event, refType, refId, from, to })
      }),
      transformResponse: unwrapPage,
      providesTags: [{ type: 'Wallet', id: 'TX' }]
    }),

    /** One transaction with each entry's wallet, and its reversal if any. */
    getTransaction: build.query({
      query: (id) => `/app/transaction/${idPath(id)}`,
      transformResponse: unwrap
    })
  })
});

export const {
  useGetWalletOverviewQuery,
  useListWalletsQuery,
  useGetWalletQuery,
  useGetWalletTransactionsQuery,
  useLazyVerifyWalletQuery,
  useGetLedgerCheckQuery,
  useRequestLedgerCheckMutation,
  useListTransactionsQuery,
  useGetTransactionQuery
} = walletsApi;
