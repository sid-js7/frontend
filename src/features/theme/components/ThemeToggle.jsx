import { Moon, Sun } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';

import { selectThemeMode, toggleTheme } from '../themeSlice';

export default function ThemeToggle({ className = '' }) {
  const mode = useSelector(selectThemeMode);
  const dispatch = useDispatch();
  const isDark = mode === 'dark';

  return (
    <button
      type="button"
      onClick={() => dispatch(toggleTheme())}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden border border-line text-fg transition-colors hover:border-brand hover:text-brand ${className}`}
    >
      <Sun
        size={19}
        className={`absolute transition-[translate,rotate,opacity] duration-500 ${isDark ? 'translate-y-0 rotate-0 opacity-100' : 'translate-y-8 rotate-90 opacity-0'}`}
      />
      <Moon
        size={19}
        className={`absolute transition-[translate,rotate,opacity] duration-500 ${isDark ? '-translate-y-8 -rotate-90 opacity-0' : 'translate-y-0 rotate-0 opacity-100'}`}
      />
    </button>
  );
}
