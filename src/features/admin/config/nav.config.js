import {
  Banknote,
  Gift,
  LayoutDashboard,
  ListOrdered,
  ReceiptText,
  ShieldCheck,
  Swords,
  Trophy,
  UserCog,
  Users,
  Wallet
} from 'lucide-react';

/** Sidebar navigation. `roles` limits an item to those staff roles. */
export const ADMIN_NAV = [
  {
    group: 'Overview',
    items: [{ label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true }]
  },
  {
    group: 'Tournaments',
    items: [
      { label: 'Matches', to: '/admin/matches', icon: Swords, text: 'Create lobbies, publish room IDs, track slots.' },
      { label: 'Leaderboard', to: '/admin/leaderboard', icon: ListOrdered, text: 'Import teams and record ranks and kills.' },
      { label: 'Results & payouts', to: '/admin/settlements', icon: Trophy, text: 'Release prizes and refunds.' }
    ]
  },
  {
    group: 'Finance',
    items: [
      { label: 'Payments', to: '/admin/payments', icon: Banknote, text: 'Razorpay deposits and their status.' },
      { label: 'Transactions', to: '/admin/transactions', icon: ReceiptText, text: 'Every ledger entry, searchable.' },
      { label: 'Wallets', to: '/admin/wallets', icon: Wallet, text: 'Player balances and adjustments.' }
    ]
  },
  {
    group: 'Community',
    items: [
      { label: 'Players', to: '/admin/players', icon: Users, text: 'Profiles, game IDs and bans.' },
      { label: 'Referrals', to: '/admin/referrals', icon: Gift, text: 'Referral rewards and their state.' }
    ]
  },
  {
    group: 'Administration',
    items: [
      { label: 'Staff', to: '/admin/staff', icon: UserCog, roles: ['super_admin'], text: 'Invite, disable and reset staff.' },
      { label: 'Security', to: '/admin/security', icon: ShieldCheck, text: 'Your password and sessions.' }
    ]
  }
];

export const ROLE_LABEL = { super_admin: 'Super admin', admin: 'Admin' };

const ITEMS = ADMIN_NAV.flatMap((s) => s.items);

/** Title for the top bar, from the current path. */
export function pageTitleFor(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/admin';
  const hit = ITEMS.find((i) => (i.end ? path === i.to : path === i.to || path.startsWith(`${i.to}/`)));
  return hit?.label ?? 'Admin';
}
