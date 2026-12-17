# ROAM — Explore Beyond the Map

Explore the United States on an interactive 3D-capable map, read destination guides, and build a route-checked, priced, editable itinerary.

## Quick start with Docker
    docker compose up --build
Open http://localhost:3000. The API migrates and seeds the database on first start.

## Setup on Windows (without Docker)
1. Install **Python 3.12 or newer**, **Node.js 22 LTS** and **PostgreSQL 16** from the EDB installer. In its Stack Builder, add **PostGIS 3** (Spatial Extensions).
2. Create the database (PowerShell, adjust the version folder if needed):

        $psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe"
        & $psql -U postgres -c "CREATE USER roam PASSWORD 'roam';"
        & $psql -U postgres -c "CREATE DATABASE roam OWNER roam;"
        & $psql -U postgres -d roam -c "CREATE EXTENSION postgis;"

3. Backend:

        cd backend
        py -m venv .venv
        .venv\Scripts\Activate.ps1
        pip install -r requirements.txt
        copy ..\.env.example .env      # keep the backend section, set JWT_SECRET
        alembic upgrade head
        python -m app.seed
        uvicorn app.main:app --reload --port 8000

4. Frontend, in a second terminal:

        cd frontend
        npm ci
        npm run dev

If PowerShell blocks the activate script: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
On macOS or Linux the steps are the same with `source .venv/bin/activate`.

## Keys and external services
Everything runs with **no API keys**. Optional ones add more:

| Service | Used for | Key | Notes |
|---|---|---|---|
| Wikipedia / Wikimedia Commons | Photography with author and licence | none | Set CONTACT_EMAIL |
| OpenFreeMap | Streets, water, 3D buildings | none | Use your own or a paid host for production traffic |
| AWS Terrain Tiles | 3D terrain | none | |
| USGS The National Map | Satellite imagery (U.S.) | none | |
| Open-Meteo | 7-day weather | none | Free tier is for non-commercial use |
| OpenStreetMap Overpass | Hotels, restaurants, bars | none | Public server is rate limited |
| National Park Service | Park info on state pages | NPS_API_KEY | |
| Anthropic | Natural-language understanding in the concierge | ANTHROPIC_API_KEY, LLM_PROVIDER=anthropic | Billed per use |
| OSRM | Real road distances | OSRM_URL | Self-host |

## Database
* Schema: `backend/app/models.py`; migration in `backend/alembic/versions`.
* Apply: `alembic upgrade head`. New migration after a model change: `alembic revision --autogenerate -m "why"` and review it.
* Seed (idempotent): `python -m app.seed`. To re-seed after editing `app/data`, recreate the database first.

## API
Interactive docs at http://localhost:8000/api/v1/docs; a static copy is in `docs/openapi.json`. Non-GET requests need the header `X-Roam-Client: web` (CSRF protection).

## Tests
    cd backend  && python -m pytest -q       # needs a PostGIS database named roam_test (TEST_DATABASE_URL to override)
    cd frontend && npm run typecheck && npm test
    python e2e/test_e2e.py                   # with both servers running; pip install playwright; playwright install chromium

The test database is **dropped and rebuilt** by the backend tests. Never point TEST_DATABASE_URL at real data.

## Deployment
* Any container host: build the two Dockerfiles; pass `BACKEND_URL` as a **build argument** to the web image.
* Set `ENVIRONMENT=production`, a random `JWT_SECRET`, `COOKIE_SECURE=true`, a strong database password, `REDIS_URL`, and HTTPS in front.
* Set `TRUSTED_PROXY=true` only when the API is reachable solely through your proxy.
* Split hosting works too (for example Vercel for `frontend/`, a container host for `backend/`, managed Postgres with PostGIS).

See `docs/ARCHITECTURE.md` for design decisions and `docs/STATUS.md` for what is and is not done.



