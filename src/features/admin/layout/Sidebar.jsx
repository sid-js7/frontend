import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { NavLink, useLocation } from 'react-router-dom';

import { selectAdmin } from '@/features/auth/authSlice';
import Logo from '@/shared/components/ui/Logo';

import { ADMIN_NAV } from '../config/nav.config';

function NavItems({ role }) {
  return (
    <nav aria-label="Admin" className="thin-scroll flex-1 overflow-y-auto py-4">
      {ADMIN_NAV.map((section) => {
        const items = section.items.filter((i) => !i.roles || i.roles.includes(role));
        if (!items.length) return null;
        return (
          <div key={section.group} className="mb-4">
            <p className="px-5 pb-1 font-display text-xs font-bold tracking-[0.25em] text-muted/80 uppercase">{section.group}</p>
            <ul>
              {items.map(({ label, to, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 border-l-4 px-5 py-2.5 font-display text-lg font-semibold tracking-wide uppercase transition-colors ${
                        isActive ? 'border-brand bg-brand/10 text-fg' : 'border-transparent text-muted hover:text-brand'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={18} className={`-mt-1 ${isActive ? 'text-brand' : ''}`} />
                        {label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function Status() {
  return (
    <div className="border-t border-line px-5 py-4">
      <p className="flex items-center gap-2 text-xs text-muted">
        <span className="h-2 w-2 animate-blink rounded-full bg-up" /> Secure session active
      </p>
    </div>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  const admin = useSelector(selectAdmin);
  const { pathname } = useLocation();

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onClose]);

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-line bg-surface lg:flex xl:w-64">
        <div className="flex h-16 shrink-0 items-center border-b border-line px-5">
          <Logo to="/admin" />
        </div>
        <NavItems role={admin?.role} />
        <Status />
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`} aria-hidden={!mobileOpen}>
        <div
          onClick={onClose}
          className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface transition-transform duration-300 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          inert={!mobileOpen}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
            <Logo to="/admin" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="grid h-10 w-10 place-items-center border border-line text-muted hover:border-brand hover:text-brand"
            >
              <X size={20} />
            </button>
          </div>
          <NavItems role={admin?.role} />
          <Status />
        </aside>
      </div>
    </>
  );
}
