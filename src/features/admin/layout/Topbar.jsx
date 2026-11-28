import { ChevronDown, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';

import { useLogoutMutation } from '@/features/auth/api/authApi';
import { selectAdmin } from '@/features/auth/authSlice';
import { ThemeToggle } from '@/features/theme';

import { pageTitleFor, ROLE_LABEL } from '../config/nav.config';

const initials = (admin) =>
  (admin?.name || admin?.email || '?')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export default function Topbar({ onMenu }) {
  const admin = useSelector(selectAdmin);
  const { pathname } = useLocation();
  const [logout, { isLoading }] = useLogoutMutation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const [date] = useState(() => today.format(new Date()));

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-bg/95 px-3 backdrop-blur sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="grid h-10 w-10 shrink-0 place-items-center border border-line text-fg lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <p className="truncate font-display text-2xl leading-none font-bold tracking-wide text-fg uppercase">
            {pageTitleFor(pathname)}
          </p>
          <p className="hidden text-xs text-muted sm:block">{date}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="Account menu"
            className="flex items-center gap-3 sm:border-l sm:border-line sm:pl-3"
          >
            <span className="grid h-10 w-10 -skew-x-6 place-items-center brand-gradient font-display text-lg font-bold text-white">
              {initials(admin)}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block max-w-40 truncate text-sm font-semibold text-fg">{admin?.name || admin?.email}</span>
              <span className="block text-xs text-muted">{ROLE_LABEL[admin?.role] ?? admin?.role}</span>
            </span>
            <ChevronDown size={16} className={`hidden text-muted transition-transform sm:block ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div role="menu" className="hud absolute right-0 mt-3 w-64 border border-line bg-surface shadow-ink">
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-sm font-semibold text-fg">{admin?.name || 'Staff member'}</p>
                <p className="truncate text-xs text-muted">{admin?.email}</p>
              </div>
              <Link
                role="menuitem"
                to="/admin/security"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 font-display text-lg font-semibold tracking-wide text-fg uppercase hover:bg-surface-2 hover:text-brand"
              >
                <ShieldCheck size={17} className="-mt-1" /> Security
              </Link>
              <button
                role="menuitem"
                type="button"
                disabled={isLoading}
                onClick={() => logout()}
                className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 font-display text-lg font-semibold tracking-wide text-brand uppercase hover:bg-surface-2"
              >
                <LogOut size={17} className="-mt-1" /> {isLoading ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
