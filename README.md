# SDA Church Content Generator

AI-powered content generator for Seventh-day Adventist churches.

## Features
- Sermon outlines
- Daily devotionals
- Bible study guides
- Prayer points
- Church announcements
- SDA Hymnal browser (695 hymns, search, favorites)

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

Church Office roles: `admin`/`pastor` all writes; `clerk` members+Sabbath School+statistical return; `treasurer` tithes only; `elder` Sabbath School; `member` read-only. Logins are httpOnly signed cookies; passwords are scrypt-hashed. Public worship/hymnal/Bible features need no login.

Presenter remote: open a hymn → Present → tap **📱 Remote (CODE)** to copy the phone link (`/presenter-remote?room=CODE`), or enter the code manually at `/presenter-remote`. The phone controls verse/blank/scale/hymn/enter-exit; the presenter follows over SSE (same-device tabs also sync via BroadcastChannel).

## Tech Stack
- Next.js 15 (Standalone)
- React 19
- Node.js 22
- Docker

## License
MIT
