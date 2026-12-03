import { Info, Loader2, Search, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';

import Flash from '@/features/admin/components/Flash';
import { Field } from '@/features/admin/components/form';
import Panel from '@/features/admin/components/Panel';
import { ErrorState, LoadingState } from '@/features/admin/components/States';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatDateTime, formatINR } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useGetPaymentLinkQuery } from '../api/paymentsApi';
import CreditDialog from '../components/CreditDialog';
import GatewayLinkCard from '../components/GatewayLinkCard';
import { DEPOSIT_LIMITS, extractLinkId, LINK_ID_REGEX, LINK_TTL_MINUTES } from '../config/payment.config';

/** Lookup errors in admin words. */
function lookupError(error) {
  if (error?.status === 404) return { title: 'Not found at Razorpay', text: 'No payment link has this ID. Check it was copied in full.' };
  if (error?.status === 502) return { title: 'Razorpay didn’t answer', text: 'The gateway is unreachable right now. Try again in a moment.' };
  return null;
}

/**
 * Deposits are Razorpay payment links the bot creates for players. The
 * backend credits wallets from Razorpay's webhook; this page looks a link up
 * by its ID and, when Razorpay says it is paid, credits a deposit whose
 * webhook never arrived.
 */
export default function PaymentsPage() {
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState(null);
  const [linkId, setLinkId] = useState(null);
  const [dialog, setDialog] = useState(false);
  const [result, setResult] = useState(null); // { ...creditResult, already }
  const [flash, setFlash] = useState(null);

  const { data: link, error, isFetching, isLoading, refetch } = useGetPaymentLinkQuery(linkId, {
    skip: !linkId,
    refetchOnMountOrArgChange: true
  });

  useEffect(() => {
    document.title = `Payments — ${SITE.name} Admin`;
  }, []);

  const onLookup = (e) => {
    e.preventDefault();
    const id = extractLinkId(input);
    if (!LINK_ID_REGEX.test(id)) {
      setInputError('Enter a Razorpay payment link ID — it starts with “plink_”.');
      return;
    }
    setInput(id);
    setInputError(null);
    setResult(null);
    setFlash(null);
    if (id === linkId) refetch();
    else setLinkId(id);
  };

  const onCredited = (res, startedAt) => {
    setDialog(false);
    // The server returns the earlier credit unchanged when it was already done.
    const already = res?.timestamp && new Date(res.timestamp).getTime() < startedAt - 2000;
    setResult({ ...res, already });
    setFlash(
      already
        ? { tone: 'warn', text: `Nothing changed: this deposit was already credited on ${formatDateTime(res.timestamp)}.` }
        : { tone: 'ok', text: `Credited ${formatINR(res?.amount)} to the player’s cash wallet.` }
    );
  };

  const friendly = lookupError(error);

  return (
    <div className="space-y-5">
      <div>
        <p className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">Finance</p>
        <h1 className="text-5xl leading-[0.9] sm:text-6xl">Payments</h1>
        <p className="mt-2 text-sm text-muted">Check a player&apos;s Razorpay deposit and credit it if the webhook was missed.</p>
      </div>

      <Flash flash={flash} onDismiss={() => setFlash(null)} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Panel title="Look up a deposit" icon={Search}>
            <form onSubmit={onLookup} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <Field
                id="link-id"
                label="Payment link ID"
                error={inputError}
                hint="From the Razorpay dashboard (Payment Links) or the server logs, e.g. plink_Nx2kF3abc12345."
                className="flex-1"
              >
                <input
                  id="link-id"
                  value={input}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={200}
                  placeholder="plink_…"
                  onChange={(e) => {
                    setInput(e.target.value);
                    setInputError(null);
                  }}
                  className={`font-mono ${controlCls(inputError)}`}
                  {...describedBy('link-id', inputError, true)}
                />
              </Field>
              <Button type="submit" className="shrink-0 sm:mt-8" disabled={isFetching}>
                {isFetching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />} Look up
              </Button>
            </form>
          </Panel>

          {linkId &&
            (isLoading ? (
              <LoadingState label="Asking Razorpay" />
            ) : error ? (
              friendly ? (
                <FormAlert title={friendly.title}>{friendly.text}</FormAlert>
              ) : (
                <ErrorState error={error} onRetry={refetch} className="hud border border-line bg-surface" />
              )
            ) : link ? (
              <GatewayLinkCard link={link} onRefresh={refetch} refreshing={isFetching} onCredit={() => setDialog(true)} />
            ) : null)}

          {result && (
            <Panel title={result.already ? 'Already credited' : 'Credited'} icon={WalletCards}>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <Item label="Amount">{formatINR(result.amount)}</Item>
                <Item label={result.already ? 'Credited on' : 'Credited at'}>{formatDateTime(result.timestamp)}</Item>
                <Item label="Player cash balance now">{result.newBalance == null ? '—' : formatINR(result.newBalance)}</Item>
                <Item label="Telegram ID">
                  <span className="font-mono break-all">{result.telegramId || '—'}</span>
                </Item>
              </dl>
              {!result.already && result.isFirstDeposit && (
                <p className="mt-4 border-l-2 border-up bg-up/10 px-3 py-2 text-sm text-fg/85">
                  This was the player&apos;s first deposit, so their referrer&apos;s reward has been queued.
                </p>
              )}
            </Panel>
          )}
        </div>

        <aside className="min-w-0">
          <Panel title="How deposits work" icon={Info}>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>A player asks the bot to add money; it sends them a Razorpay link that expires in {LINK_TTL_MINUTES} minutes.</li>
              <li>When they pay, Razorpay&apos;s webhook credits their cash wallet and they get a Telegram message.</li>
              <li>If the webhook was missed, the link shows “Paid” here while the wallet wasn&apos;t credited — credit it from this page.</li>
            </ol>
            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <Limit label="Per deposit" value={`${formatINR(DEPOSIT_LIMITS.minSingle)} – ${formatINR(DEPOSIT_LIMITS.maxSingle)}`} />
              <Limit label="Per player per day" value={formatINR(DEPOSIT_LIMITS.maxDaily)} />
              <Limit label="Attempts per day" value={DEPOSIT_LIMITS.maxDailyAttempts} />
            </dl>
          </Panel>
        </aside>
      </div>

      {dialog && link && <CreditDialog open link={link} onClose={() => setDialog(false)} onDone={onCredited} />}
    </div>
  );
}

function Item({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function Limit({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
