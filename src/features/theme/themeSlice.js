import { createSlice } from '@reduxjs/toolkit';

export const THEME_STORAGE_KEY = 'graxarena-theme';
const THEMES = ['dark', 'light'];

function readInitialTheme() {
  // theme-init.js has already put the right class on <html> before paint.
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }
  return 'dark';
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: { mode: readInitialTheme() },
  reducers: {
    toggleTheme(state) {
      state.mode = state.mode === 'dark' ? 'light' : 'dark';
    },
    setTheme(state, action) {
      if (THEMES.includes(action.payload)) state.mode = action.payload;
    }
  }
});

export const { toggleTheme, setTheme } = themeSlice.actions;
export const selectThemeMode = (state) => state.theme.mode;
export default themeSlice.reducer;
