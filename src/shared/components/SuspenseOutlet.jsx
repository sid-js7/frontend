import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

import PageLoader from './PageLoader';

/** Outlet wrapped in Suspense, for route groups without their own layout. */
export default function SuspenseOutlet() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  );
}
