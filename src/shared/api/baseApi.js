import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { clearSession, passwordChangeRequired, setSession } from '@/features/auth/authSlice';
import { refreshAccessToken } from '@/features/auth/services/session';
import { API_BASE_URL } from '@/shared/config/api.config';

const REQUEST_TIMEOUT_MS = 15_000;

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  // The admin refresh cookie is path-scoped to /app/auth, so it only ever
  // reaches those endpoints even though credentials are included.
  credentials: 'include',
  headers: { Accept: 'application/json' }
});

/**
 * Normalises every failure into `{ status, code, message, details }` so UI code
 * never has to know about fetch / RTK Query error shapes.
 *
 * Backend error body: { success:false, statusCode, message, errors:{ code, details } }
 */
export function normalizeError(error) {
  if (!error) return null;
  if (error.status === 'FETCH_ERROR') {
    return { status: 0, code: 'NETWORK_ERROR', message: 'Could not reach the server. Check your connection.', details: [] };
  }
  if (error.status === 'TIMEOUT_ERROR') {
    return { status: 0, code: 'TIMEOUT', message: 'The server took too long to respond. Please try again.', details: [] };
  }
  if (error.status === 'PARSING_ERROR') {
    return { status: error.originalStatus ?? 0, code: 'BAD_RESPONSE', message: 'Unexpected response from the server.', details: [] };
  }

  const body = error.data && typeof error.data === 'object' ? error.data : {};
  return {
    status: typeof error.status === 'number' ? error.status : 0,
    code: typeof body.errors?.code === 'string' ? body.errors.code : 'REQUEST_FAILED',
    // Server messages are rendered as plain text by React, never as HTML.
    message:
      typeof body.message === 'string' && body.message.length <= 300
        ? body.message
        : 'Something went wrong. Please try again.',
    details: Array.isArray(body.errors?.details) ? body.errors.details : []
  };
}

// Auth endpoints that don't use the access token (credentials, cookie, emailed
// link): no Authorization header is attached and a 401 is never retried.
const SELF_AUTH = /^\/app\/auth\/(login|refresh|logout|forgot-password|reset-password)$/;

const urlOf = (args) => (typeof args === 'string' ? args : args.url);

/** Adds the in-memory access token to admin API calls only. */
function withAuth(args, token) {
  const url = urlOf(args);
  if (!token || !url.startsWith('/app/') || SELF_AUTH.test(url)) return args;
  const base = typeof args === 'string' ? { url: args } : args;
  return { ...base, headers: { ...(base.headers || {}), Authorization: `Bearer ${token}` } };
}

/**
 * Base query with transparent re-authentication:
 * a 401 on an admin call triggers one (single-flight) refresh, then a retry.
 */
const baseQuery = async (args, api, extra) => {
  const token = api.getState().auth?.accessToken;
  let result = await rawBaseQuery(withAuth(args, token), api, extra);

  if (result.error?.status === 401 && token && !SELF_AUTH.test(urlOf(args))) {
    try {
      const session = await refreshAccessToken();
      api.dispatch(setSession(session));
      result = await rawBaseQuery(withAuth(args, session.accessToken), api, extra);
    } catch (err) {
      if (err?.status !== 0) api.dispatch(clearSession('expired'));
    }
  }

  if (result.error) {
    const error = normalizeError(result.error);
    // The backend limits admin requests per address (300 a minute) and says
    // when to try again.
    if (error.status === 429) {
      const wait = Number.parseInt(result.meta?.response?.headers?.get('Retry-After') ?? '', 10);
      error.retryAfter = Number.isFinite(wait) && wait > 0 ? wait : null;
      error.message = error.retryAfter
        ? `Too many requests from this network. Try again in ${error.retryAfter} second${error.retryAfter === 1 ? '' : 's'}.`
        : 'Too many requests from this network. Wait a moment and try again.';
    }
    if (error.status === 403 && error.details.some((d) => d?.reason === 'PASSWORD_CHANGE_REQUIRED')) {
      api.dispatch(passwordChangeRequired());
    }
    return { error };
  }
  return result;
};

/** Single RTK Query API; features add endpoints with `baseApi.injectEndpoints`. */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Me'],
  endpoints: () => ({})
});
