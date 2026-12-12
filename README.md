# SDA Church Content Generator

AI-powered content generator for Seventh-day Adventist churches.

## Features
- Sermon outlines
- Study generator (devotional, Bible study, Sabbath School, prayer focuses)
- Weekly bulletin (incl. announcement & weekly-planner focuses)
- SDA Hymnal browser (695 hymns, search, favorites) with presenter mode + phone remote
- Bible browser with verse presenting and Bible Timeline (inside the Bible panel)
- Sabbath **Service Orders** (run-sheets) that drive the presenter queue
- Church Office (members, tithes, Sabbath School, quarterly returns, push announcements)

## Service Orders & Presenter Queue

**📋 Service Order** (header button; sign-in required, writes need admin/pastor/clerk/elder) builds the Sabbath run-sheet: add hymns by number (validated against the hymnal), scripture items by book/chapter/verse (text resolved via `/api/bible`), and text items (welcome, offering…). Reorder with ↑/↓, save, then either **Copy bulletin text / Download .txt** for the printed programme, or **📺 Present order** to load it into the presenter as a queue. Advancing (presenter arrow keys/click, on-screen Item buttons, or the phone remote's Next item) cues hymn items as hymns, scripture items as auto-fitted verse slides with the reference, and text items as title slides. The phone remote shows Now/Next previews in queue mode. Outside an order, **📺 Present verse** in the Bible Browser puts any displayed verse straight onto the presenter screen. The classic hymn-only presenter flow is unchanged when no queue is active.

Presenter extras (phone remote `/presenter-remote`): an **alert ticker** that scrolls along the bottom of the projector screen (auto-hides at expiry, works over blank), a **countdown clock** (1/5/10-min presets or custom; full-screen on the projector while a countdown slide is active or the screen is blanked, ticking locally with no server round-trips), and **quick slides** (Welcome slide + custom title/body slides). Service orders can include **countdown items** — advancing onto one starts the clock, and the presenter auto-advances when it reaches zero. The read-only **stage display** (`/presenter-stage?room=CODE`, linked from the remote) mirrors Now playing, current/next verse, queue progress, countdown and alerts for musicians/song leaders. Remote keyboard: `A` focuses the alert box; presenter keyboard shortcuts are unchanged (`B` blank, arrows/Space advance, Esc exit).

## Generator Types & Migration Note

Content types are now **sermon**, **study**, and **bulletin**. Study has focuses (Devotional, Bible Study, Bible, Prayer, Sabbath School); Bulletin has focuses (Weekly Bulletin, Announcement, Weekly Planner). Saved drafts, templates, history and share-links from before this consolidation migrate automatically on load: `devotional`/`bibleStudy`/`sabbathSchool`/`prayer`/`bible` → `study` (old id kept as focus), `announcement`/`weeklyPlanner` → `bulletin`. The `/api/generate` endpoint likewise accepts legacy type values (and an optional `focus`) and maps them server-side, so cached PWA clients keep working.

## Hymn Data

The hymnal browser reads `public/hymns.json` (695 entries). Data was assembled from the public `sda-hymnal` package (derived from obaraIII/SDAHymnal).

## Quick Start (Local)

```bash
# Clone the repository
git clone https://github.com/jawg-zz/sda-ai-content.git
cd sda-ai-content

# Create .env file
cp .env.example .env
# Edit .env with your API credentials

# Run with Docker Compose
docker compose up -d
```

## Deployment on Dokploy

### Option 1: Docker Compose (Recommended)
1. Push code to GitHub (already done)
2. In Dokploy, create a new project
3. Select "Docker Compose" as the deployment type
4. Connect your GitHub repository
5. Configure:
   - Docker Compose File: `docker-compose.yml`
   - Environment Variables:
     - `OPENAI_API_URL` = `https://aiproxy.spidmax.win/claude-kiro-oauth/v1`
     - `AI_API_KEY` = `spidmax`
6. Deploy

### Option 2: Docker
1. Build the image:
   ```bash
   docker build -t sda-content-generator .
   ```
2. Run the container:
   ```bash
   docker run -p 3000:3000 \
     -e OPENAI_API_URL=https://aiproxy.spidmax.win/claude-kiro-oauth/v1 \
     -e AI_API_KEY=spidmax \
     sda-content-generator
   ```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_URL` | Your AI API endpoint | Yes |
| `AI_API_KEY` | Your API key | Yes |
| `CHURCH_ADMIN_EMAIL` | Bootstrap Church Office admin email (first run only) | **Set in Dokploy before deploying** |
| `CHURCH_ADMIN_PASSWORD` | Bootstrap admin password, min. recommended 12+ chars (first run only) | **Set in Dokploy before deploying** |
| `CHURCH_ADMIN_NAME` | Bootstrap admin display name (optional) | No |
| `CHURCH_SESSION_SECRET` | HMAC secret for the office session cookie; long random string | **Set in Dokploy before deploying** |
| `DATA_DIR` | Office JSON store dir (compose sets `/app/data` on the `sda-data` volume) | No (compose default) |

> ⚠️ If `CHURCH_ADMIN_EMAIL`/`CHURCH_ADMIN_PASSWORD` are unset on first run, a **dev-only fallback admin** (`admin@sda.local` / `admin12345-change-me`) is seeded and loudly warned in logs + the Office UI. Change it (set the env vars, or delete the `sda-data` volume and redeploy) before real use. The seeded admin is created only when the store is first created / has no users; later env changes do not reset the password — have an existing admin create/reset users via Church Office → Create user (admin only).

Church Office roles: `admin`/`pastor` all writes; `clerk` members+Sabbath School+statistical return; `treasurer` tithes only; `elder` Sabbath School; `member` read-only. The sign-in screen has **demo-account buttons** (Pastor/Clerk/Treasurer/Elder/Member) that prefill the form for trying each role — demo-only credentials, remove before real use. Logins are httpOnly signed cookies; passwords are scrypt-hashed. Public worship/hymnal/Bible features need no login.

Presenter remote: open a hymn → Present → tap **📱 Remote (CODE)** to copy the phone link (`/presenter-remote?room=CODE`), or enter the code manually at `/presenter-remote`. The phone controls verse/blank/scale/hymn/enter-exit; the presenter follows over SSE (same-device tabs also sync via BroadcastChannel).

## PWA / Offline Behavior

The app is installable and works offline after the first online visit (production builds only — the service worker is not registered in `next dev`).

**Install:** open the deployed site in Chrome/Edge/Safari → browser menu → "Install app" / "Add to Home Screen". The manifest (`src/app/manifest.ts`, served at `/manifest.webmanifest`) uses the liturgical theme (forest `#163b2b`, cream `#f7f2e7`, gold `#b08a2e`) with generated icons in `public/icons/`.

**What works offline** (hand-rolled service worker served at `/sw.js` by `src/app/sw.js/route.ts`, no PWA dependencies):

| Route / asset | Strategy |
|---|---|
| `/`, `/presenter-remote` page navigations | Network-first, cached page fallback when offline |
| `/_next/static/*`, icons, favicon, manifest | Cache-first (hashed/immutable assets) |
| `/hymns.json`, `/api/bible?...` (Bible browser, timeline verses, verse-of-the-day) | Stale-while-revalidate |
| `/api/office/*`, `/api/generate`, `/api/presenter/*` (incl. SSE stream), all POST/PUT/DELETE | Network-only — never cached, no auth data in Cache Storage |
| Cross-origin (e.g. Google Fonts) | Untouched by the worker; system font fallbacks apply offline |

On install the worker also precaches every `/_next/...` asset referenced by the cached shell HTML for `/` and `/presenter-remote` (including lazy chunks named in inline flight data) — otherwise a fresh offline navigation to a page whose chunks were never fetched online would fail with `ChunkLoadError`. So after one online load, the hymnal (reading + presenter mode), Bible browser/timeline, and `/presenter-remote` page open from cache. Presenter *remote control* itself needs the network (SSE + control POSTs are deliberately not cached); on the same device, BroadcastChannel sync between tabs still works. Church Office and AI generation require a connection. **Writes made offline are not queued** — Sabbath School attendance (`PUT /api/office/ss`) replaces the whole class list server-side, so replaying a stale snapshot after reconnect could clobber concurrent edits and would depend on the session cookie still being valid; saves therefore stay online-only and surface the existing error message when offline. A small "📴 Offline" pill appears in the corner only while offline.

**Cache versioning / deploys:** cache names are `sda-shell-<version>`, `sda-static-<version>`, `sda-data-<version>`, where `<version>` is the Next.js `BUILD_ID` of the production build (override with `SW_VERSION` / `NEXT_PUBLIC_SW_VERSION` if pinning). Every build gets a new BUILD_ID, so a deploy installs a new worker (the registration also calls `registration.update()` on load, and `/sw.js` is served `no-cache`), which `skipWaiting()`s, claims clients, and deletes all old `sda-*` caches on activate. Page HTML is network-first while online, so a deploy never serves stale HTML referencing deleted hashed assets; offline, the last cached shell is served. Under the old version, already-open tabs keep working because their HTML was loaded online-first and hashed assets remain fetchable until the new worker activates.

## Push Notifications

Church announcements (Sabbath service reminders, events) can be pushed to installed PWA / subscribed browsers via Web Push (VAPID), using the `web-push` library server-side for signing + payload encryption.

**VAPID keys:** set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (plus optional `VAPID_SUBJECT`, e.g. `mailto:office@sda.local`) in Dokploy to manage keys externally. If they are not set, a keypair is generated on first use and stored in the DATA_DIR JSON store (`vapidKeys`), so restarts/redeploys keep the same keys and existing subscriptions stay valid. The public key is served unauthenticated at `GET /api/push/vapid-public-key` (it is public by design); the private key never leaves the server. If you rotate env keys later, previously subscribed browsers must re-subscribe.

**How members enable:** tap **🔔 Notifications** in the site header and allow the browser permission prompt. Subscriptions post to `POST /api/push/subscribe` (anonymous announcement subscriptions are allowed; if the user is signed in to Church Office, the subscription is associated with their email automatically). 🔔 On again unsubscribes. **iOS caveat:** on iPhone/iPad, web push only works in the **installed PWA** (Add to Home Screen, iOS 16.4+); in Safari tabs the button is hidden/unsupported.

**How admins send:** Church Office → sign in as **admin or pastor** → the 🔔 announcement bar (title, message, optional link path) → **Send announcement**. Server-side `POST /api/push/send` enforces the `push` RBAC permission (admin/pastor only; others get 403). It reports sent/failed counts and automatically removes subscriptions whose endpoint returns 404/410. The service worker shows the payload (title/body/icon/link) and focuses/opens the target URL on tap; `/api/push/*` is network-only in the SW cache strategy (push routes are never cached).

## Tech Stack
- Next.js 15 (Standalone)
- React 19
- Node.js 22
- Docker

## License
MIT
