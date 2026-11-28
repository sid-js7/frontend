import { KeyRound, Loader2, MonitorX } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useLogoutAllMutation } from '@/features/auth/api/authApi';
import ChangePasswordForm from '@/features/auth/components/ChangePasswordForm';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import Panel from '../components/Panel';

export default function SecurityPage() {
  const [logoutAll, { isLoading }] = useLogoutAllMutation();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    document.title = `Security — ${SITE.name} Admin`;
  }, []);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
      <Panel title="Change password" icon={KeyRound}>
        <p className="mb-6 text-sm text-muted">Changing your password signs out every other session.</p>
        <ChangePasswordForm />
      </Panel>

      <Panel title="Sign out everywhere" icon={MonitorX}>
        <p className="text-sm text-muted">
          Ends every session on every device, including this one. Use it if you think someone else accessed your
          account.
        </p>
        <div className="mt-6">
          {confirming ? (
            <div className="space-y-3">
              <p className="font-display text-lg font-semibold tracking-wide text-brand uppercase">Are you sure?</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => logoutAll()} disabled={isLoading}>
                  {isLoading ? <Loader2 size={18} className="animate-spin" /> : <MonitorX size={18} />} Yes, sign out all
                </Button>
                <Button variant="ghost" onClick={() => setConfirming(false)} disabled={isLoading}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setConfirming(true)}>
              <MonitorX size={18} /> Sign out all sessions
            </Button>
          )}
        </div>
      </Panel>
    </div>
  );
}
