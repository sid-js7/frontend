# GraxArena — Frontend

Public landing page + (upcoming) admin panel for the GraxArena esports tournament platform.
Players use the Telegram bot; this web app is for the landing/legal pages and for admins.

## Stack

React 19 (JavaScript) · Vite · Tailwind CSS v4 · GSAP (+ ScrollTrigger, `@gsap/react`) · Redux Toolkit · React Router v7 · lucide-react

## Getting started

```bash
cp .env.example .env   # adjust values
npm install
npm run dev            # http://localhost:5173
npm run build          # production build in dist/
npm run preview        # serve the build
npm run lint
```

## Structure (feature-based)

```
src/
  app/            store.js, router.jsx — app wiring
  features/
    theme/        dark/light mode (Redux slice + listener that persists it)
    landing/      landing page sections + their data
    legal/        Terms, Privacy, Fair Play, Refund — one data-driven page
    contact/      contact page + validated form
    auth/         admin sign-in, session, guards
    admin/        admin shell (layout, sidebar) + shared admin UI (Panel, Modal, Pagination, form kit)
    matches/      /admin/matches — list, create, detail, lifecycle actions, registrations
                  (money is sent to the API in paise: ₹1 = 100; rules mirror backend MATCH_CONFIG)
    leaderboard/  /admin/leaderboard — import teams (match live), enter ranks + kills (match processing)
  shared/
    components/   layout (Navbar, Footer), ui (Button, Logo, PageHeader…)
    config/       site.config.js — validated public config
    hooks/        useReveal (scroll reveal)
    lib/          gsap.js — plugin registration
    pages/        NotFound
  styles/         index.css — design tokens (light/dark), utilities
```

Import with the `@/` alias (`@/shared/...`).

## Admin authentication

Routes live under `/admin` (`/admin/login` is the sign-in page; there is no public link to it).

- **Access token**: kept only in Redux memory (`features/auth/authSlice.js`), never in local/session storage.
- **Refresh token**: httpOnly cookie set by the backend, scoped to `/api/v1/app/auth`. On page load
  `SessionGate` restores the session with one refresh call.
- **Rotation safety**: `services/session.js` makes refreshes single-flight inside a tab and serialises them
  across tabs with the Web Locks API, so the backend's refresh-token reuse detection never fires by accident.
- **401 handling**: `shared/api/baseApi.js` refreshes once and retries the request; if refresh fails the
  session is cleared and the user lands on the login page with a notice.
- **Keep-alive**: the token is renewed ~60 s before it expires; signing out in one tab signs out all tabs.
- **Temporary passwords**: accounts with `mustChangePassword` are forced to `/admin/change-password`.
- **Roles**: `RequireRole` gates super-admin sections (e.g. Staff); the backend enforces it too.
- Post-login redirects only accept internal `/admin…` paths (no open redirect).

Backend requirement: `FRONTEND_BASE_URL` must be this app's exact origin (CORS + trusted-origin check).

## Animations

- **Scroll reveal** is CSS + IntersectionObserver (`shared/hooks/useReveal.js`), not GSAP. Elements with `data-reveal`
  are hidden only when `html.motion` is set (by `public/theme-init.js`, skipped for reduced-motion users), and a scroll
  sweep plus a timeout guarantee nothing stays invisible (e.g. after jumping to `#faq`). Put `data-reveal` on wrappers,
  not on elements with their own hover transitions. Stagger with `style={{ '--d': '0.1s' }}`.
- **No horizontal overflow, no masking.** There is deliberately no `overflow-x: hidden/clip` on `html`/`body` (iOS Safari
  ignores it and it hides real bugs). Never start a reveal/animation shifted to the right (`translateX(+…)`, GSAP `x: +…`)
  and never let decoration (`-inset-*`, `-right-*`) extend past its box unless a parent has `overflow-hidden`. Side
  reveals (`data-reveal="left" | "right"`) use a clip-path wipe for this reason.
- **GSAP** is used for the short hero intro (with a safety `progress(1)`) and decorative scroll effects only.
- Don't put Tailwind `transition-all` on an element GSAP animates; transition only the properties you need.

## Security notes

- Production HTML gets a strict Content-Security-Policy (see `vite.config.js`); no inline scripts are used
  (theme bootstrapping lives in `public/theme-init.js`).
- `public/_headers` carries the security headers for Netlify/Cloudflare Pages — mirror them on any other host.
- Env-provided links are validated (`https` + allow-listed hosts) before they are rendered.
- No `dangerouslySetInnerHTML`; all content renders as text. External links use `rel="noopener noreferrer"`.
- Only `VITE_*` public values belong in `.env` — they ship to the browser.

## Before launch

- Have the legal pages (`src/features/legal/data/legal.data.js`) reviewed by a lawyer and add your registered entity details.
- Set the real Telegram bot URL and support email in `.env`.
