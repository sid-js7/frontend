/**
 * Wallet vocabulary mirrored from the backend (constants.config.js →
 * WALLET_TYPE, ACCOUNT_TYPE, TRANSACTION_EVENT). Amounts are integer paise.
 */

export const WALLET_TYPE_LABEL = {
  gateway_cash: 'Gateway cash',
  platform_cash: 'Platform cash',
  payout_cash: 'Payout cash',
  user_cash: 'Player cash',
  user_bonus: 'Player bonus',
  tournament_escrow: 'Tournament escrow',
  payout_hold: 'Payouts on hold',
  platform_revenue: 'Platform revenue',
  platform_expense: 'Platform expense',
  owner_capital: 'Owner capital',
  owner_drawings: 'Owner drawings'
};

/** One line on what each system wallet is for. */
export const WALLET_TYPE_HINT = {
  gateway_cash: 'Deposits Razorpay has collected, net of its fee.',
  platform_cash: 'Cash the platform holds.',
  payout_cash: 'Cash set aside for withdrawals.',
  tournament_escrow: 'Entry fees and prize funding held by matches.',
  payout_hold: 'Withdrawals waiting to be paid out.',
  platform_revenue: 'What matches kept after paying winners.',
  platform_expense: 'Gateway fees, bonuses, prize funding and bills paid.',
  owner_capital: 'Money the owner put in (including bills they paid personally).',
  owner_drawings: 'Money the owner took out of the business.',
  user_cash: 'Withdrawable player balances.',
  user_bonus: 'Bonus balances, usable for entry fees.'
};

export const ACCOUNT_LABEL = {
  asset: 'Asset',
  liability: 'Liability',
  equity: 'Equity',
  contra_equity: 'Contra equity',
  revenue: 'Revenue',
  expense: 'Expense'
};

/** Assets, expenses and owner drawings (contra equity) grow with debits; every other account with credits. */
export const isDebitNormal = (accountType) => accountType === 'asset' || accountType === 'expense' || accountType === 'contra_equity';

/** How an entry changes its wallet's balance, in paise (signed). */
export const entryChange = (entry, accountType) => {
  const grows = isDebitNormal(accountType) === (entry.type === 'debit');
  return grows ? entry.amount : -entry.amount;
};

export const EVENT_LABEL = {
  deposit: 'Deposit',
  withdrawal: 'Withdrawal held',
  withdrawal_payout: 'Withdrawal paid',
  withdrawal_refund: 'Withdrawal returned',
  withdrawal_reserve: 'Withdrawal cash set aside',
  withdrawal_reserve_release: 'Withdrawal cash released',
  bonus: 'Bonus',
  tournament_entry: 'Entry fee',
  tournament_winnings: 'Winnings',
  tournament_prize_funding: 'Prize funding',
  tournament_refund: 'Entry refund',
  tournament_prize_return: 'Prize funding returned',
  tournament_forfeit: 'Entry fee forfeited',
  tournament_revenue: 'Match revenue',
  capital_injection: 'Owner capital in',
  operating_expense: 'Bill paid',
  owner_withdrawal: 'Owner withdrawal',
  settlement: 'Razorpay settlement',
  reversal: 'Reversal'
};

export const EVENT_OPTIONS = [{ value: '', label: 'All events' }, ...Object.entries(EVENT_LABEL).map(([value, label]) => ({ value, label }))];

/** Order system wallets appear in (assets, then what is owed, then the rest). */
export const SYSTEM_ORDER = [
  'gateway_cash',
  'platform_cash',
  'payout_cash',
  'tournament_escrow',
  'payout_hold',
  'platform_revenue',
  'platform_expense',
  'owner_capital',
  'owner_drawings'
];

export const walletName = (w) => WALLET_TYPE_LABEL[w?.walletType] ?? w?.walletType ?? 'Wallet';

/** Who owns a wallet, in admin words. */
export function ownerLabel(w) {
  if (!w) return '';
  if (w.ownerType === 'system') return 'Platform';
  const tg = w.owner?.telegramId;
  return tg ? `TG ${tg}` : 'Player';
}

/** Local YYYY-MM-DD (date input) → ISO start / end of that day. */
export const dayStartIso = (d) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
export const dayEndIso = (d) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
/** Paise → "₹1,234.5" ("−₹…" when negative). */
export const money = (paise) => {
  const v = (Number(paise) || 0) / 100;
  return `${v < 0 ? '−' : ''}₹${inr.format(Math.abs(v))}`;
};
/** Signed change → "+₹50" / "−₹50". */
export const signedMoney = (paise) => (paise > 0 ? `+${money(paise)}` : money(paise));
