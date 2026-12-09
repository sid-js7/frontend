import { ArrowDownToLine, ArrowUpFromLine, Receipt } from 'lucide-react';

/**
 * Platform finance vocabulary, mirrored from the backend
 * (constants.config.js → PLATFORM_ENTRY_TYPE, EXPENSE_CATEGORY,
 * EXPENSE_PAID_FROM, PLATFORM_FINANCE_CONFIG). Amounts are paise.
 */

export const ENTRY_TYPE = {
  capital_injection: {
    label: 'Capital in',
    long: 'Capital injection',
    icon: ArrowDownToLine,
    sign: 1,
    tone: 'text-up',
    help: 'The owner moved money into the business bank account.'
  },
  expense: {
    label: 'Expense',
    long: 'Expense',
    icon: Receipt,
    sign: -1,
    tone: 'text-fg',
    help: 'A bill the business paid — from its own account or by the owner personally.'
  },
  owner_withdrawal: {
    label: 'Owner withdrawal',
    long: 'Owner withdrawal',
    icon: ArrowUpFromLine,
    sign: -1,
    tone: 'text-fg',
    help: 'The owner took money out of the business bank account.'
  }
};

export const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'capital_injection', label: 'Capital in' },
  { value: 'expense', label: 'Expenses' },
  { value: 'owner_withdrawal', label: 'Withdrawals' }
];

export const STATUS_TABS = [
  { value: '', label: 'Any' },
  { value: 'posted', label: 'Posted' },
  { value: 'voided', label: 'Voided' }
];

export const EXPENSE_CATEGORY = {
  hosting: 'Hosting & servers',
  software: 'Software & tools',
  sms_email: 'SMS & email',
  marketing: 'Marketing',
  salary: 'Salaries',
  legal_tax: 'Legal & tax',
  sponsored_prizes: 'Sponsored prizes',
  other: 'Other'
};

export const PAID_FROM = {
  platform_cash: { label: 'Business account', help: 'Paid from the business bank account.' },
  owner: { label: 'Owner personally', help: 'The owner paid it; it counts as capital they put in.' }
};

export const FINANCE_LIMITS = {
  maxAmount: 1_000_000_000, // ₹1,00,00,000 per entry
  backdateDays: 90,
  referenceMax: 64,
  noteMax: 300,
  voidReasonMax: 300
};

/** Bank / UPI reference or invoice number (backend uppercases it). */
export const REFERENCE_REGEX = /^[A-Za-z0-9][A-Za-z0-9/_.-]*$/;

/** A new idempotency key per form: repeats of the same submit record once. */
export const newIdempotencyKey = () =>
  `fin_${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '') : `${Date.now()}${Math.random().toString(36).slice(2)}`}`;

/** Server conflict reasons → the field or note they belong to. */
export const reasonOf = (error) => error?.details?.find?.((d) => d?.reason)?.reason ?? null;

export const staffName = (s) => (s && typeof s === 'object' ? s.name || s.email || 'Staff' : '—');
