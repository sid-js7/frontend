import { lazy } from 'react';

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
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage'));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const SecurityPage = lazy(() => import('@/features/admin/pages/SecurityPage'));
const ComingSoonPage = lazy(() => import('@/features/admin/pages/ComingSoonPage'));
const MatchesPage = lazy(() => import('@/features/matches/pages/MatchesPage'));
const MatchCreatePage = lazy(() => import('@/features/matches/pages/MatchCreatePage'));
const MatchDetailPage = lazy(() => import('@/features/matches/pages/MatchDetailPage'));
const MatchEditPage = lazy(() => import('@/features/matches/pages/MatchEditPage'));
const LeaderboardIndexPage = lazy(() => import('@/features/leaderboard/pages/LeaderboardIndexPage'));
const LeaderboardPage = lazy(() => import('@/features/leaderboard/pages/LeaderboardPage'));
const StaffPage = lazy(() => import('@/features/staff/pages/StaffPage'));
const PaymentsPage = lazy(() => import('@/features/payments/pages/PaymentsPage'));
const WalletsPage = lazy(() => import('@/features/wallets/pages/WalletsPage'));
const TransactionsPage = lazy(() => import('@/features/transactions/pages/TransactionsPage'));
const PlayersPage = lazy(() => import('@/features/players/pages/PlayersPage'));
const ReferralsPage = lazy(() => import('@/features/referrals/pages/ReferralsPage'));
const WithdrawalsPage = lazy(() => import('@/features/withdrawals/pages/WithdrawalsPage'));
const FinancePage = lazy(() => import('@/features/finance/pages/FinancePage'));
const SettlementsPage = lazy(() => import('@/features/settlements/pages/SettlementsPage'));
const BroadcastsPage = lazy(() => import('@/features/broadcasts/pages/BroadcastsPage'));

const soon = (path, title) => ({ path, element: <ComingSoonPage key={path} title={title} /> });

/** Used by main.jsx in the browser and by entry-prerender.jsx at build time. */
export const routes = [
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
        children: [
          { path: 'login', element: <AdminLoginPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> }
        ]
      },
      // Emailed link (backend ADMIN_RESET_PASSWORD_URL …/admin/reset-password?token=…).
      // Not guest-only: the link must work even if this browser is signed in.
      { path: 'reset-password', element: <ResetPasswordPage /> },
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
                  { path: ':matchId', element: <MatchDetailPage /> },
                  { path: ':matchId/edit', element: <MatchEditPage /> }
                ]
              },
              {
                path: 'leaderboard',
                children: [
                  { index: true, element: <LeaderboardIndexPage /> },
                  { path: ':matchId', element: <LeaderboardPage /> }
                ]
              },
              { path: 'payments', element: <PaymentsPage /> },
              { path: 'withdrawals', element: <WithdrawalsPage /> },
              { path: 'transactions', element: <TransactionsPage /> },
              { path: 'wallets', element: <WalletsPage /> },
              { path: 'players', element: <PlayersPage /> },
              { path: 'referrals', element: <ReferralsPage /> },
              { path: 'security', element: <SecurityPage /> },
              {
                element: <RequireRole roles={['super_admin']} />,
                children: [
                  { path: 'staff', element: <StaffPage /> },
                  // The business's own money (backend finance routes are super admin only).
                  { path: 'finance', element: <FinancePage /> },
                  // Razorpay payouts to the bank (backend settlement routes are super admin only).
                  { path: 'settlements', element: <SettlementsPage /> },
                  // Telegram messages to every player (backend broadcast routes are super admin only).
                  { path: 'broadcasts', element: <BroadcastsPage /> }
                ]
              },
              soon('*', 'Page not found')
            ]
          }
        ]
      }
    ]
  }
];
