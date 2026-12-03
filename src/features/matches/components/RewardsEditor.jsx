import { Crosshair, Plus, Trash2, Trophy } from 'lucide-react';

import { controlCls } from '@/features/admin/utils/formStyles';

import { MAX_REWARDS, REWARD_TYPES } from '../config/match.config';
import { newKillReward, newPlacementReward } from '../utils/matchForm';

const small = 'font-display text-xs font-bold tracking-widest text-muted uppercase';
const addBtn =
  'inline-flex h-10 items-center gap-1.5 border border-line px-3.5 font-display text-sm font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40';

/**
 * Placement prizes (one per rank and type) plus per-kill rewards (one per
 * type). `disabled` shows them read-only (locked after registration).
 */
export default function RewardsEditor({ rewards, onChange, rowErrors = {}, error, players, disabled = false }) {
  const update = (key, patch) => onChange(rewards.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key) => onChange(rewards.filter((r) => r.key !== key));
  const nextRank = Math.max(0, ...rewards.filter((r) => r.basis === 'placement').map((r) => Number(r.rank) || 0)) + 1;
  const usedKillTypes = new Set(rewards.filter((r) => r.basis === 'kill').map((r) => r.rewardType));
  const freeKillType = REWARD_TYPES.find((t) => !usedKillTypes.has(t.value))?.value;
  const full = rewards.length >= MAX_REWARDS;

  // Placement rows first (by rank), per-kill rows last — the order the server stores.
  const sorted = [...rewards].sort((a, b) =>
    a.basis === b.basis ? (Number(a.rank) || 0) - (Number(b.rank) || 0) : a.basis === 'kill' ? 1 : -1
  );

  return (
    <fieldset className="min-w-0 space-y-3" disabled={disabled}>
      <legend className="sr-only">Prizes</legend>
      {sorted.length === 0 && (
        <p className="border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
          No prizes yet. Add a placement prize or a per-kill reward.
        </p>
      )}

      {sorted.map((r) => {
        const err = rowErrors[r.key];
        const id = `reward-${r.key}`;
        return (
          <div key={r.key} className={`border bg-bg p-3 ${err ? 'border-brand' : 'border-line'} ${disabled ? 'opacity-70' : ''}`}>
            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[6rem_1fr_1fr_auto]">
              {r.basis === 'placement' ? (
                <div className="min-w-0">
                  <label htmlFor={`${id}-rank`} className={small}>
                    <Trophy size={12} className="mr-1 inline -translate-y-px text-gold" />
                    Rank
                  </label>
                  <input
                    id={`${id}-rank`}
                    inputMode="numeric"
                    value={r.rank}
                    onChange={(e) => update(r.key, { rank: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                    className={`mt-1 h-11 py-0 ${controlCls(false)}`}
                  />
                </div>
              ) : (
                <div className="min-w-0">
                  <p className={small}>Basis</p>
                  <p className="mt-1 flex h-11 items-center gap-1.5 font-display text-base font-bold tracking-wide uppercase">
                    <Crosshair size={15} className="text-brand" /> Per kill
                  </p>
                </div>
              )}

              <div className="min-w-0">
                <label htmlFor={`${id}-type`} className={small}>
                  Type
                </label>
                <select
                  id={`${id}-type`}
                  value={r.rewardType}
                  onChange={(e) => update(r.key, { rewardType: e.target.value })}
                  className={`mt-1 h-11 py-0 ${controlCls(false)}`}
                >
                  {REWARD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 min-w-0 sm:col-span-1">
                <label htmlFor={`${id}-amount`} className={small}>
                  {r.rewardType === 'item' ? 'Value' : 'Amount'} (₹){r.basis === 'kill' ? ' per kill' : ''}
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">₹</span>
                  <input
                    id={`${id}-amount`}
                    inputMode="decimal"
                    placeholder="0"
                    value={r.amount}
                    aria-invalid={Boolean(err)}
                    aria-describedby={err ? `${id}-error` : undefined}
                    onChange={(e) => update(r.key, { amount: e.target.value.replace(/[^\d.]/g, '') })}
                    className={`h-11 py-0 pl-8 ${controlCls(false)}`}
                  />
                </div>
              </div>

              {!disabled && (
                <button
                  type="button"
                  onClick={() => remove(r.key)}
                  aria-label={r.basis === 'kill' ? `Remove ${r.rewardType} per-kill reward` : `Remove rank ${r.rank} prize`}
                  className="col-span-2 inline-flex h-11 items-center justify-center gap-2 border border-line text-sm text-muted transition-colors hover:border-brand hover:text-brand sm:col-span-1 sm:w-11"
                >
                  <Trash2 size={16} />
                  <span className="sm:sr-only">Remove</span>
                </button>
              )}
            </div>
            {err && (
              <p id={`${id}-error`} role="alert" className="mt-2 text-xs text-brand">
                {err}
              </p>
            )}
            {!err && r.rewardType === 'item' && (
              <p className="mt-2 text-xs text-muted">Item prizes count toward the prize pool but are handed out manually, not paid to wallets.</p>
            )}
            {!err && r.basis === 'kill' && r.rewardType !== 'item' && players > 0 && (
              <p className="mt-2 text-xs text-muted">Budgeted for up to {players} kills (one per player in the lobby).</p>
            )}
          </div>
        );
      })}

      {error && (
        <p role="alert" className="text-xs text-brand">
          {error}
        </p>
      )}

      {!disabled && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={full} onClick={() => onChange([...rewards, newPlacementReward(nextRank)])} className={addBtn}>
            <Plus size={15} /> Placement prize
          </button>
          <button
            type="button"
            disabled={full || !freeKillType}
            onClick={() => onChange([...rewards, newKillReward(freeKillType)])}
            className={addBtn}
          >
            <Plus size={15} /> Per-kill reward
          </button>
        </div>
      )}
    </fieldset>
  );
}
