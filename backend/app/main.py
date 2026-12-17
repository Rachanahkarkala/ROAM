import logging, time
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from .cache import store
from .config import settings
from .routers import auth, catalog, me, trips
from .security import client_ip

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("roam")
settings().check()

app = FastAPI(title="ROAM API", version="1.0", docs_url="/api/v1/docs", openapi_url="/api/v1/openapi.json")

@app.middleware("http")
async def guard(request: Request, call_next):
    if store.hit(f"rl:{client_ip(request)}", 60) > settings().rate_limit_per_minute:
        return JSONResponse({"detail": "Rate limit exceeded"}, 429, headers={"Retry-After": "60"})
    # CSRF defence for cookie auth: browsers cannot add this header cross-site without a CORS preflight, which we never grant.
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("x-roam-client") != "web":
        return JSONResponse({"detail": "Missing X-Roam-Client header"}, 403)
    if int(request.headers.get("content-length") or 0) > 3_000_000:
        return JSONResponse({"detail": "Request too large"}, 413)
    t = time.perf_counter()
    response = await call_next(request)
    log.info("%s %s %s %.0fms", request.method, request.url.path, response.status_code, (time.perf_counter() - t) * 1000)
    return response

for r in (catalog.router, auth.router, trips.router, me.router):
    app.include_router(r, prefix="/api/v1")

@app.get("/api/v1/health")
def health():
    return {"status": "ok"}
