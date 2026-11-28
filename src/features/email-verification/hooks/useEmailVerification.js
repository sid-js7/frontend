import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useVerifyEmailMutation } from '../api/emailVerificationApi';
import { isValidToken, STATUS, statusFromError } from '../utils/verification.util';

/**
 * Reads the one-time token from `?token=`, removes it from the address bar
 * (so it doesn't linger in history, screenshots or shared links), and
 * verifies it exactly once — React StrictMode's double effect run included.
 */
export function useEmailVerification() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Captured once; survives the URL clean-up below.
  const [token] = useState(() => searchParams.get('token')?.trim() ?? '');
  const tokenOk = isValidToken(token);

  const [verifyEmail, { data, error }] = useVerifyEmailMutation();
  const [status, setStatus] = useState(tokenOk ? STATUS.VERIFYING : STATUS.INVALID_LINK);
  const startedRef = useRef(false);

  const run = useCallback(async () => {
    setStatus(STATUS.VERIFYING);
    try {
      await verifyEmail(token).unwrap();
      setStatus(STATUS.SUCCESS);
    } catch (err) {
      setStatus(statusFromError(err));
    }
  }, [verifyEmail, token]);

  useEffect(() => {
    if (searchParams.has('token')) navigate(pathname, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!tokenOk || startedRef.current) return;
    startedRef.current = true;
    run();
  }, [tokenOk, run]);

  // Only transient failures may be retried; a used/expired token never becomes valid.
  const canRetry = status === STATUS.NETWORK || status === STATUS.ERROR;

  return { status, result: data, error, retry: canRetry ? run : null };
}
