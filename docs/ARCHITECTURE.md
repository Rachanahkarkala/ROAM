# Architecture

    Browser ── Next.js (App Router, React, TanStack Query, Zustand, MapLibre, R3F)
                 │  /api/* rewrite (same origin, httpOnly cookie)
                 ▼
               FastAPI ── routers ── services: planner · concierge · llm · external · pdf
                 │                        │
                 ▼                        ▼
           PostgreSQL + PostGIS      Wikimedia · Open-Meteo · Overpass · NPS · OSRM · Anthropic
           Redis (optional cache and rate limit)

## Folders
    backend/app/{data,services,routers}   backend/alembic   backend/tests
    frontend/src/{app,components,lib}     frontend/scripts  e2e/  docs/

## Decisions
* **The engine decides, the model only listens.** The LLM turns text into a validated `Command`. Routing, scheduling and pricing are deterministic, so output cannot contain invented places or prices. Prompts are versioned (`PROMPT_VERSION`), retried once, token usage is logged, and failures fall back to rules.
* **Skeleton and document.** An itinerary is a small editable skeleton (city, activity ids, meals, hotel per day). Every edit rebuilds the document, so routes and costs are always recalculated. The server rebuilds before saving, so clients cannot forge prices.
* **Normalised mirror.** `trips.document` holds the rendered snapshot; `trip_days`, `trip_activities`, `trip_routes` and `budget_breakdowns` mirror it for querying.
* **Routing.** Haversine distance times a 1.25 road factor, nearest-neighbour plus 2-opt ordering; OSRM when configured. Ground legs over 900 km become flights with a warning.
* **Degrade honestly.** A failed provider yields an explicit "unavailable", a designed placeholder for photos, and local state boundaries when tiles fail.
* **Security.** bcrypt, JWT in an httpOnly SameSite cookie, custom-header CSRF check, owner checks on every trip and journal route, upload type sniffing, rate limits, security headers.
