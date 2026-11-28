import { baseApi } from '@/shared/api/baseApi';

export const emailVerificationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** POST /auth/verify-email/:token → { telegramId, email, isVerified, timeStamp } */
    verifyEmail: build.mutation({
      query: (token) => ({
        url: `/auth/verify-email/${encodeURIComponent(token)}`,
        method: 'POST',
        // Public endpoint: no cookies needed.
        credentials: 'omit'
      }),
      transformResponse: (response) => response?.data ?? null
    })
  })
});

export const { useVerifyEmailMutation } = emailVerificationApi;
