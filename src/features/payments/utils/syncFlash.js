import { formatINR } from '@/features/matches/utils/format';

import { OUTCOME_TONE } from '../config/payment.config';

/** Turns a sync result into a flash line (the server words the outcome). */
export function syncFlash(res) {
  const base = res?.message ?? 'Checked with Razorpay';
  const balance = res?.outcome === 'credited' && res?.newBalance != null ? ` New cash balance: ${formatINR(res.newBalance)}.` : '';
  return { tone: OUTCOME_TONE[res?.outcome] ?? 'ok', text: `${base.replace(/\.$/, '')}.${balance}` };
}
