import { baseApi } from '@/shared/api/baseApi';

import { LINK_ID_REGEX } from '../config/payment.config';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
export const isObjectId = (id) => OBJECT_ID.test(String(id));

/** Only real ids ever reach a URL. */
const idPath = (id) => {
  if (!isObjectId(id)) throw new Error('Invalid deposit id');
  return encodeURIComponent(id);
};
const linkPath = (id) => {
  if (!LINK_ID_REGEX.test(String(id))) throw new Error('Invalid payment link id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});
/** The backend's query schemas are strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));
/** Sync result + the server's message (it words the outcome). */
const withMessage = (res) => ({ ...(res?.data ?? {}), message: res?.message ?? null });

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Payment', 'PaymentLink', 'Wallet', 'Dashboard'] });

/** A sync can credit a wallet: refresh the deposit, the list, wallets and the dashboard. */
const syncTags = (res) => [
  { type: 'Payment', id: 'LIST' },
  ...(res?.payment?._id ? [{ type: 'Payment', id: res.payment._id }] : []),
  ...(res?.payment?.paymentEventId ? [{ type: 'PaymentLink', id: res.payment.paymentEventId }] : []),
  'Wallet',
  'Dashboard'
];

/**
 * Admin deposit endpoints (backend: routes/v1/app/payment.route.js).
 * Deposits are Razorpay payment links the bot creates; the webhook credits
 * them, a reconcile job catches misses, and "sync" asks Razorpay now and
 * credits it if Razorpay says paid (safe to repeat).
 */
export const paymentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * GET /app/payment — newest first. `search` matches our deposit id, the
     * Razorpay link id (plink_…) or payment id (pay_…) exactly.
     */
    listPayments: build.query({
      query: ({ page = 1, limit = 20, status, userId, from, to, search } = {}) => ({
        url: '/app/payment',
        params: compact({ page, limit, status, userId, from, to, search })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Payment', id: 'LIST' }, ...(res?.items ?? []).map((p) => ({ type: 'Payment', id: p._id }))]
    }),

    /** GET /app/payment/:id — with the player (telegramId, name, profile). */
    getPayment: build.query({
      query: (id) => `/app/payment/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Payment', id }]
    }),

    /** POST /app/payment/:id/sync → { outcome, payment, newBalance, telegramId, message } */
    syncPayment: build.mutation({
      query: (id) => ({ url: `/app/payment/${idPath(id)}/sync`, method: 'POST' }),
      transformResponse: withMessage,
      invalidatesTags: (res) => syncTags(res)
    }),

    /**
     * POST /app/payment/:id/review { decision: 'credit' | 'reject', note } —
     * resolves a deposit held for manual review after asking Razorpay again.
     * Credit needs Razorpay to confirm the full captured payment (else 400,
     * reason GATEWAY_NOT_CONFIRMED); reject needs it not to (else 409, reason
     * GATEWAY_CONFIRMED). → { outcome, payment, newBalance, telegramId, message }
     */
    resolveReview: build.mutation({
      query: ({ id, decision, note }) => ({ url: `/app/payment/${idPath(id)}/review`, method: 'POST', body: { decision, note } }),
      transformResponse: withMessage,
      // A refusal still means Razorpay was asked: the deposit may have changed.
      invalidatesTags: (res, _e, { id }) => (res ? syncTags(res) : [{ type: 'Payment', id }, { type: 'Payment', id: 'LIST' }])
    }),

    /** GET /app/payment/gateway/:linkId — the link exactly as Razorpay reports it now. */
    getGatewayLink: build.query({
      query: (linkId) => `/app/payment/gateway/${linkPath(linkId)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, linkId) => [{ type: 'PaymentLink', id: linkId }],
      keepUnusedDataFor: 0
    }),

    /** POST /app/payment/gateway/:linkId/sync — same as syncPayment, by link id. */
    syncGatewayLink: build.mutation({
      query: (linkId) => ({ url: `/app/payment/gateway/${linkPath(linkId)}/sync`, method: 'POST' }),
      transformResponse: withMessage,
      invalidatesTags: (res, _e, linkId) => [...syncTags(res), { type: 'PaymentLink', id: linkId }]
    })
  })
});

export const {
  useListPaymentsQuery,
  useGetPaymentQuery,
  useSyncPaymentMutation,
  useResolveReviewMutation,
  useGetGatewayLinkQuery,
  useLazyGetGatewayLinkQuery,
  useSyncGatewayLinkMutation
} = paymentsApi;
