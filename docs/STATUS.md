# Status against the brief

## Verified in the build environment
* Backend tests (catalogue for all 50 states + DC, planner invariants, edge cases, auth and authorisation, concierge evaluation cases, PDF, uploads).
* Frontend type check, unit tests, production build.
* Browser walkthrough: map search and controls, state and city pages, planning, editing, undo, PDF, sign-up, journal, share, concierge changes, mobile width.

## Not verified
* Live providers (map tiles, terrain, satellite, photos, weather, Overpass, NPS, OSRM, Anthropic): the build environment blocked those hosts. Only their failure behaviour was tested. Check them on your machine first.
* Docker images, docker-compose, the CI workflow and the Windows steps were written but not run.
* Core Web Vitals and accessibility were not formally audited.

## Simplified or different from the brief
* Content depth: 62 base cities and 171 places. Every state has its own profile and places, but smaller states have only a few. City editorial guides (neighbourhoods, rooftops and so on) cover 14 major cities.
* Curated coordinates and fees are approximate. Opening hours are never asserted, and the planner does not check them.
* Hotels: real names from OpenStreetMap, chosen by the user. No ratings, availability or live rates; prices are category estimates. No booking links beyond the hotel's own website.
* Flights, trains and buses: estimates only; no schedules or fares. No transfer details.
* Concierge without an API key is a keyword parser; it handles the common requests in `tests/eval_cases.json`, not open conversation.
* No "Entertainment/Food/Sightseeing" tile art beyond Wikipedia lead images; no dedicated food photography.
* shadcn/ui is not used (small custom primitives instead). Redis is used for cache and rate limits only; there are no background jobs.
* The mini overview map was left out. "Add destination" adds a city, then re-plans the trip, which can reorder or change earlier manual edits.
* Itinerary editing covers remove, add, reorder within a day, restaurant and hotel swap, regenerate day or trip, length, transport and budget. Activities cannot be dragged between days.
* Map tile failures show a notice; the hero globe is stylised line art, not photographic terrain.

## Suggested next steps
1. Run it with internet access and check photos and tiles. 2. Deepen place data (NPS and OSM import job). 3. Add a flight/rail provider and a hotel rates provider. 4. Run Lighthouse and axe.
