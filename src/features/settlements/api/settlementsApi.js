import { baseApi } from '@/shared/api/baseApi';

const GATEWAY_ID = /^setl_[A-Za-z0-9]{6,40}$/;
const gatewayPath = (id) => {
  if (!GATEWAY_ID.test(String(id))) throw new Error('Not a Razorpay settlement id');
  return encodeURIComponent(id);
};
/** The backend's query schema is strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

// Both calls wait on Razorpay (compare may read up to 10 pages).
const RAZORPAY_TIMEOUT_MS = 45_000;

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Settlements', 'Wallet', 'Dashboard', 'LedgerCheck'] });

/**
 * Razorpay settlements (backend: routes/v1/app/settlement.route.js, super
 * admins only): money Razorpay paid out from its balance (gateway cash) to
 * the business bank account (platform cash).
 */
export const settlementsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * GET /app/settlements/compare?from&to — Razorpay's settlements in the
     * range (default the last 7 days, at most 90), each with its state here:
     * { range, truncated, counts, items }. Reads Razorpay; saves nothing.
     */
    compareSettlements: build.query({
      query: ({ from, to } = {}) => ({ url: '/app/settlements/compare', params: compact({ from, to }), timeout: RAZORPAY_TIMEOUT_MS }),
      transformResponse: (res) => res?.data ?? null,
      providesTags: ['Settlements'],
      keepUnusedDataFor: 30
    }),

    /**
     * POST /app/settlements/:gatewayId/process — moves one settlement the
     * webhook missed from gateway cash to platform cash (once; a repeat
     * answers alreadyProcessed).
     */
    processSettlement: build.mutation({
      query: (gatewayId) => ({ url: `/app/settlements/${gatewayPath(gatewayId)}/process`, method: 'POST', timeout: RAZORPAY_TIMEOUT_MS }),
      transformResponse: (res) => ({ ...(res?.data ?? {}), message: res?.message ?? '' }),
      invalidatesTags: ['Settlements', 'Wallet', 'Dashboard', 'LedgerCheck']
    })
  })
});

export const { useCompareSettlementsQuery, useProcessSettlementMutation } = settlementsApi;
