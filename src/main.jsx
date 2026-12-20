import '@/styles/index.css';

import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { routes } from '@/app/router';
import { store } from '@/app/store';

const container = document.getElementById('root');
// Public pages arrive as finished HTML (scripts/prerender.mjs): attach to it instead of drawing it again.
// Anything else (admin, dev server, another page's file) is rendered from scratch.
const prerendered = container.dataset.page === window.location.pathname;
// The HTML was built with the dark theme's toggle; hydrate with that, then switch to the visitor's theme.
const serverState = prerendered ? { ...store.getState(), theme: { mode: 'dark' } } : undefined;

const app = (
  <StrictMode>
    <Provider store={store} serverState={serverState}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </Provider>
  </StrictMode>
);

if (prerendered) hydrateRoot(container, app);
else createRoot(container).render(app);
