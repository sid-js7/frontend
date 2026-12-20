import { API_BASE_URL } from '@/shared/config/api.config';

const REFRESH_URL = `${API_BASE_URL}/app/auth/refresh`;
const LOCK_NAME = 'graxarena-admin-refresh';
const CHANNEL_NAME = 'graxarena-admin-auth';

let inflight = null;

async function requestRefresh() {
  let res;
  try {
    res = await fetch(REFRESH_URL, {
      method: 'POST',
      credentials: 'include', // sends the httpOnly refresh cookie
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
  } catch {
    throw { status: 0, message: 'Could not reach the server.' };
  }

  // Rate limited: the session is still valid, so don't treat it as signed out.
  if (res.status === 429) {
    throw { status: 0, message: 'Too many requests. Wait a moment and try again.' };
  }

  // Server error (or the proxy while the API restarts): same, the session is still valid.
  if (res.status >= 500) {
    throw { status: 0, message: 'The server had a problem. Try again shortly.' };
  }

  const body = await res.json().catch(() => null);
  const data = body?.data;
  if (!res.ok || typeof data?.accessToken !== 'string') {
    throw { status: res.status || 400, message: body?.message || 'Session expired.' };
  }
  return { accessToken: data.accessToken, expiresIn: data.expiresIn, admin: data.admin };
}

/**
 * Exchanges the refresh cookie for a new access token.
 *
 * Refresh tokens rotate and the backend treats re-use of an old one as theft,
 * so refreshes must never overlap:
 *  - inside a tab, concurrent callers share one in-flight promise;
 *  - across tabs, the Web Locks API runs them one after another, so each tab
 *    sends the newest cookie from the shared cookie jar.
 */
export function refreshAccessToken() {
  if (!inflight) {
    const run = () => requestRefresh();
    const p =
      typeof navigator !== 'undefined' && navigator.locks?.request
        ? navigator.locks.request(LOCK_NAME, run)
        : run();
    inflight = p.finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

/* ---------- Cross-tab sign-out ---------- */

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

// Messages carry no tokens: other tabs only learn *that* something happened
// and fetch their own access token from the shared httpOnly cookie.
export function broadcastSignedOut() {
  channel?.postMessage({ type: 'signed-out' });
}

export function broadcastSignedIn() {
  channel?.postMessage({ type: 'signed-in' });
}

function subscribe(type, fn) {
  if (!channel) return () => {};
  const handler = (e) => {
    if (e.data?.type === type) fn();
  };
  channel.addEventListener('message', handler);
  return () => channel.removeEventListener('message', handler);
}

/** Calls `fn` when another tab signs out (or every session was ended). Returns an unsubscribe fn. */
export const onSignedOutElsewhere = (fn) => subscribe('signed-out', fn);

/** Calls `fn` when another tab signs in. Returns an unsubscribe fn. */
export const onSignedInElsewhere = (fn) => subscribe('signed-in', fn);
