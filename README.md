# ROAM: Explore Beyond the Map

A full-stack web app for exploring the United States on a satellite map and 3D globe, and planning a trip with a day-by-day itinerary that checks its own routes and budget.

**Live demo:** https://roam-web-travel.vercel.app/

## Features

- Interactive satellite map and 3D globe with state and city labels, covering 50 states (plus DC) and 62 cities
- Destination guides with photos, attractions, best season, weather, and curated places to eat, go out and stay
- Itinerary planner: days, budget, interests, pace and transport in; route, daily schedule and cost breakdown out
- Concierge chat to adjust a plan in plain language ("make it 7 days, drop Boston")
- Accounts, saved and shareable trips, PDF export, travel journal

## Tech stack

| Area       | Technology                                                              |
| ---------- | ----------------------------------------------------------------------- |
| Frontend   | Next.js 16, React 19, TypeScript, Tailwind CSS, TanStack Query, Zustand |
| Map and 3D | MapLibre GL, React Three Fiber                                          |
| Backend    | FastAPI, SQLAlchemy 2, Alembic, Pydantic                                |
| Data       | PostgreSQL with PostGIS, optional Redis                                 |
| Auth       | bcrypt, JWT in an httpOnly cookie, CSRF header, rate limiting           |
| Testing    | pytest, Vitest, Playwright, GitHub Actions                              |
| Hosting    | Vercel (two projects), Neon                                             |

## How it works

The planner is deterministic Python: it picks base cities, orders the route, schedules each day and prices the trip from fixed rules, so output is repeatable and contains no invented places or prices. The optional LLM concierge only converts a message into a validated command for the planner.

```
Browser -> Next.js (rewrites /api/*) -> FastAPI -> PostgreSQL + PostGIS
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details.

## Run locally

With Docker:

```
docker compose up --build
```

Open http://localhost:3000. Copy `.env.example` to `.env` to set optional keys. Hosting steps are in [DEPLOY.md](DEPLOY.md).

## Tests

```
cd backend  && python -m pytest -q
cd frontend && npm run typecheck && npm test
```

## Limits

Prices are planning estimates, not live. The curated venue lists were not individually verified. Photos, map tiles and weather come from free public services and can be unavailable.

## Credits

Map data © OpenStreetMap contributors via OpenFreeMap; satellite imagery USGS The National Map; globe texture NASA Blue Marble; photos from Wikipedia and Wikimedia Commons under their own licences; weather by Open-Meteo.

## Licence

MIT. See [LICENSE](LICENSE).
