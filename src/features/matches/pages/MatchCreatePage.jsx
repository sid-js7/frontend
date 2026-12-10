import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { SITE } from '@/shared/config/site.config';

import { useCreateMatchMutation } from '../api/matchesApi';
import MatchForm from '../components/MatchForm';
import { initialMatchForm, toMatchPayload } from '../utils/matchForm';

export default function MatchCreatePage() {
  const navigate = useNavigate();
  const [initial] = useState(initialMatchForm);
  const [createMatch, { isLoading, error, reset }] = useCreateMatchMutation();

  useEffect(() => {
    document.title = `New match — ${SITE.name} Admin`;
  }, []);

  const onSubmit = async (form, image) => {
    try {
      const match = await createMatch({ data: toMatchPayload(form), image }).unwrap();
      navigate(`/admin/matches/${match._id}`, {
        replace: true,
        state: { flash: 'Match created. Players can now register in the bot.' }
      });
    } catch {
      /* shown in the form */
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Link to="/admin/matches" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand">
          <ArrowLeft size={15} /> All matches
        </Link>
        <h1 className="mt-2 text-5xl leading-[0.9] sm:text-6xl">New match</h1>
      </div>
      <MatchForm initial={initial} onSubmit={onSubmit} isSaving={isLoading} serverError={error} onEdit={() => error && reset()} />
    </div>
  );
}
