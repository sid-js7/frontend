import {
  ArrowUpFromLine,
  Banknote,
  Building2,
  Gift,
  Landmark,
  LayoutDashboard,
  ListOrdered,
  Megaphone,
  ReceiptText,
  ShieldCheck,
  Swords,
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
      { label: 'Matches', to: '/admin/matches', icon: Swords, text: 'Create lobbies, start, cancel with refunds.' },
      { label: 'Leaderboard', to: '/admin/leaderboard', icon: ListOrdered, text: 'Record ranks and kills, then pay winners.' }
    ]
  },
  {
    group: 'Finance',
    items: [
      { label: 'Payments', to: '/admin/payments', icon: Banknote, text: 'Every Razorpay deposit; check and credit missed ones.' },
      { label: 'Withdrawals', to: '/admin/withdrawals', icon: ArrowUpFromLine, text: 'Payout queue: claim, pay by UPI, record the UTR.' },
      { label: 'Transactions', to: '/admin/transactions', icon: ReceiptText, text: 'Every ledger entry, searchable.' },
      { label: 'Wallets', to: '/admin/wallets', icon: Wallet, text: 'Platform and player balances, ledger history and checks.' },
      {
        label: 'Platform finance',
        to: '/admin/finance',
        icon: Landmark,
        roles: ['super_admin'],
        text: 'Owner capital, bills paid and owner withdrawals.'
      },
      {
        label: 'Settlements',
        to: '/admin/settlements',
        icon: Building2,
        roles: ['super_admin'],
        text: 'Razorpay payouts to the bank; process missed ones.'
      }
    ]
  },
  {
    group: 'Community',
    items: [
      { label: 'Players', to: '/admin/players', icon: Users, text: 'Profiles, game IDs and bans.' },
      { label: 'Referrals', to: '/admin/referrals', icon: Gift, text: 'Referral rewards and their state.' },
      {
        label: 'Broadcasts',
        to: '/admin/broadcasts',
        icon: Megaphone,
        roles: ['super_admin'],
        text: 'One Telegram message to every player.'
      }
    ]
  },
  {
    group: 'Administration',
    items: [
      { label: 'Staff', to: '/admin/staff', icon: UserCog, roles: ['super_admin'], text: 'Add admins, disable and enable accounts.' },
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
