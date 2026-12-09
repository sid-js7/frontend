import { AlertTriangle, Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Field, Segmented } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { addDays, todayIST } from '@/features/dashboard/utils/dashboard.util';
import { money } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';

import { useRecordCapitalInjectionMutation, useRecordExpenseMutation, useRecordOwnerWithdrawalMutation } from '../api/financeApi';
import { ENTRY_TYPE, EXPENSE_CATEGORY, FINANCE_LIMITS, newIdempotencyKey, PAID_FROM, reasonOf, REFERENCE_REGEX } from '../config/finance.config';

const HOOK = {
  capital_injection: useRecordCapitalInjectionMutation,
  expense: useRecordExpenseMutation,
  owner_withdrawal: useRecordOwnerWithdrawalMutation
};
const MONEY = /^\d{1,8}(\.\d{1,2})?$/;
const toPaise = (v) => Math.round(Number(v) * 100);

/**
 * Records one platform entry, after the money has moved in the bank.
 * The idempotency key is fixed for the dialog's life, so a double click or a
 * retry after a network error records it once.
 */
export default function EntryDialog({ type, limit, open, onClose, onDone }) {
  const cfg = ENTRY_TYPE[type];
  const [run, { isLoading, error, reset }] = HOOK[type]();
  const [key] = useState(newIdempotencyKey);
  const [today] = useState(() => todayIST());
  const [form, setForm] = useState({
    amount: '',
    category: 'hosting',
    paidFrom: 'platform_cash',
    reference: '',
    date: today,
    note: '',
    acknowledge: false
  });
  const [touched, setTouched] = useState(false);
  const set = (patch) => {
    if (error) reset();
    setForm((f) => ({ ...f, ...patch }));
  };

  const amount = MONEY.test(form.amount.trim()) ? toPaise(form.amount) : 0;
  const minDay = addDays(today, -(FINANCE_LIMITS.backdateDays - 1));
  const ref = form.reference.trim();
  const available = limit?.available ?? null;
  const over = type === 'owner_withdrawal' && available !== null && amount > available;
  // The server said "over the free cash" for this amount (kept after the error clears).
  const [serverOver, setServerOver] = useState(null); // { amount, message }
  const serverOverNow = serverOver && serverOver.amount === amount;

  const errs = {
    amount: !form.amount.trim()
      ? 'Enter the amount in rupees.'
      : !MONEY.test(form.amount.trim()) || amount <= 0
        ? 'Use a rupee amount like 5000 or 4999.50.'
        : amount > FINANCE_LIMITS.maxAmount
          ? `Keep one entry at or under ${money(FINANCE_LIMITS.maxAmount)}.`
          : null,
    reference:
      ref && (ref.length < 3 || ref.length > FINANCE_LIMITS.referenceMax || !REFERENCE_REGEX.test(ref))
        ? 'Use 3–64 letters, digits, /, _, . or - (e.g. the UTR or invoice number).'
        : null,
    date: !form.date || form.date > today || form.date < minDay ? `Pick a day from the last ${FINANCE_LIMITS.backdateDays} days.` : null,
    note: form.note.trim().length > FINANCE_LIMITS.noteMax ? `Keep it under ${FINANCE_LIMITS.noteMax} characters.` : null,
    acknowledge: (over || serverOverNow) && !form.acknowledge ? 'Tick the box to record it above the free cash.' : null
  };
  const show = (k) => (touched ? errs[k] : null);

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errs).some(Boolean)) return;
    const body = {
      amount,
      idempotencyKey: key,
      ...(ref && { reference: ref }),
      ...(form.note.trim() && { note: form.note.trim() }),
      // Today: let the server stamp "now". Earlier days: midday India time.
      ...(form.date !== today && { occurredOn: `${form.date}T12:00:00+05:30` }),
      ...(type === 'expense' && { category: form.category, paidFrom: form.paidFrom }),
      ...(type === 'owner_withdrawal' && form.acknowledge && { acknowledgeShortfall: true })
    };
    try {
      const entry = await run(body).unwrap();
      onDone(entry);
    } catch (err) {
      if (reasonOf(err) === 'OVER_FREE_CASH') setServerOver({ amount, message: err.message });
    }
  };

  const Icon = cfg.icon;
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title={`Record ${cfg.long.toLowerCase()}`}
      icon={Icon}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="finance-entry" disabled={isLoading}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />}
            {amount > 0 ? `Record ${money(amount)}` : 'Record'}
          </Button>
        </>
      }
    >
      <form id="finance-entry" onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-muted">{cfg.help} Record it once the money has actually moved in the bank.</p>

        {error && reasonOf(error) !== 'OVER_FREE_CASH' && <FormAlert title="Couldn’t record it">{error.message}</FormAlert>}

        {type === 'owner_withdrawal' && available !== null && (
          <p className="border-l-2 border-[var(--series-3)] bg-surface-2 px-3 py-2 text-sm">
            You can take out up to <span className="font-semibold tabular-nums">{money(available)}</span> now without touching what players are
            owed or the {money(limit.reserve)} reserve.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="fin-amount" label="Amount (₹)" error={show('amount')}>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">₹</span>
              <input
                id="fin-amount"
                inputMode="decimal"
                autoFocus
                placeholder="0"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value.replace(/[^\d.]/g, ''), acknowledge: false })}
                className={`pl-8 tabular-nums ${controlCls(show('amount'))}`}
                {...describedBy('fin-amount', show('amount'))}
              />
            </div>
          </Field>
          <Field id="fin-date" label="Money moved on" error={show('date')}>
            <input
              id="fin-date"
              type="date"
              min={minDay}
              max={today}
              value={form.date}
              onChange={(e) => set({ date: e.target.value })}
              className={controlCls(show('date'))}
              {...describedBy('fin-date', show('date'))}
            />
          </Field>
        </div>

        {type === 'expense' && (
          <>
            <Field id="fin-category" label="Category">
              <select id="fin-category" value={form.category} onChange={(e) => set({ category: e.target.value })} className={controlCls(false)}>
                {Object.entries(EXPENSE_CATEGORY).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Segmented
              label="Paid from"
              value={form.paidFrom}
              options={Object.entries(PAID_FROM).map(([value, p]) => ({ value, label: p.label }))}
              onChange={(paidFrom) => set({ paidFrom })}
              hint={PAID_FROM[form.paidFrom].help}
            />
          </>
        )}

        <Field
          id="fin-reference"
          label="Reference (optional)"
          error={show('reference')}
          hint={type === 'expense' ? 'Invoice number or bank / UPI reference.' : 'Bank or UPI reference (UTR) of the transfer.'}
        >
          <input
            id="fin-reference"
            autoComplete="off"
            maxLength={FINANCE_LIMITS.referenceMax}
            value={form.reference}
            onChange={(e) => set({ reference: e.target.value })}
            className={`font-mono uppercase ${controlCls(show('reference'))}`}
            {...describedBy('fin-reference', show('reference'), true)}
          />
        </Field>

        <Field id="fin-note" label="Note (optional)" error={show('note')}>
          <textarea
            id="fin-note"
            rows={2}
            value={form.note}
            maxLength={FINANCE_LIMITS.noteMax + 20}
            onChange={(e) => set({ note: e.target.value })}
            className={`resize-y ${controlCls(show('note'))}`}
            {...describedBy('fin-note', show('note'))}
          />
        </Field>

        {(over || serverOverNow) && (
          <div className="border border-warn/50 bg-warn/10 px-3 py-2.5 text-sm">
            <p className="flex items-start gap-2 font-semibold">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" />
              {serverOverNow ? serverOver.message : `This is ${money(amount - available)} more than the free cash.`}
            </p>
            <label className="mt-2 flex items-start gap-2">
              <input
                type="checkbox"
                checked={form.acknowledge}
                onChange={(e) => set({ acknowledge: e.target.checked })}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]"
              />
              <span>
                The money has already left the account — record it anyway. This is kept on the entry and in the audit log.
              </span>
            </label>
            {show('acknowledge') && (
              <p role="alert" className="mt-1 text-xs text-brand">
                {errs.acknowledge}
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
