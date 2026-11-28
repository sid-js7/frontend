import { baseApi } from '@/shared/api/baseApi';

import { clearSession, setAdmin, setSession } from '../authSlice';
import { broadcastSignedOut } from '../services/session';

const unwrapData = (res) => res?.data ?? null;

/** Shared by every endpoint that returns a fresh session. */
async function storeSession(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled;
    dispatch(setSession(data));
  } catch {
    /* error is surfaced by the calling component */
  }
}

/** Clears local state whatever the server answered — signing out must always work locally. */
async function endSession(_arg, { dispatch, queryFulfilled }) {
  try {
    await queryFulfilled;
  } finally {
    dispatch(clearSession('signed-out'));
    dispatch(baseApi.util.resetApiState());
    broadcastSignedOut();
  }
}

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
      onQueryStarted: endSession
    }),
    logoutAll: build.mutation({
      query: () => ({ url: '/app/auth/logout-all', method: 'POST' }),
      onQueryStarted: endSession
    })
  })
});

export const { useLoginMutation, useChangePasswordMutation, useMeQuery, useLogoutMutation, useLogoutAllMutation } =
  authApi;
