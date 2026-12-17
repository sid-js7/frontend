import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
export const isObjectId = (id) => OBJECT_ID.test(String(id));

/** Only real Mongo ids ever reach a URL. */
const idPath = (id) => {
  if (!isObjectId(id)) throw new Error('Invalid referral id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});
/** The backend's query schemas are strict: send only set filters. */
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Referral', 'Player', 'Wallet', 'Dashboard'] });

/** Settling can pay the referrer's bonus wallet (or reject on a ban): refresh all of it. */
const settleTags = (_r, _e, id) => [
  { type: 'Referral', id },
  { type: 'Referral', id: 'LIST' },
  'Player',
  'Wallet',
  'Dashboard'
];

/**
 * Admin referral endpoints (backend: routes/v1/app/referral.route.js).
 * A referral is created when a player joins with someone's code; the
 * referrer earns a bonus once the referee makes a qualifying deposit (₹50 or
 * more) before the
 * deadline. Every settle path (deposit job, expiry sweep, admin) runs the
 * same rules, so settling here is always safe and pays at most once.
 */
export const referralsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** GET /app/referral — exact filters; `from` / `to` ISO; both players populated. */
    listReferrals: build.query({
      query: ({ page = 1, limit = 25, status, referrerId, refereeId, from, to } = {}) => ({
        url: '/app/referral',
        params: compact({ page, limit, status, referrerId, refereeId, from, to })
      }),
      transformResponse: unwrapPage,
      providesTags: (res) => [{ type: 'Referral', id: 'LIST' }, ...(res?.items ?? []).map((r) => ({ type: 'Referral', id: r._id }))]
    }),

    getReferral: build.query({
      query: (id) => `/app/referral/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Referral', id }]
    }),

    /** Applies the rules now. → { outcome, referral, message } */
    settleReferral: build.mutation({
      query: (id) => ({ url: `/app/referral/${idPath(id)}/settle`, method: 'POST' }),
      transformResponse: (res) => ({ ...(res?.data ?? {}), message: res?.message ?? null }),
      invalidatesTags: settleTags
    }),

    /** Rejects a pending referral (e.g. abuse); no reward is ever paid. */
    rejectReferral: build.mutation({
      query: ({ id, reason }) => ({ url: `/app/referral/${idPath(id)}/reject`, method: 'POST', body: { reason } }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => settleTags(_r, _e, id)
    })
  })
});

export const { useListReferralsQuery, useGetReferralQuery, useSettleReferralMutation, useRejectReferralMutation } = referralsApi;
