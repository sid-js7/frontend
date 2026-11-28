import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { clearSession, selectAuth, setSession } from '../authSlice';
import { onSignedOutElsewhere, refreshAccessToken } from '../services/session';

const REFRESH_EARLY_MS = 60_000;

/**
 * - Refreshes the access token shortly before it expires, so admins don't hit 401s.
 * - Signs this tab out when another tab signs out.
 */
export function useSessionKeepAlive() {
  const dispatch = useDispatch();
  const { status, expiresAt } = useSelector(selectAuth);

  useEffect(() => {
    if (status !== 'authenticated' || !expiresAt) return undefined;
    const delay = Math.max(5_000, expiresAt - Date.now() - REFRESH_EARLY_MS);
    const timer = setTimeout(async () => {
      try {
        dispatch(setSession(await refreshAccessToken()));
      } catch (err) {
        // Network blip: the 401-retry path will try again on the next request.
        if (err?.status !== 0) dispatch(clearSession('expired'));
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [status, expiresAt, dispatch]);

  useEffect(() => onSignedOutElsewhere(() => dispatch(clearSession('signed-out-elsewhere'))), [dispatch]);
}
