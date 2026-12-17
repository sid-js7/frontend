import { Banknote, BadgeCheck, Loader2, Minus, Plus, Save, Undo2, UserCheck, UserX } from 'lucide-react';

import { formatINR } from '@/features/matches/utils/format';

import {
  DISQUALIFY_REASON_MAX,
  isDisqualifying,
  isReinstating,
  MAX_KILLS_PER_PLAYER,
  RESULT_LABEL,
  teamLabel
} from '../utils/leaderboard.util';

const step =
  'grid h-9 w-8 shrink-0 place-items-center text-muted transition-colors hover:text-brand disabled:pointer-events-none disabled:opacity-30';

const badgeCls = 'border px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest uppercase';

/**
 * One team on the board. Editable (rank, kills per player, disqualified) only
 * when `editable`; teams already paid out are always read-only. A
 * disqualified team keeps its kills but has no rank; disqualifying needs a
 * reason and is saved with the row. `onPay` shows a Pay button (saved
 * winnings, not paid yet).
 */
export default function TeamRow({ team, draft, eff, winnings, editable, error, dirty, saving, onChange, onSave, onReset, onPay }) {
  const locked = team.isSettlementGenerated;
  const canEdit = editable && !locked;
  const d = draft;

  const setKills = (pid, value) => onChange({ ...d, kills: { ...d.kills, [pid]: value.replace(/\D/g, '').slice(0, 2) } });
  const bump = (pid, delta) => {
    const cur = Number(d.kills[pid]) || 0;
    setKills(pid, String(Math.min(MAX_KILLS_PER_PLAYER, Math.max(0, cur + delta))));
  };

  const rank = eff.rank;
  const medal = rank === 1 ? 'bg-gold text-black' : rank && rank <= 3 ? 'bg-fg text-bg' : 'bg-surface-2 text-muted';
  const dq = Boolean(d.dq);
  const disqualifying = isDisqualifying(team, d);
  const reinstating = isReinstating(team, d);
  const reasonId = `dq-reason-${team._id}`;
  const toggleDq = () => onChange({ ...d, dq: !dq });

  return (
    <li className={`px-4 py-4 sm:px-5 ${dirty ? 'bg-brand/[0.04]' : ''}`}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        {/* Rank */}
        {canEdit ? (
          <div className="w-16 shrink-0">
            <label htmlFor={`rank-${team._id}`} className="block font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase">
              Rank
            </label>
            <input
              id={`rank-${team._id}`}
              inputMode="numeric"
              placeholder={dq ? 'DQ' : '—'}
              value={dq ? '' : d.rank}
              disabled={dq}
              title={dq ? 'A disqualified team has no rank. Reinstate it to rank it.' : undefined}
              onChange={(e) => onChange({ ...d, rank: e.target.value.replace(/\D/g, '').slice(0, 3) })}
              aria-invalid={Boolean(error) && !disqualifying}
              className={`mt-1 h-11 w-full border bg-bg text-center font-display text-2xl font-bold focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                error && !disqualifying ? 'border-brand' : 'border-line'
              }`}
            />
          </div>
        ) : (
          <span className={`grid h-12 w-12 shrink-0 -skew-x-6 place-items-center font-display font-bold ${dq ? 'text-base' : 'text-2xl'} ${medal}`}>
            {dq ? 'DQ' : (rank ?? '—')}
          </span>
        )}

        {/* Team + players */}
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-xl leading-none font-bold tracking-wide break-words uppercase">{teamLabel(team)}</p>
            {locked && (
              <span className={`inline-flex items-center gap-1 ${badgeCls} border-up/40 bg-up/10 text-up`}>
                <BadgeCheck size={12} /> Paid out
              </span>
            )}
            {dq && (
              <span className={`${badgeCls} border-brand/40 bg-brand/10 text-brand`}>
                {disqualifying ? 'Disqualify on save' : RESULT_LABEL.disqualified}
              </span>
            )}
            {reinstating && <span className={`${badgeCls} border-up/40 bg-up/10 text-up`}>Reinstate on save</span>}
            {team.result === 'void' && <span className={`${badgeCls} border-line bg-surface-2 text-muted`}>{RESULT_LABEL.void}</span>}
          </div>
          {team.isDisqualified && team.disqualifyReason && (
            <p className={`mt-1.5 text-xs break-words ${reinstating ? 'text-muted line-through' : 'text-fg/80'}`}>
              <span className="text-muted">Disqualified:</span> {team.disqualifyReason}
            </p>
          )}
          {disqualifying && (
            <div className="mt-2">
              <label htmlFor={reasonId} className="block text-xs font-semibold">
                Reason for disqualifying
              </label>
              <textarea
                id={reasonId}
                rows={2}
                value={d.reason}
                maxLength={DISQUALIFY_REASON_MAX + 50}
                onChange={(e) => onChange({ ...d, reason: e.target.value })}
                placeholder="e.g. Teaming with another squad, seen in the replay"
                aria-invalid={Boolean(error)}
                aria-describedby={`${reasonId}-hint`}
                className={`mt-1 block w-full resize-y border bg-bg px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none ${
                  error ? 'border-brand' : 'border-line'
                }`}
              />
              <p id={`${reasonId}-hint`} className="mt-1 text-[0.6875rem] text-muted">
                {d.reason.trim().length}/{DISQUALIFY_REASON_MAX} · No rank, no winnings, entry fee not refunded. The team gets this
                reason on Telegram when the match is completed.
              </p>
            </div>
          )}

          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {(team.players ?? []).map((p, i) => (
              <li key={p.id} className="flex min-w-0 items-center gap-2 border border-line bg-bg pl-2.5">
                <span className="min-w-0 flex-1 py-1.5 leading-tight">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="block truncate font-mono text-[0.6875rem] text-muted">{p.id}</span>
                </span>
                {canEdit ? (
                  <span className="flex shrink-0 items-center border-l border-line">
                    <button type="button" className={step} onClick={() => bump(p.id, -1)} aria-label={`One fewer kill for ${p.name}`} disabled={!Number(d.kills[p.id])}>
                      <Minus size={14} />
                    </button>
                    <input
                      inputMode="numeric"
                      aria-label={`Kills for ${p.name}`}
                      value={d.kills[p.id] ?? ''}
                      onChange={(e) => setKills(p.id, e.target.value)}
                      className="h-9 w-9 bg-transparent text-center font-semibold tabular-nums focus:outline-none"
                    />
                    <button type="button" className={step} onClick={() => bump(p.id, 1)} aria-label={`One more kill for ${p.name}`}>
                      <Plus size={14} />
                    </button>
                  </span>
                ) : (
                  <span className="shrink-0 px-3 font-semibold tabular-nums">
                    {eff.kills[i] ?? 0} <span className="text-xs font-normal text-muted">K</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Totals + actions */}
        <div className="flex w-full items-end justify-between gap-4 sm:w-auto sm:flex-col sm:items-end sm:justify-start">
          <div className="flex gap-5 sm:text-right">
            <div>
              <p className="font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase">Kills</p>
              <p className="font-display text-2xl leading-none font-bold tabular-nums">{eff.totalKills}</p>
            </div>
            <div>
              <p className="font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase">Wins</p>
              <p className="font-display text-2xl leading-none font-bold text-gold tabular-nums">{formatINR(winnings.total)}</p>
              {winnings.bonus > 0 && <p className="text-[0.6875rem] text-muted">{formatINR(winnings.bonus)} bonus</p>}
            </div>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={toggleDq}
              disabled={saving}
              className="inline-flex h-8 items-center gap-1.5 border border-line px-2.5 text-xs font-semibold text-muted transition-colors hover:border-brand hover:text-brand disabled:opacity-40"
            >
              {dq ? <UserCheck size={14} /> : <UserX size={14} />}
              {dq ? (disqualifying ? 'Don’t disqualify' : 'Reinstate') : reinstating ? 'Keep disqualified' : 'Disqualify'}
            </button>
          )}
          {canEdit && dirty && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={onReset}
                disabled={saving}
                aria-label="Undo changes"
                className="grid h-10 w-10 place-items-center border border-line text-muted transition-colors hover:border-brand hover:text-brand disabled:opacity-40"
              >
                <Undo2 size={16} />
              </button>
              <button
                type="button"
                onClick={onSave}
                disabled={saving || Boolean(error)}
                className="cut-sm inline-flex h-10 items-center gap-1.5 bg-brand px-4 font-display text-sm font-bold tracking-wide text-white uppercase transition-[filter] hover:brightness-110 disabled:opacity-40"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
              </button>
            </div>
          )}
          {onPay && !dirty && (
            <button
              type="button"
              onClick={onPay}
              disabled={saving}
              className="inline-flex h-10 items-center gap-1.5 border border-gold/60 bg-gold/10 px-3.5 font-display text-sm font-bold tracking-wide text-fg uppercase transition-colors hover:bg-gold hover:text-black disabled:opacity-40"
            >
              <Banknote size={15} /> Pay
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-brand">
          {error}
        </p>
      )}
    </li>
  );
}
