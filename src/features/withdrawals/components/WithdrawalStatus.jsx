import { STATUS } from '../config/withdrawal.config';

/** Small waiting / being paid / paid / rejected / cancelled tag. */
export default function WithdrawalStatus({ status }) {
  const s = STATUS[status];
  return (
    <span
      className={`inline-block shrink-0 border px-1.5 py-px font-display text-[0.625rem] font-bold tracking-widest uppercase ${s?.cls ?? 'border-line text-muted'}`}
    >
      {s?.label ?? status}
    </span>
  );
}
