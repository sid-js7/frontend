/** A settlement's state here next to Razorpay's (SETTLEMENT_COMPARE_STATE). */
export const STATE = {
  not_processed: {
    label: 'Not moved',
    cls: 'border-warn/50 bg-warn/10 text-warn',
    text: 'Razorpay paid it out, but it never moved to platform cash here (missed webhook). Process it.'
  },
  processed: { label: 'Moved', cls: 'border-up/40 bg-up/10 text-up', text: 'In platform cash.' },
  not_paid_yet: { label: 'Not paid yet', cls: 'border-line bg-surface-2 text-muted', text: 'Razorpay has not paid it out yet.' },
  failed: { label: 'Failed', cls: 'border-brand/40 bg-brand/10 text-brand', text: 'Razorpay could not pay it out. Nothing to move.' }
};

/** Order of the count tiles and the state filter. */
export const STATE_ORDER = ['not_processed', 'processed', 'not_paid_yet', 'failed'];

export const STATE_FILTERS = [
  { value: '', label: 'All' },
  ...STATE_ORDER.map((value) => ({ value, label: STATE[value].label }))
];

/** Longest range one compare may cover (SETTLEMENT_CONFIG.COMPARE.MAX_RANGE_DAYS). */
export const MAX_RANGE_DAYS = 90;
