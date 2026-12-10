import { Menu, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { ThemeToggle } from '@/features/theme';
import { SITE } from '@/shared/config/site.config';

import Button from '../ui/Button';
import Logo from '../ui/Logo';

const NAV = [
  { label: 'Games', to: '/#games' },
  { label: 'Lobbies', to: '/#lobbies' },
  { label: 'How it works', to: '/#how-it-works' },
  { label: 'FAQ', to: '/#faq' },
  { label: 'Contact', to: '/contact', page: true }
];

const linkCls =
  'relative py-2 font-display text-[15px] font-bold tracking-wider uppercase transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand after:transition-transform hover:text-fg hover:after:scale-x-100';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();

  // Close the mobile menu on navigation (adjusted during render, no effect needed).
  const here = pathname + hash;
  const [lastHere, setLastHere] = useState(here);
  if (lastHere !== here) {
    setLastHere(here);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled || open ? 'border-line bg-bg/95 lg:bg-bg/85 lg:backdrop-blur-xl' : 'border-transparent bg-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8" aria-label="Main">
        <Logo />

        <ul className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => (
            <li key={item.label}>
              {item.page ? (
                <NavLink to={item.to} className={({ isActive }) => `${linkCls} ${isActive ? 'text-fg after:scale-x-100' : 'text-muted'}`}>
                  {item.label}
                </NavLink>
              ) : (
                <Link to={item.to} className={`${linkCls} text-muted`}>
                  {item.label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden sm:block">
            <Button href={SITE.telegramBotUrl} size="sm">
              <Send size={15} /> Play now
            </Button>
          </div>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center border border-line bg-surface text-fg lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-line bg-bg px-4 pt-2 pb-5 lg:hidden">
          <ul>
            {NAV.map((item, i) => (
              <li key={item.label}>
                <Link
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between border-b border-line py-3.5 font-display text-2xl font-bold tracking-wide text-fg uppercase hover:text-brand"
                >
                  {item.label}
                  <span className="text-sm text-brand">0{i + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Button href={SITE.telegramBotUrl} size="lg" className="mt-5 w-full">
            <Send size={18} /> Play on Telegram
          </Button>
        </div>
      )}
    </header>
  );
}
