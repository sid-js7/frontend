import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
export const isObjectId = (id) => OBJECT_ID.test(String(id));
const idPath = (id) => {
  if (!isObjectId(id)) throw new Error('Invalid entry id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});
/** The backend's query schemas are strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

const api = baseApi.enhanceEndpoints({ addTagTypes: ['FinanceEntry', 'FinanceLimit', 'FinanceExpenses', 'Wallet', 'Dashboard'] });

/** Every entry moves platform wallets: refresh the list, the limit, expenses, wallets and the dashboard. */
const recorded = ['FinanceLimit', 'FinanceExpenses', 'Wallet', 'Dashboard', { type: 'FinanceEntry', id: 'LIST' }];

/**
 * Platform finance (backend: routes/v1/app/finance.route.js, super admins
 * only): the business's own money, recorded after it moved in the bank.
 * Each entry posts one ledger transaction; a wrong entry is voided (its
 * transaction reversed), never edited.
 */
export const financeApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** GET /app/finance/entries — newest first by the date the money moved. */
    listFinanceEntries: build.query({
      query: ({ page = 1, limit = 20, type, category, paidFrom, status, from, to } = {}) => ({
        url: '/app/finance/entries',
        params: compact({ page, limit, type, category, paidFrom, status, from, to })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'FinanceEntry', id: 'LIST' }, ...(res?.items ?? []).map((e) => ({ type: 'FinanceEntry', id: e._id }))]
    }),

    getFinanceEntry: build.query({
      query: (id) => `/app/finance/entries/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'FinanceEntry', id }]
    }),

    /** GET /app/finance/owner-withdrawals/limit → { cash, owed, reserve, freeCash, available } */
    getOwnerWithdrawalLimit: build.query({
      query: () => '/app/finance/owner-withdrawals/limit',
      transformResponse: unwrap,
      providesTags: ['FinanceLimit']
    }),

    /** GET /app/finance/expenses/summary → { range, total: { count, amount }, byCategory[] } */
    getExpenseSummary: build.query({
      query: ({ from, to } = {}) => ({ url: '/app/finance/expenses/summary', params: compact({ from, to }) }),
      transformResponse: unwrap,
      providesTags: ['FinanceExpenses']
    }),

    recordCapitalInjection: build.mutation({
      query: (body) => ({ url: '/app/finance/capital-injections', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: recorded
    }),

    recordExpense: build.mutation({
      query: (body) => ({ url: '/app/finance/expenses', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: recorded
    }),

    recordOwnerWithdrawal: build.mutation({
      query: (body) => ({ url: '/app/finance/owner-withdrawals', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: recorded
    }),

    /** POST /app/finance/entries/:id/void { reason } — reverses its ledger transaction. */
    voidFinanceEntry: build.mutation({
      query: ({ id, reason }) => ({ url: `/app/finance/entries/${idPath(id)}/void`, method: 'POST', body: { reason } }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [...recorded, { type: 'FinanceEntry', id }]
    })
  })
});

export const {
  useListFinanceEntriesQuery,
  useGetFinanceEntryQuery,
  useGetOwnerWithdrawalLimitQuery,
  useGetExpenseSummaryQuery,
  useRecordCapitalInjectionMutation,
  useRecordExpenseMutation,
  useRecordOwnerWithdrawalMutation,
  useVoidFinanceEntryMutation
} = financeApi;
