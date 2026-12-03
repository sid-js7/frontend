import { baseApi } from '@/shared/api/baseApi';

import { clearSession, setAdmin, setSession } from '../authSlice';
import { broadcastSignedIn, broadcastSignedOut } from '../services/session';

/**
 * Admin auth endpoints (backend: routes/v1/app/auth.route.js).
 *
 *  POST /app/auth/login            email + password      → session
 *  POST /app/auth/refresh          httpOnly cookie        → session (services/session.js)
 *  POST /app/auth/logout           httpOnly cookie        → ends this session
 *  POST /app/auth/logout-all       access token           → ends every session
 *  GET  /app/auth/me               access token           → profile
 *  PUT  /app/auth/password         access token           → new session (all others ended)
 *  POST /app/auth/forgot-password  email                  → always the same answer
 *  POST /app/auth/reset-password   emailed token + pw     → every session ended, sign in again
 *
 * A "session" response is { accessToken, tokenType, expiresIn, admin }; the
 * refresh token is set as an httpOnly cookie and never reaches JS.
 */

const unwrapData = (res) => res?.data ?? null;

/** Stores a fresh session and tells other tabs, which then fetch their own token. */
async function storeSession(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled;
    dispatch(setSession(data));
    broadcastSignedIn();
  } catch {
    /* error is surfaced by the calling component */
  }
}

/** Clears local state whatever the server answered — signing out must always work locally. */
const endSession = (reason) =>
  async function onQueryStarted(_arg, { dispatch, queryFulfilled }) {
    try {
      await queryFulfilled;
    } finally {
      dispatch(clearSession(reason));
      dispatch(baseApi.util.resetApiState());
      broadcastSignedOut();
    }
  };

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation({
      query: ({ email, password }) => ({ url: '/app/auth/login', method: 'POST', body: { email, password } }),
      transformResponse: unwrapData,
      onQueryStarted: storeSession
    }),

    changePassword: build.mutation({
      query: ({ currentPassword, newPassword }) => ({
        url: '/app/auth/password',
        method: 'PUT',
        body: { currentPassword, newPassword }
      }),
      transformResponse: unwrapData,
      onQueryStarted: storeSession,
      invalidatesTags: ['Me']
    }),

    me: build.query({
      query: () => ({ url: '/app/auth/me', cache: 'no-store' }),
      transformResponse: unwrapData,
      providesTags: ['Me'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAdmin(data));
        } catch {
          /* handled by baseQuery */
        }
      }
    }),

    logout: build.mutation({
      query: () => ({ url: '/app/auth/logout', method: 'POST' }),
      onQueryStarted: endSession('signed-out')
    }),

    logoutAll: build.mutation({
      query: () => ({ url: '/app/auth/logout-all', method: 'POST' }),
      onQueryStarted: endSession('signed-out')
    }),

    /** Same success message whether or not the email has an account (no enumeration). */
    forgotPassword: build.mutation({
      query: ({ email }) => ({ url: '/app/auth/forgot-password', method: 'POST', body: { email } }),
      transformResponse: (res) => ({ message: res?.message ?? null })
    }),

    /**
     * Sets a new password from an emailed link. The backend ends every session
     * of the account (and clears this browser's cookie), so local state and
     * other tabs are signed out too — only after a successful reset.
     */
    resetPassword: build.mutation({
      query: ({ token, newPassword }) => ({
        url: '/app/auth/reset-password',
        method: 'POST',
        body: { token, newPassword },
        cache: 'no-store'
      }),
      transformResponse: (res) => ({ message: res?.message ?? null }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(clearSession('password-reset'));
          dispatch(baseApi.util.resetApiState());
          broadcastSignedOut();
        } catch {
          /* error is surfaced by the page */
        }
      }
    })
  })
});

export const {
  useLoginMutation,
  useChangePasswordMutation,
  useMeQuery,
  useLogoutMutation,
  useLogoutAllMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation
} = authApi;
