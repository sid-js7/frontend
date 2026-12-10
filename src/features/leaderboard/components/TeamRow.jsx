import { Banknote, BadgeCheck, Loader2, Minus, Plus, Save, Undo2 } from 'lucide-react';

import { formatINR } from '@/features/matches/utils/format';

import { MAX_KILLS_PER_PLAYER, teamLabel } from '../utils/leaderboard.util';

const step =
  'grid h-9 w-8 shrink-0 place-items-center text-muted transition-colors hover:text-brand disabled:pointer-events-none disabled:opacity-30';

/**
 * One team on the board. Editable (rank + kills per player) only when
 * `editable`; teams already paid out are always read-only. `onPay` shows a
 * Pay button (saved winnings, not paid yet).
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
              placeholder="—"
              value={d.rank}
              onChange={(e) => onChange({ ...d, rank: e.target.value.replace(/\D/g, '').slice(0, 3) })}
              aria-invalid={Boolean(error)}
              className={`mt-1 h-11 w-full border bg-bg text-center font-display text-2xl font-bold focus:border-brand focus:outline-none ${
                error ? 'border-brand' : 'border-line'
              }`}
            />
          </div>
        ) : (
          <span className={`grid h-12 w-12 shrink-0 -skew-x-6 place-items-center font-display text-2xl font-bold ${medal}`}>
            {rank ?? '—'}
          </span>
        )}

        {/* Team + players */}
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-xl leading-none font-bold tracking-wide break-words uppercase">{teamLabel(team)}</p>
            {locked && (
              <span className="inline-flex items-center gap-1 border border-up/40 bg-up/10 px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest text-up uppercase">
                <BadgeCheck size={12} /> Paid out
              </span>
            )}
            {team.isDisqualified && (
              <span className="border border-brand/40 bg-brand/10 px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest text-brand uppercase">
                Disqualified
              </span>
            )}
          </div>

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
