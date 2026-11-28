import { configureStore } from '@reduxjs/toolkit';

import { authReducer } from '@/features/auth';
import { themeListener, themeReducer } from '@/features/theme';
import { baseApi } from '@/shared/api/baseApi';

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    auth: authReducer,
    [baseApi.reducerPath]: baseApi.reducer
  },
  middleware: (getDefault) => getDefault().prepend(themeListener.middleware).concat(baseApi.middleware),
  devTools: import.meta.env.DEV
});
