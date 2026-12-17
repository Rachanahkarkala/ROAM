# Deploy ROAM to Vercel (free Hobby plan) with a Neon database

Two Vercel projects from one folder: `roam-api` (backend) and `roam-web` (frontend).
The Hobby plan is for personal, non-commercial use only.

Run everything in PowerShell from the folder that holds `docker-compose.yml`.
If PowerShell says scripts are disabled, type `vercel.cmd` / `npm.cmd` instead of `vercel` / `npm`.

## 1. Tools (once)
    node -v                      # if this fails, install Node.js LTS from nodejs.org and reopen PowerShell
    npm i -g vercel
    vercel login

## 2. Create the API project
    cd backend
    vercel link                  # Set up: Y. Link to existing project: N. Name: roam-api. Directory: ./

## 3. Add the database
In vercel.com open `roam-api` > Storage > Create Database > Neon (Free plan), region US East (Washington, D.C.),
and connect it to the project. This adds `DATABASE_URL` for you.

Open the database there and copy the value of `DATABASE_URL_UNPOOLED` (use "Show secret").
It contains the database password: never paste it into a chat or commit it.

## 4. Create the tables and load the places (from your computer, using Docker)
    cd ..
    docker compose build api
    docker compose run --rm --no-deps -e DATABASE_URL='PASTE_UNPOOLED_URL_HERE' api sh -c "alembic upgrade head && python -m app.seed"

It should end with `Seeded.`

## 5. API settings, then deploy
Make a secret:  -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})

In `roam-api` > Settings > Environment Variables add (Production):

| Name | Value |
|---|---|
| JWT_SECRET | the secret you just made |
| ENVIRONMENT | production |
| COOKIE_SECURE | true |
| TRUSTED_PROXY | true |
| RATE_LIMIT_PER_MINUTE | 600 |

    cd backend
    vercel --prod

In the dashboard, note the project's **production domain** (Settings > Domains), for example
`roam-api-abc.vercel.app`. Check that `https://YOUR-API-DOMAIN/api/v1/health` shows `{"status":"ok"}`.

## 6. Deploy the website
    cd ..\frontend
    vercel link                  # New project, name: roam-web, directory: ./

In `roam-web` > Settings > Environment Variables add (Production):

| Name | Value |
|---|---|
| BACKEND_URL | https://YOUR-API-DOMAIN   (no slash at the end) |

    vercel --prod

Open the production domain of `roam-web`. That is your public site.

## Later changes
Run `vercel --prod` again inside the folder you changed. After changing `BACKEND_URL`, redeploy `roam-web`
(it is read when the site is built).

## Know before you share the link
- Anyone with the link can create an account.
- Rate limits are counted per server instance, so they are loose. Add Redis (REDIS_URL) to make them strict.
- Free database: 1 GB per project, and it sleeps when idle, so the first request can be slow.
