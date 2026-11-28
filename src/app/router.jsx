import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';

import AdminLayout from '@/features/admin/layout/AdminLayout';
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth/components/guards';
import MainLayout from '@/shared/components/layout/MainLayout';
import RouteError from '@/shared/components/RouteError';
import SuspenseOutlet from '@/shared/components/SuspenseOutlet';

/* Public site */
const LandingPage = lazy(() => import('@/features/landing/pages/LandingPage'));
const LegalPage = lazy(() => import('@/features/legal/pages/LegalPage'));
const ContactPage = lazy(() => import('@/features/contact/pages/ContactPage'));
const VerifyEmailPage = lazy(() => import('@/features/email-verification/pages/VerifyEmailPage'));
const NotFoundPage = lazy(() => import('@/shared/pages/NotFoundPage'));

/* Admin */
const AdminLoginPage = lazy(() => import('@/features/auth/pages/AdminLoginPage'));
const ForcedPasswordChangePage = lazy(() => import('@/features/auth/pages/ForcedPasswordChangePage'));
const DashboardPage = lazy(() => import('@/features/admin/pages/DashboardPage'));
const SecurityPage = lazy(() => import('@/features/admin/pages/SecurityPage'));
const ComingSoonPage = lazy(() => import('@/features/admin/pages/ComingSoonPage'));
const MatchesPage = lazy(() => import('@/features/matches/pages/MatchesPage'));
const MatchCreatePage = lazy(() => import('@/features/matches/pages/MatchCreatePage'));
const MatchDetailPage = lazy(() => import('@/features/matches/pages/MatchDetailPage'));
const LeaderboardIndexPage = lazy(() => import('@/features/leaderboard/pages/LeaderboardIndexPage'));
const LeaderboardPage = lazy(() => import('@/features/leaderboard/pages/LeaderboardPage'));

const soon = (path, title) => ({ path, element: <ComingSoonPage key={path} title={title} /> });

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'privacy-policy', element: <LegalPage key="privacy" docKey="privacy" /> },
      { path: 'fair-play-policy', element: <LegalPage key="fairPlay" docKey="fairPlay" /> },
      { path: 'refund-policy', element: <LegalPage key="refund" docKey="refund" /> },
      { path: 'terms', element: <LegalPage key="terms" docKey="terms" /> },
      { path: 'contact', element: <ContactPage /> },
      // Must match the backend's FRONTEND_VERIFICATION_ROUTE (…/verification?token=…)
      { path: 'verification', element: <VerifyEmailPage /> },
      { path: '*', element: <NotFoundPage /> }
    ]
  },
  {
    path: 'admin',
    element: <SuspenseOutlet />,
    errorElement: <RouteError />,
    children: [
      {
        element: <GuestOnly />,
        children: [{ path: 'login', element: <AdminLoginPage /> }]
      },
      {
        element: <RequireAuth allowPasswordChange />,
        children: [{ path: 'change-password', element: <ForcedPasswordChangePage /> }]
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              {
                path: 'matches',
                children: [
                  { index: true, element: <MatchesPage /> },
                  { path: 'new', element: <MatchCreatePage /> },
                  { path: ':matchId', element: <MatchDetailPage /> }
                ]
              },
              {
                path: 'leaderboard',
                children: [
                  { index: true, element: <LeaderboardIndexPage /> },
                  { path: ':matchId', element: <LeaderboardPage /> }
                ]
              },
              soon('settlements', 'Results & payouts'),
              soon('payments', 'Payments'),
              soon('transactions', 'Transactions'),
              soon('wallets', 'Wallets'),
              soon('players', 'Players'),
              soon('referrals', 'Referrals'),
              { path: 'security', element: <SecurityPage /> },
              {
                element: <RequireRole roles={['super_admin']} />,
                children: [soon('staff', 'Staff')]
              },
              soon('*', 'Page not found')
            ]
          }
        ]
      }
    ]
  }
]);
