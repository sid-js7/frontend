import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';

import { setTheme, THEME_STORAGE_KEY, toggleTheme } from './themeSlice';

export function applyTheme(mode) {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', mode === 'dark' ? '#07070a' : '#f5f5f7');
}

/** Side effects for theme changes: update <html> and persist the choice. */
export const themeListener = createListenerMiddleware();

themeListener.startListening({
  matcher: isAnyOf(toggleTheme, setTheme),
  effect: (_action, api) => {
    const { mode } = api.getState().theme;
    applyTheme(mode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      /* storage blocked — theme still applies for this visit */
    }
  }
});
