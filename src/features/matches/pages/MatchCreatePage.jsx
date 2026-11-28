import { ArrowLeft, CalendarClock, Gamepad2, Gift, Loader2, Plus, Ticket } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Field, Segmented } from '@/features/admin/components/form';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import Panel from '@/features/admin/components/Panel';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useCreateMatchMutation } from '../api/matchesApi';
import RewardsEditor from '../components/RewardsEditor';
import {
  FORMAT_LABEL,
  GAMES,
  isTeamVsTeam,
  MAP_LABEL,
  mapsFor,
  MODE_LABEL,
  modesFor,
  slotsFor,
  TITLE_MAX
} from '../config/match.config';
import { formatINR, toLocalInput, toPaise } from '../utils/format';
import {
  initialMatchForm,
  normalizeMatchForm,
  playersFor,
  prizePoolOf,
  toMatchPayload,
  validateMatchForm
} from '../utils/matchForm';

export default function MatchCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialMatchForm);
  const [submitted, setSubmitted] = useState(false);
  const [createMatch, { isLoading, error: serverError, reset }] = useCreateMatchMutation();

  useEffect(() => {
    document.title = `New match — ${SITE.name} Admin`;
  }, []);

  const errors = useMemo(() => (submitted ? validateMatchForm(form) : {}), [form, submitted]);
  const set = (patch) => {
    if (serverError) reset();
    setForm((f) => normalizeMatchForm({ ...f, ...patch }));
  };

  const slots = slotsFor(form);
  const players = playersFor(form);
  const entry = /^\d+(\.\d{1,2})?$/.test(form.entryFee) ? toPaise(form.entryFee) : 0;
  const pool = prizePoolOf(form);
  const collection = entry * slots;
  const [minLocal] = useState(() => toLocalInput(new Date()));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateMatchForm(form);
    if (Object.keys(found).length) {
      // Bring the first problem into view.
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ block: 'center' }));
      return;
    }
    try {
      const match = await createMatch(toMatchPayload(form)).unwrap();
      navigate(`/admin/matches/${match._id}`, { replace: true, state: { flash: 'Match created. Players can now register in the bot.' } });
    } catch {
      /* shown below */
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div>
        <Link to="/admin/matches" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand">
          <ArrowLeft size={15} /> All matches
        </Link>
        <h1 className="mt-2 text-5xl leading-[0.9] sm:text-6xl">New match</h1>
      </div>

      {serverError && (
        <FormAlert title="Couldn't create the match">
          <p>{serverError.message}</p>
          {serverError.details?.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {serverError.details.map((d, i) => (
                <li key={i}>{typeof d?.message === 'string' ? d.message : 'Invalid value'}</li>
              ))}
            </ul>
          )}
        </FormAlert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <Panel title="Game & format" icon={Gamepad2}>
            <div className="grid gap-5">
              <Field id="title" label="Match name" error={errors.title} hint="Shown to players in the bot, e.g. “Erangel Squad Showdown”.">
                <input
                  id="title"
                  value={form.title}
                  maxLength={TITLE_MAX}
                  autoComplete="off"
                  onChange={(e) => set({ title: e.target.value })}
                  className={controlCls(errors.title)}
                  {...describedBy('title', errors.title, true)}
                />
              </Field>

              <Segmented label="Game" value={form.game} options={GAMES} onChange={(game) => set({ game })} />

              <Segmented
                label="Mode"
                value={form.mode}
                options={modesFor(form.game).map((m) => ({ value: m, label: MODE_LABEL[m] }))}
                onChange={(mode) => set({ mode })}
              />

              <Segmented
                label="Team format"
                value={form.teamFormat}
                disabled={isTeamVsTeam(form.mode)}
                hint={isTeamVsTeam(form.mode) ? `${MODE_LABEL[form.mode]} is always squad vs squad.` : undefined}
                options={['solo', 'duo', 'squad'].map((f) => ({ value: f, label: FORMAT_LABEL[f] }))}
                onChange={(teamFormat) => set({ teamFormat })}
              />

              <Field id="map" label="Map" error={errors.map}>
                <select id="map" value={form.map} onChange={(e) => set({ map: e.target.value })} className={controlCls(errors.map)}>
                  {mapsFor(form.game, form.mode).map((m) => (
                    <option key={m} value={m}>
                      {MAP_LABEL[m]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Panel>

          <Panel title="Entry & schedule" icon={CalendarClock}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="entryFee" label="Entry fee (₹)" error={errors.entryFee} hint="Per team. 0 makes it a free match.">
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">₹</span>
                  <input
                    id="entryFee"
                    inputMode="decimal"
                    placeholder="0"
                    value={form.entryFee}
                    onChange={(e) => set({ entryFee: e.target.value.replace(/[^\d.]/g, '') })}
                    className={`pl-8 ${controlCls(errors.entryFee)}`}
                    {...describedBy('entryFee', errors.entryFee, true)}
                  />
                </div>
              </Field>

              <Field
                id="maxBonusPercent"
                label="Bonus usable (%)"
                error={errors.maxBonusPercent}
                hint={entry > 0 ? 'Share of the fee players may pay from bonus balance.' : 'Not used for free matches.'}
              >
                <input
                  id="maxBonusPercent"
                  inputMode="numeric"
                  disabled={entry === 0}
                  value={form.maxBonusPercent}
                  onChange={(e) => set({ maxBonusPercent: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                  className={controlCls(errors.maxBonusPercent)}
                  {...describedBy('maxBonusPercent', errors.maxBonusPercent, true)}
                />
              </Field>

              <Field id="registrationClose" label="Registration closes" error={errors.registrationClose}>
                <input
                  id="registrationClose"
                  type="datetime-local"
                  min={minLocal}
                  value={form.registrationClose}
                  onChange={(e) => set({ registrationClose: e.target.value })}
                  className={controlCls(errors.registrationClose)}
                  {...describedBy('registrationClose', errors.registrationClose)}
                />
              </Field>

              <Field id="matchStart" label="Match starts" error={errors.matchStart}>
                <input
                  id="matchStart"
                  type="datetime-local"
                  min={form.registrationClose || minLocal}
                  value={form.matchStart}
                  onChange={(e) => set({ matchStart: e.target.value })}
                  className={controlCls(errors.matchStart)}
                  {...describedBy('matchStart', errors.matchStart)}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Prizes" icon={Gift}>
            <RewardsEditor
              rewards={form.rewards}
              onChange={(rewards) => set({ rewards })}
              rowErrors={errors.rewardRows}
              error={errors.rewards}
              players={players}
            />
          </Panel>
        </div>

        {/* Summary: sticky beside the form on desktop, after it on mobile. */}
        <aside className="min-w-0 lg:sticky lg:top-20">
          <Panel title="Summary" icon={Ticket}>
            <dl className="space-y-3 text-sm">
              <Row label="Lobby" value={`${slots} ${form.teamFormat === 'solo' ? 'players' : 'teams'}`} />
              <Row label="Players" value={players} />
              <Row label="Entry fee" value={entry ? formatINR(entry) : 'Free'} />
              <Row label="Full-lobby collection" value={formatINR(collection)} />
              <div className="border-t border-line pt-3">
                <Row label="Prize pool" value={formatINR(pool)} big />
              </div>
              {entry > 0 && (
                <Row
                  label="Margin if full"
                  value={formatINR(collection - pool)}
                  tone={collection - pool < 0 ? 'text-brand' : 'text-up'}
                />
              )}
            </dl>

            {entry === 0 && pool > 0 && (
              <p className="mt-4 border-l-2 border-warn bg-warn/10 px-3 py-2 text-xs text-fg/80">
                Free match: the platform expense wallet funds the {formatINR(pool)} prize pool when you start it.
              </p>
            )}
            {entry > 0 && collection - pool < 0 && (
              <p className="mt-4 border-l-2 border-brand bg-brand/10 px-3 py-2 text-xs text-fg/80">
                Prizes exceed what a full lobby pays in.
              </p>
            )}

            <Button type="submit" className="mt-6 w-full" disabled={isLoading}>
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
              {isLoading ? 'Creating…' : 'Create match'}
            </Button>
            <p className="mt-3 text-center text-xs text-muted">The match opens for registration right away.</p>
          </Panel>
        </aside>
      </div>
    </form>
  );
}

function Row({ label, value, big = false, tone = '' }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={`text-right font-semibold tabular-nums ${big ? 'font-display text-3xl leading-none font-extrabold text-gold' : 'text-fg'} ${tone}`}
      >
        {value}
      </dd>
    </div>
  );
}
