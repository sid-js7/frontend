import { ArrowLeft, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import Flash from '@/features/admin/components/Flash';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useGetMatchQuery, useUpdateMatchMutation } from '../api/matchesApi';
import { MatchImageCard } from '../components/MatchImages';
import MatchForm from '../components/MatchForm';
import { formFromMatch, toUpdatePayload } from '../utils/matchForm';

/** Edit an open match. The backend refuses edits in any other status. */
export default function MatchEditPage() {
  const { matchId } = useParams();
  const valid = isObjectId(matchId);
  const { data: match, error, isLoading, refetch } = useGetMatchQuery(matchId, { skip: !valid });

  useEffect(() => {
    document.title = `Edit ${match?.title || 'match'} — ${SITE.name} Admin`;
  }, [match?.title]);

  const back = (
    <Link
      to={valid ? `/admin/matches/${matchId}` : '/admin/matches'}
      className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand"
    >
      <ArrowLeft size={15} /> {valid ? 'Back to match' : 'All matches'}
    </Link>
  );

  if (!valid || error?.status === 404 || error?.status === 400) {
    return (
      <div className="hud border border-line bg-surface">
        <EmptyState title="Match not found" text="It may have been deleted, or the link is wrong." action={back} />
      </div>
    );
  }
  if (isLoading) return <LoadingState label="Loading match" />;
  if (error || !match) return <ErrorState error={error} onRetry={refetch} className="hud border border-line bg-surface" />;

  if (match.status !== 'open') {
    return (
      <div className="space-y-5">
        {back}
        <FormAlert tone="info" title="This match can't be edited">
          Only open matches can be edited — this one is {match.status}.
        </FormAlert>
        <Button to={`/admin/matches/${match._id}`} variant="outline" size="sm">
          <ArrowLeft size={16} /> Back to match
        </Button>
      </div>
    );
  }

  // Keyed by id only: replacing the banner updates the match, and that
  // must not wipe edits not saved yet. The form starts from the first copy.
  return <EditForm key={match._id} match={match} back={back} />;
}

function EditForm({ match, back }) {
  const navigate = useNavigate();
  const [initial] = useState(() => formFromMatch(match));
  const [notice, setNotice] = useState(null);
  const [flash, setFlash] = useState(null);
  const [updateMatch, { isLoading, error, reset }] = useUpdateMatchMutation();

  const onSubmit = async (form) => {
    const changes = toUpdatePayload(form, initial);
    if (Object.keys(changes).length === 0) {
      setNotice('Nothing changed yet.');
      return;
    }
    try {
      await updateMatch({ id: match._id, changes }).unwrap();
      navigate(`/admin/matches/${match._id}`, { replace: true, state: { flash: 'Match details saved.' } });
    } catch {
      /* shown in the form */
    }
  };

  return (
    <div className="space-y-5">
      <div>
        {back}
        <p className="mt-2 flex items-center gap-2 font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">
          <Pencil size={14} /> Edit match
        </p>
        <h1 className="text-4xl leading-[0.9] break-words sm:text-5xl">{match.title}</h1>
      </div>
      <Flash flash={flash} onDismiss={() => setFlash(null)} />
      <section className="hud grid gap-4 border border-line bg-surface p-4 sm:grid-cols-[16rem_minmax(0,1fr)] sm:items-center">
        <MatchImageCard match={match} onFlash={setFlash} className="aspect-[16/9]" />
        <div className="text-sm">
          <p className="font-display text-base font-bold tracking-wide uppercase">Banner</p>
          <p className="mt-1 text-muted">
            Shown with the match in the bot. Replacing it saves straight away, separately from the form below. It can change
            while the match is open or live.
          </p>
        </div>
      </section>
      {notice && (
        <FormAlert tone="info" title="No changes">
          {notice}
        </FormAlert>
      )}
      <MatchForm
        mode="edit"
        initial={initial}
        locked={match.filledSlots > 0}
        onSubmit={onSubmit}
        isSaving={isLoading}
        serverError={error}
        onEdit={() => {
          setNotice(null);
          if (error) reset();
        }}
      />
    </div>
  );
}
