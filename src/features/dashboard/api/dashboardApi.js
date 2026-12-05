import { baseApi } from '@/shared/api/baseApi';

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Dashboard'] });
const unwrap = (res) => res?.data ?? null;

/**
 * `nonce` > 0 asks the backend to recompute instead of serving its Redis
 * cache (`refresh=true`); a new nonce is a new cache entry here, so pressing
 * Refresh fetches once and later renders reuse the result.
 */
const refreshParam = (nonce) => (nonce ? { refresh: 'true' } : {});
const rangeParams = ({ from, to }) => ({ ...(from && { from }), ...(to && { to }) });

export const dashboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Financial position now + health alerts. */
    getDashboardSummary: build.query({
      query: ({ nonce = 0 } = {}) => ({ url: '/app/dashboard/summary', params: refreshParam(nonce) }),
      transformResponse: unwrap,
      providesTags: ['Dashboard']
    }),

    /** Money moved per day / week / month in an India-time range. */
    getDashboardFlows: build.query({
      query: ({ from, to, groupBy = 'day', nonce = 0 }) => ({
        url: '/app/dashboard/flows',
        params: { ...rangeParams({ from, to }), groupBy, ...refreshParam(nonce) }
      }),
      transformResponse: unwrap,
      providesTags: ['Dashboard']
    }),

    /** Deposit funnel for deposits created in the range. */
    getDashboardPayments: build.query({
      query: ({ from, to, nonce = 0 }) => ({
        url: '/app/dashboard/payments',
        params: { ...rangeParams({ from, to }), ...refreshParam(nonce) }
      }),
      transformResponse: unwrap,
      providesTags: ['Dashboard']
    }),

    /** Tournament economics for matches starting in the range. */
    getDashboardTournaments: build.query({
      query: ({ from, to, nonce = 0 }) => ({
        url: '/app/dashboard/tournaments',
        params: { ...rangeParams({ from, to }), ...refreshParam(nonce) }
      }),
      transformResponse: unwrap,
      providesTags: ['Dashboard']
    })
  })
});

export const {
  useGetDashboardSummaryQuery,
  useGetDashboardFlowsQuery,
  useGetDashboardPaymentsQuery,
  useGetDashboardTournamentsQuery
} = dashboardApi;
