import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { useSessionKeepAlive } from '@/features/auth/hooks/useSessionKeepAlive';
import PageLoader from '@/shared/components/PageLoader';

import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  useSessionKeepAlive();

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    // Scales the whole panel up on large screens (see .admin-ui in index.css);
    // the public site keeps its own sizing.
    document.documentElement.classList.add('admin-ui');
    return () => {
      meta.remove();
      document.documentElement.classList.remove('admin-ui');
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[120rem] flex-1 p-3 sm:p-5 lg:p-6">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
