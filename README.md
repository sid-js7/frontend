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
npm run build          # production build in dist/ (VITE_API_URL must be https)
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
    admin/        admin shell (layout, sidebar) + shared admin UI (Panel, Modal, Pagination, Flash, form kit)
    dashboard/    /admin home — health alerts, balances and books (GET /app/dashboard/summary), money flow
                  charts, deposits and tournaments for 7D/30D/90D/12M (flows, payments, tournaments; India
                  time, paise). Charts are hand-built SVG (TimeChart) with hover, arrow-key reading and a
                  table view; series colours are --series-1/2/3 in index.css. Refresh sends
                  refresh=true so the backend recomputes instead of serving its cache. The books show owner
                  capital, drawings and owner's equity plus free cash; Health shows the withdrawal queue and
                  whether the payout hold matches open withdrawals.
    finance/      /admin/finance (super admin only) — the business's own money (GET/POST /app/finance/*):
                  record capital injections, expenses (paid from the business account or by the owner) and
                  owner withdrawals after they happen in the bank; see what the owner can take out (free cash
                  beyond what players are owed, less the reserve), expenses by category, and void a wrong
                  entry with a reason (its ledger transaction is reversed; entries are never edited). Each
                  form sends a fixed idempotencyKey, so a double submit records once.
    matches/      /admin/matches — list, create, edit, delete, start, cancel (refunds every team), registrations
                  (money is sent to the API in paise: ₹1 = 100; rules mirror backend MATCH_CONFIG / MatchService)
    leaderboard/  /admin/leaderboard — the board is built by the backend when a match moves to processing;
                  enter ranks + kills, pay winners and complete the match
    payments/     /admin/payments — every Razorpay deposit (GET /app/payment, filters + search by deposit,
                  link or payment id); sync one with Razorpay to credit a missed webhook (the server
                  re-checks Razorpay and never credits twice).
    broadcasts/   /admin/broadcasts (super admin only) — one Telegram message to every player (GET/POST
                  /app/broadcast): title, text, optional image link or video ID (from the bot) and link buttons, with a preview; follow the
                  progress, stop it, and see who received it, who blocked the bot and who failed
                  (GET /app/broadcast/:id/players). Each form sends a fixed idempotencyKey, so a double submit sends once.
                  Send again on a broadcast, and Start from in the form, fill it from an earlier message.
                  The Message button on a player (POST /app/user/:id/message) uses the same form. Pictures from
                  other sites can't be shown in the production preview (Content-Security-Policy), only opened.
    staff/        /admin/staff (super admin only) — add admins, disable/enable admin accounts
                  (no role changes or admin-initiated resets: staff use "Forgot password")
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
- **Keep-alive**: the token is renewed ~60 s before it expires.
- **Cross-tab**: signing out (or a password reset) signs out every tab; signing in on one tab signs in the
  others on the login page. The BroadcastChannel only carries "signed-in / signed-out" — never a token.
- **Temporary passwords**: emailed by the backend when a super admin adds an admin (valid 48 h; the API
  never returns them). If it expires or is lost, the admin uses "Forgot password". Accounts with `mustChangePassword` are forced to `/admin/change-password`.
- **Forgot password**: `/admin/forgot-password` requests an emailed link (same answer for any email);
  `/admin/reset-password?token=…` sets the new password. The token is moved into memory and removed from the
  URL on load; a successful reset ends every session and returns to sign-in.
- **Errors**: login shows the backend's own message (wrong credentials, lockout minutes, disabled account,
  expired temporary password).
- **Roles**: `RequireRole` gates super-admin sections (e.g. Staff); the backend enforces it too.
- Post-login redirects only accept internal `/admin…` paths, never an auth page (no open redirect).

Backend requirements: `FRONTEND_BASE_URL` must be this app's exact origin (CORS + trusted-origin check). The
reset and sign-in links in emails default to `<origin>/admin/reset-password` and `<origin>/admin/login`
(`FRONTEND_ADMIN_RESET_PASSWORD_URL` / `FRONTEND_ADMIN_LOGIN_URL` override them) — keep them pointing at these routes.

## Match lifecycle (admin)

`open → live → processing → completed`, or `open / live → cancelled`. The backend enforces every rule; the UI mirrors them.

- **Create / edit** (open only): the server derives slots and prize pool. Once a team registers, game, format, map,
  perspective, fee, bonus % and prizes are locked; title, schedule and "teams needed to start" stay editable. Edits
  send only the changed fields.
- **Delete**: only open or cancelled matches nobody ever registered for.
- **Start**: needs "teams needed to start" (`requiredSlot`) teams. Free matches are funded by the platform at start.
  If Telegram can't be queued, the match still goes live and the page says to use Resend.
- **Cancel one team** (open match, optional reason): refunds that team and frees its slot; the match stays open
  (`POST /app/match/registrations/:id/cancel`). The same call refunds a team an old cancel left active.
- **Cancel match** (open or live, optional reason): cancels every team in the same step — paid entries are refunded,
  free ones just cancelled; a live free match's funding returns. Players get the reason on Telegram.
- **Processing** (from live): the backend puts every active team on the leaderboard in the same step — there is no
  manual import.
- **Results & payouts** (leaderboard, processing): save ranks and kills, then pay each winner
  (`PUT /app/match-settlement/:leaderboardId/settlement`; the winner gets a Telegram message). A paid team is locked.
  Only ranked teams can be paid, and the match can only be completed once every team with winnings is paid.

## Search engines (SEO)

`npm run build` writes the public pages as finished HTML (`scripts/prerender.mjs` renders
`src/app/entry-prerender.jsx`), so Google and link previews see the text without running JavaScript. In the browser
`main.jsx` hydrates that HTML. `/admin`, `/verification` and unknown URLs get `app.html`, an empty `noindex` page.

- **Titles and descriptions**: `src/shared/config/seo.config.js`. A new public page needs an entry there, a route, and
  `usePageMeta(PAGES.x)` in the page; the sitemap follows by itself. If its URL can be typed with a trailing slash, add
  it to `@trailing` in the Caddyfile.
- **Logo icon in Google results**: `public/favicon.ico` and `public/favicon-192.png`. Google does not read SVG icons,
  so redo both when `favicon.svg` changes, and keep their names.
- **Link preview picture**: `public/brand/graxarena-share.jpg`.
- **Public pages must render the same in Node and in the browser**: no `window`, dates or random values while rendering
  (effects are fine). An element hidden by a GSAP intro on first load gets `data-intro`, and its effect calls
  `startIntro()`.
- **Deploying a changed Caddyfile**: build first, then restart Caddy. It reads the file only when it starts.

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
