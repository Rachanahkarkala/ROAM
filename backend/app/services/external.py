"""Live providers. Every function returns real upstream data or an explicit 'unavailable' result — never invented values."""
import html, logging, re, time
from urllib.parse import unquote
import httpx
from ..cache import store
from ..config import settings

log = logging.getLogger("roam.external")

class Unavailable(RuntimeError):
    pass

def _get(url: str, *, method="GET", timeout=12, **kw) -> dict:
    if not settings().external_enabled:
        raise Unavailable("External data providers are disabled (EXTERNAL_ENABLED=false).")
    headers = {"User-Agent": "ROAM/1.0" if settings().contact_email.endswith("@example.com") else f"ROAM/1.0 ({settings().contact_email})", "Accept": "*/*"}
    try:
        r = httpx.request(method, url, headers=headers, timeout=timeout, follow_redirects=True, **kw)
        r.raise_for_status()
        return r.json()
    except (httpx.HTTPError, ValueError) as e:
        log.warning("provider failed: %s %s", url.split("?")[0], type(e).__name__)
        if isinstance(e, httpx.HTTPStatusError):
            why = f"HTTP {e.response.status_code}"
        elif isinstance(e, httpx.TimeoutException):
            why = "timed out"
        else:
            why = "connection failed" if isinstance(e, httpx.HTTPError) else "unreadable reply"
        raise Unavailable(f"The data provider did not respond ({why}). Try again later.") from e

def _overpass(query: str) -> dict:
    """Public Overpass servers are often busy, so try each configured one within a time budget.
    The budget stays under the web proxy's 30 second limit."""
    s = settings()
    urls = list(dict.fromkeys(u.strip() for u in [s.overpass_url, *s.overpass_fallback_urls.split(",")] if u.strip()))
    deadline, last = time.monotonic() + 24, Unavailable("No map search server is configured.")
    for i, url in enumerate(urls):
        left = deadline - time.monotonic()
        if left < 3:
            break
        try:
            return _get(url, method="POST", data={"data": query}, timeout=min(left, max(8, left / (len(urls) - i))))
        except Unavailable as e:
            last = e
    raise last

def cached(key: str, ttl: int, fn):
    hit = store.get(key)
    if hit is None:
        hit = fn()
        store.set(key, hit, ttl)
    return hit

def wiki_image(title: str) -> dict:
    """Lead image of a Wikipedia article plus its Wikimedia Commons author and licence."""
    api = "https://en.wikipedia.org/w/api.php"
    base = {"action": "query", "format": "json", "formatversion": 2}
    page = _get(api, params={**base, "titles": title, "redirects": 1, "prop": "pageimages", "piprop": "thumbnail|name",
                             "pithumbsize": 1600, "pilicense": "free"})
    info = (page.get("query", {}).get("pages") or [{}])[0]
    url = info.get("thumbnail", {}).get("source")
    if not url:
        return {"url": None}
    out = {"url": url, "author": None, "license": None, "source_page": f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"}
    name = info.get("pageimage")
    if name:
        meta = _get(api, params={**base, "titles": f"File:{unquote(name)}", "prop": "imageinfo", "iiprop": "extmetadata|url"})
        ii = ((meta.get("query", {}).get("pages") or [{}])[0].get("imageinfo") or [{}])[0]
        ex = ii.get("extmetadata", {})
        clean = lambda k: html.unescape(re.sub("<[^>]+>", "", ex.get(k, {}).get("value", ""))).strip()[:200] or None
        out.update(author=clean("Artist"), license=(clean("LicenseShortName") or "")[:80] or None,
                   source_page=ii.get("descriptionurl") or out["source_page"])
    return out

def weather(lat: float, lon: float) -> dict:
    def fetch():
        d = _get("https://api.open-meteo.com/v1/forecast", params={
            "latitude": lat, "longitude": lon, "timezone": "auto", "forecast_days": 7, "temperature_unit": "fahrenheit",
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"})["daily"]
        return {"source": "Open-Meteo", "days": [
            {"date": t, "code": c, "high_f": hi, "low_f": lo, "rain_pct": p} for t, c, hi, lo, p in zip(
                d["time"], d["weather_code"], d["temperature_2m_max"], d["temperature_2m_min"], d["precipitation_probability_max"])]}
    return cached(f"wx:{lat:.2f}:{lon:.2f}", 1800, fetch)

def osm_places(lat: float, lon: float, kind: str) -> list[dict]:
    filters = {"hotels": '["tourism"~"^(hotel|hostel|motel|guest_house)$"]',
               "restaurants": '["amenity"~"^(restaurant|cafe)$"]',
               "nightlife": '["amenity"~"^(bar|pub|nightclub)$"]'}[kind]
    def fetch():
        q = f'[out:json][timeout:10];nwr{filters}["name"](around:3000,{lat},{lon});out center 40;'
        data = _overpass(q)
        if not data.get("elements") and data.get("remark"):  # server gave up mid-query: not a real "nothing here"
            raise Unavailable("The map search server was too busy. Try again later.")
        out = []
        for e in data.get("elements", []):
            t = e.get("tags", {})
            pos = e if "lat" in e else e.get("center", {})
            if "lat" not in pos:
                continue
            site = t.get("website") or t.get("contact:website")
            out.append({"osm_id": f"{e['type']}/{e['id']}", "name": t["name"], "kind": t.get("tourism") or t.get("amenity"),
                        "lat": pos["lat"], "lon": pos["lon"], "cuisine": t.get("cuisine"), "opening_hours": t.get("opening_hours"),
                        "stars": t.get("stars"), "website": site if site and site.startswith(("http://", "https://")) else None,
                        "amenities": [k for k in ("internet_access", "wheelchair", "parking") if t.get(k) not in (None, "no")]})
        return out
    return cached(f"osm:{kind}:{lat:.3f}:{lon:.3f}", 86400, fetch)

def nps_parks(state: str) -> dict:
    key = settings().nps_api_key
    if not key:
        raise Unavailable("Set NPS_API_KEY to show live National Park Service information.")
    def fetch():
        d = _get("https://developer.nps.gov/api/v1/parks", params={"stateCode": state, "limit": 20, "api_key": key})
        return {"source": "National Park Service", "parks": [
            {"name": p["fullName"], "description": p["description"][:400], "url": p["url"]} for p in d.get("data", [])]}
    return cached(f"nps:{state}", 86400, fetch)

def road_route(coords: list[list[float]]) -> dict | None:
    """Real road geometry from an operator-provided OSRM server; None keeps the straight-line estimate."""
    if not settings().osrm_url:
        return None
    path = ";".join(f"{x:.5f},{y:.5f}" for x, y in coords)
    try:
        r = cached(f"osrm:{path}", 86400, lambda: _get(f"{settings().osrm_url}/route/v1/driving/{path}",
                                                       params={"overview": "simplified", "geometries": "geojson"}))
        route = r["routes"][0]
        return {"geometry": route["geometry"], "km": route["distance"] / 1000, "hours": route["duration"] / 3600}
    except (Unavailable, KeyError, IndexError):
        return None
