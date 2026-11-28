import { Check, X } from 'lucide-react';

import { passwordChecks, passwordScore } from '../utils/passwordPolicy';

const LABELS = ['Too weak', 'Weak', 'Okay', 'Strong', 'Very strong'];
const COLORS = ['bg-brand', 'bg-brand', 'bg-warn', 'bg-up', 'bg-up'];

export default function PasswordStrength({ password, email }) {
  const checks = passwordChecks(password, email);
  const allOk = checks.every((c) => c.ok);
  const score = allOk ? Math.max(passwordScore(password), 2) : Math.min(passwordScore(password), 1);

  return (
    <div className="space-y-3" aria-live="polite">
      <div>
        <div className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-2 flex-1 -skew-x-12 transition-colors duration-300 ${password && i < Math.max(score, 1) ? COLORS[score] : 'bg-surface-2'}`}
            />
          ))}
        </div>
        {password && <p className="mt-1.5 font-display text-sm font-bold tracking-wider text-muted uppercase">Strength: {LABELS[score]}</p>}
      </div>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {checks.map((c) => (
          <li key={c.id} className={`flex items-center gap-2 text-xs ${c.ok ? 'text-up' : 'text-muted'}`}>
            {c.ok ? <Check size={14} /> : <X size={14} />}
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
