import { baseApi } from '@/shared/api/baseApi';

import { LINK_ID_REGEX } from '../config/payment.config';

/** Only well-formed Razorpay link ids ever reach the URL. */
const linkPath = (id) => {
  if (!LINK_ID_REGEX.test(String(id))) throw new Error('Invalid payment link id');
  return encodeURIComponent(id);
};

const api = baseApi.enhanceEndpoints({ addTagTypes: ['PaymentLink'] });

export const paymentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * POST /app/payment/:linkId — the payment link as Razorpay reports it right
     * now (status, amount, reference id, payments). Always fetched fresh.
     */
    getPaymentLink: build.query({
      query: (linkId) => ({ url: `/app/payment/${linkPath(linkId)}`, method: 'POST' }),
      transformResponse: (res) => res?.data ?? null,
      providesTags: (_r, _e, linkId) => [{ type: 'PaymentLink', id: linkId }],
      keepUnusedDataFor: 0
    }),

    /**
     * POST /app/payment/:linkId/credit — runs the same flow as the Razorpay
     * "paid" webhook: re-checks the link with Razorpay, matches our pending
     * deposit, credits the player's cash wallet and notifies them. Safe to
     * repeat: an already-credited deposit is returned unchanged.
     * → { telegramId, userId, newBalance, paymentEventId, amount, timestamp, isFirstDeposit }
     */
    creditPaymentLink: build.mutation({
      query: (linkId) => ({ url: `/app/payment/${linkPath(linkId)}/credit`, method: 'POST' }),
      transformResponse: (res) => res?.data ?? null,
      invalidatesTags: (_r, _e, linkId) => [{ type: 'PaymentLink', id: linkId }]
    })
  })
});

export const { useGetPaymentLinkQuery, useLazyGetPaymentLinkQuery, useCreditPaymentLinkMutation } = paymentsApi;
