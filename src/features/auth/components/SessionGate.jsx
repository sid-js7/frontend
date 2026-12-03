import { RotateCw, WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import PageLoader from '@/shared/components/PageLoader';

import { bootstrapSession, selectAuth } from '../authSlice';
import { onSignedInElsewhere } from '../services/session';

/**
 * Restores the session from the refresh cookie once, then renders children
 * with the resolved auth state. Shows a loader / offline screen meanwhile.
 */
export default function SessionGate({ children }) {
  const dispatch = useDispatch();
  const auth = useSelector(selectAuth);

  useEffect(() => {
    if (auth.status === 'idle') dispatch(bootstrapSession());
  }, [auth.status, dispatch]);

  // Signed in from another tab: pick the session up from the shared cookie.
  useEffect(() => onSignedInElsewhere(() => dispatch(bootstrapSession({ force: true }))), [dispatch]);

  if (auth.status === 'idle' || auth.status === 'checking') {
    return <PageLoader label="Securing session" className="min-h-screen bg-bg" />;
  }

  if (auth.status === 'error') {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-4 text-fg">
        <div className="hud w-full max-w-md border border-line bg-surface text-center shadow-ink" role="alert">
          <p className="flex items-center gap-2 border-b border-line px-6 py-3.5 text-left font-display text-sm font-bold tracking-[0.25em] text-muted uppercase before:h-2 before:w-2 before:rotate-45 before:bg-brand">Connection lost</p>
          <div className="px-6 py-10">
            <WifiOff className="mx-auto text-brand" size={44} />
            <h1 className="mt-4 text-5xl leading-none font-bold">Server unreachable</h1>
            <p className="mt-3 text-sm text-muted">
              We couldn&apos;t reach the GraxArena API. Check your connection or try again shortly.
            </p>
            <button
              type="button"
              onClick={() => dispatch(bootstrapSession())}
              className="cut mt-7 inline-flex h-12 items-center gap-2 bg-brand px-8 font-display text-lg font-bold tracking-wide text-white uppercase hover:brightness-110"
            >
              <RotateCw size={18} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
