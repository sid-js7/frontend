import { REFERRAL_STATUS } from '@/features/players/utils/player.util';

/** Small pending / paid / expired / rejected tag. */
export default function ReferralStatus({ status }) {
  const s = REFERRAL_STATUS[status];
  return (
    <span
      className={`inline-block shrink-0 border px-1.5 py-px font-display text-[0.625rem] font-bold tracking-widest uppercase ${s?.cls ?? 'border-line text-muted'}`}
    >
      {s?.label ?? status}
    </span>
  );
}
