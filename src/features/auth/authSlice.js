import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { refreshAccessToken } from './services/session';

/**
 * Admin session state.
 * The access token lives ONLY here (memory). It is never written to
 * localStorage/sessionStorage, so an XSS bug cannot lift a long-lived
 * credential; the refresh token stays in an httpOnly cookie the JS can't read.
 *
 * status: idle → checking → authenticated | unauthenticated | error
 */
const initialState = {
  status: 'idle',
  accessToken: null,
  expiresAt: null,
  admin: null,
  error: null,
  endedReason: null
};

/** Restores a session from the refresh cookie (page load / new tab). */
export const bootstrapSession = createAsyncThunk(
  'auth/bootstrap',
  async (_, { rejectWithValue }) => {
    try {
      return await refreshAccessToken();
    } catch (err) {
      return rejectWithValue({ status: err?.status ?? 0, message: err?.message ?? '' });
    }
  },
  // Runs once even if several guards / StrictMode ask for it.
  { condition: (_, { getState }) => ['idle', 'error'].includes(getState().auth.status) }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, { payload }) {
      state.status = 'authenticated';
      state.accessToken = payload.accessToken;
      state.expiresAt = Date.now() + Number(payload.expiresIn || 0) * 1000;
      state.admin = payload.admin ?? state.admin;
      state.error = null;
      state.endedReason = null;
    },
    setAdmin(state, { payload }) {
      state.admin = payload;
    },
    passwordChangeRequired(state) {
      if (state.admin) state.admin.mustChangePassword = true;
    },
    clearSession(state, { payload }) {
      Object.assign(state, initialState, { status: 'unauthenticated', endedReason: payload ?? null });
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapSession.pending, (state) => {
        state.status = 'checking';
        state.error = null;
      })
      .addCase(bootstrapSession.fulfilled, (state, { payload }) => {
        authSlice.caseReducers.setSession(state, { payload });
      })
      .addCase(bootstrapSession.rejected, (state, { payload }) => {
        if (payload?.status === 0) {
          // Server unreachable: don't pretend the user is signed out.
          state.status = 'error';
          state.error = 'network';
        } else {
          Object.assign(state, initialState, { status: 'unauthenticated' });
        }
      });
  }
});

export const { setSession, setAdmin, passwordChangeRequired, clearSession } = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectAdmin = (state) => state.auth.admin;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectIsSuperAdmin = (state) => state.auth.admin?.role === 'super_admin';

export default authSlice.reducer;
