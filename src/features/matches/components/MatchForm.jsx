import { CalendarClock, Gamepad2, Gift, ImageIcon, Loader2, Lock, Plus, Save, Ticket } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Field, Segmented } from '@/features/admin/components/form';
import Panel from '@/features/admin/components/Panel';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';

import {
  FORMAT_LABEL,
  GAMES,
  imageFileError,
  isTeamVsTeam,
  MAP_LABEL,
  mapsFor,
  MODE_LABEL,
  modesFor,
  PERSPECTIVES,
  slotsFor,
  TITLE_MAX
} from '../config/match.config';
import { formatINR, toLocalInput, toPaise } from '../utils/format';
import {
  normalizeMatchForm,
  playersFor,
  PRIZE_COVER_FIELDS,
  prizeCoverError,
  prizePoolOf,
  toUpdatePayload,
  validateMatchForm
} from '../utils/matchForm';
import ImagePicker from './ImagePicker';
import RewardsEditor from './RewardsEditor';

/** Server field errors ({ field, message }) → form keys. */
const SERVER_FIELD = { reward: 'rewards' };

/**
 * Match setup form shared by create and edit.
 *
 * `locked`: teams have registered, so the game setup and money fields are
 * read-only (the backend refuses to change them). `onSubmit(form)` returns a
 * promise; server errors come back through `serverError`.
 */
export default function MatchForm({ initial, mode = 'create', locked = false, onSubmit, isSaving, serverError, onEdit }) {
  const [form, setForm] = useState(initial);
  const [image, setImage] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [minLocal] = useState(() => toLocalInput(new Date()));
  const isEdit = mode === 'edit';
  // A new match needs its banner; edits change it from the match page.
  const imageError = !isEdit && (submitted || image) ? imageFileError(image) : null;

  const checkClose = !isEdit || form.registrationClose !== initial.registrationClose;
  // The backend checks the prize cover on create, and on edit only when fees, slots or prizes change.
  const checkCover = useMemo(
    () => !isEdit || Object.keys(toUpdatePayload(form, initial)).some((k) => PRIZE_COVER_FIELDS.includes(k)),
    [isEdit, form, initial]
  );
  const errors = useMemo(
    () => (submitted ? validateMatchForm(form, { checkClose, checkCover }) : {}),
    [form, submitted, checkClose, checkCover]
  );

  // Server-side setup issues (422 details) shown on the matching field.
  const serverFields = useMemo(() => {
    const out = {};
    for (const d of serverError?.details ?? []) {
      const k = SERVER_FIELD[d?.field] ?? d?.field;
      if (k && typeof d?.message === 'string' && !out[k]) out[k] = d.message;
    }
    return out;
  }, [serverError]);
  const err = (k) => errors[k] ?? serverFields[k];

  // Bring a server refusal into view: the field it names (e.g. the prize cover error on
  // "Teams needed to start"), else the alert at the top of the form.
  useEffect(() => {
    if (!serverError) return;
    requestAnimationFrame(() =>
      (document.querySelector('[aria-invalid="true"]') ?? document.querySelector('[role="alert"]'))?.scrollIntoView({ block: 'center' })
    );
  }, [serverError]);

  const set = (patch) => {
    onEdit?.();
    setForm((f) => normalizeMatchForm(f, { ...f, ...patch }));
  };

  const slots = slotsFor(form);
  const players = playersFor(form);
  const entry = /^\d+(\.\d{1,2})?$/.test(String(form.entryFee).trim()) ? toPaise(form.entryFee) : 0;
  const required = Math.max(0, Number.parseInt(form.requiredSlot, 10) || 0);
  const pool = prizePoolOf(form);
  const fullCollection = entry * slots;
  const minCollection = entry * Math.min(required || slots, slots);
  const coverProblem = prizeCoverError(form);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateMatchForm(form, { checkClose, checkCover });
    if (Object.keys(found).length || (!isEdit && imageFileError(image))) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ block: 'center' }));
      return;
    }
    await onSubmit(form, image);
  };

  const lockHint = locked ? 'Locked — teams have already registered.' : undefined;

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {serverError && (
        <FormAlert title={isEdit ? "Couldn't save the match" : "Couldn't create the match"}>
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

      {locked && (
        <FormAlert tone="info" title="Teams have registered">
          Only the name, schedule and required slots can change now. Game, format, fee and prizes are locked so nobody&apos;s
          entry changes after they paid. To change those, cancel the match (every team is refunded) and create a new one.
        </FormAlert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <Panel title="Game & format" icon={Gamepad2}>
            <div className="grid gap-5">
              <Field id="title" label="Match name" error={err('title')} hint="Shown to players in the bot, e.g. “Erangel Squad Showdown”.">
                <input
                  id="title"
                  value={form.title}
                  maxLength={TITLE_MAX}
                  autoComplete="off"
                  onChange={(e) => set({ title: e.target.value })}
                  className={controlCls(err('title'))}
                  {...describedBy('title', err('title'), true)}
                />
              </Field>

              <Segmented label="Game" value={form.game} options={GAMES} disabled={locked} hint={lockHint} onChange={(game) => set({ game })} />

              <Segmented
                label="Mode"
                value={form.mode}
                disabled={locked}
                options={modesFor(form.game).map((m) => ({ value: m, label: MODE_LABEL[m] }))}
                onChange={(mode) => set({ mode })}
              />

              <Segmented
                label="Team format"
                value={form.teamFormat}
                disabled={locked}
                hint={isTeamVsTeam(form.mode) ? `${MODE_LABEL[form.mode]} is always one team against another.` : undefined}
                options={['solo', 'duo', 'squad'].map((f) => ({ value: f, label: FORMAT_LABEL[f] }))}
                onChange={(teamFormat) => set({ teamFormat })}
              />

              <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
                <Field id="map" label="Map" error={err('map')}>
                  <select
                    id="map"
                    value={form.map}
                    disabled={locked}
                    onChange={(e) => set({ map: e.target.value })}
                    className={controlCls(err('map'))}
                  >
                    {mapsFor(form.game, form.mode).map((m) => (
                      <option key={m} value={m}>
                        {MAP_LABEL[m]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Segmented
                  label="Perspective"
                  value={form.perspective}
                  disabled={locked}
                  options={PERSPECTIVES}
                  onChange={(perspective) => set({ perspective })}
                />
              </div>
            </div>
          </Panel>

          <Panel title="Entry & schedule" icon={CalendarClock}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="entryFee" label="Entry fee (₹)" error={err('entryFee')} hint={lockHint ?? 'Per team. 0 makes it a free match.'}>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">₹</span>
                  <input
                    id="entryFee"
                    inputMode="decimal"
                    placeholder="0"
                    disabled={locked}
                    value={form.entryFee}
                    onChange={(e) => set({ entryFee: e.target.value.replace(/[^\d.]/g, '') })}
                    className={`pl-8 ${controlCls(err('entryFee'))}`}
                    {...describedBy('entryFee', err('entryFee'), true)}
                  />
                </div>
              </Field>

              <Field
                id="maxBonusPercent"
                label="Bonus usable (%)"
                error={err('maxBonusPercent')}
                hint={entry > 0 ? 'Share of the fee players may pay from bonus balance.' : 'Not used for free matches.'}
              >
                <input
                  id="maxBonusPercent"
                  inputMode="numeric"
                  disabled={locked || entry === 0}
                  value={form.maxBonusPercent}
                  onChange={(e) => set({ maxBonusPercent: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                  className={controlCls(err('maxBonusPercent'))}
                  {...describedBy('maxBonusPercent', err('maxBonusPercent'), true)}
                />
              </Field>

              <Field
                id="requiredSlot"
                label="Teams needed to start"
                error={err('requiredSlot')}
                hint={`Of ${slots} slots. You can start once this many teams have joined.`}
                className="sm:col-span-2"
              >
                <input
                  id="requiredSlot"
                  inputMode="numeric"
                  value={form.requiredSlot}
                  onChange={(e) => set({ requiredSlot: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                  className={`sm:max-w-40 ${controlCls(err('requiredSlot'))}`}
                  {...describedBy('requiredSlot', err('requiredSlot'), true)}
                />
              </Field>

              <Field id="registrationClose" label="Registration closes" error={err('registrationClose')}>
                <input
                  id="registrationClose"
                  type="datetime-local"
                  min={checkClose ? minLocal : undefined}
                  value={form.registrationClose}
                  onChange={(e) => set({ registrationClose: e.target.value })}
                  className={controlCls(err('registrationClose'))}
                  {...describedBy('registrationClose', err('registrationClose'))}
                />
              </Field>

              <Field id="matchStart" label="Match starts" error={err('matchStart')}>
                <input
                  id="matchStart"
                  type="datetime-local"
                  min={form.registrationClose || minLocal}
                  value={form.matchStart}
                  onChange={(e) => set({ matchStart: e.target.value })}
                  className={controlCls(err('matchStart'))}
                  {...describedBy('matchStart', err('matchStart'))}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Prizes" icon={locked ? Lock : Gift}>
            <RewardsEditor
              rewards={form.rewards}
              onChange={(rewards) => set({ rewards })}
              rowErrors={errors.rewardRows}
              error={err('rewards')}
              players={players}
              disabled={locked}
            />
          </Panel>
        </div>

        {/* Summary: sticky beside the form on desktop, after it on mobile. */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-20">
          {!isEdit && (
            <Panel title="Banner" icon={ImageIcon} bodyClassName="p-4">
              <ImagePicker
                id="image"
                file={image}
                onChange={(f) => {
                  onEdit?.();
                  setImage(f);
                }}
                error={imageError ?? serverFields.image}
                hint="Shown with the match in the bot. Landscape works best (16:9)."
                disabled={isSaving}
              />
            </Panel>
          )}
          <Panel title="Summary" icon={Ticket}>
            <dl className="space-y-3 text-sm">
              <Row label="Lobby" value={`${slots} ${form.teamFormat === 'solo' ? 'players' : 'teams'}`} />
              <Row label="Needed to start" value={required || '—'} />
              <Row label="Players if full" value={players} />
              <Row label="Entry fee" value={entry ? formatINR(entry) : 'Free'} />
              {entry > 0 && (
                <>
                  <Row label="Collected at minimum" value={formatINR(minCollection)} />
                  <Row label="Collected if full" value={formatINR(fullCollection)} />
                </>
              )}
              <div className="border-t border-line pt-3">
                <Row label="Prize pool" value={formatINR(pool)} big />
              </div>
              {entry > 0 && (
                <Row
                  label="Margin if full"
                  value={formatINR(fullCollection - pool)}
                  tone={fullCollection - pool < 0 ? 'text-brand' : 'text-up'}
                />
              )}
            </dl>

            {entry === 0 && pool > 0 && (
              <p className="mt-4 border-l-2 border-warn bg-warn/10 px-3 py-2 text-xs text-fg/80">
                Free match: the platform expense wallet funds the {formatINR(pool)} prize pool when you start it, and gets it back if
                the match is cancelled.
              </p>
            )}
            {coverProblem && (
              <p className="mt-4 border-l-2 border-brand bg-brand/10 px-3 py-2 text-xs text-fg/80">
                {checkCover ? (
                  <>
                    A paid match must cover its prize pool with the fees of the teams needed to start. {required} teams ×{' '}
                    {formatINR(entry)} = {formatINR(minCollection)}, less than the {formatINR(pool)} prize pool, so it can&apos;t be
                    saved. Raise the entry fee or the teams needed, or lower the prizes.
                  </>
                ) : (
                  <>
                    This match was set up before the prize cover rule: {required} teams × {formatINR(entry)} ={' '}
                    {formatINR(minCollection)}, less than the {formatINR(pool)} prize pool. Starting it is refused unless the fees
                    collected cover the pool; raise the teams needed, or cancel it to refund the players.
                  </>
                )}
              </p>
            )}

            <Button type="submit" className="mt-6 w-full" disabled={isSaving}>
              {isSaving ? <Loader2 size={18} className="animate-spin" /> : isEdit ? <Save size={18} /> : <Plus size={18} />}
              {isSaving ? (isEdit ? 'Saving…' : 'Creating…') : isEdit ? 'Save changes' : 'Create match'}
            </Button>
            <p className="mt-3 text-center text-xs text-muted">
              {isEdit ? 'Only the fields you changed are sent.' : 'The match opens for registration right away.'}
            </p>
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
