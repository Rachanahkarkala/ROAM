from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from .. import models as m
from ..db import get_db
from ..services import external
from ..services.catalog import load_catalog
from ..services.planner import AIRPORTS, INTERESTS, REGIONS

router = APIRouter(tags=["catalogue"])

def _city(slug):
    c = load_catalog()["cities"].get(slug)
    if not c:
        raise HTTPException(404, "City not found")
    return c

@router.get("/meta")
def meta():
    return {"regions": REGIONS, "interests": list(INTERESTS), "airports": AIRPORTS}

@router.get("/states")
def states():
    return list(load_catalog()["states"].values())

@router.get("/states/{abbr}")
def state(abbr: str):
    cat = load_catalog()
    s = cat["states"].get(abbr.upper())
    if not s:
        raise HTTPException(404, "State not found")
    cities = [c for c in cat["cities"].values() if c["state"] == s["abbr"]]
    slugs = {c["slug"] for c in cities}
    related = [x for x in cat["states"].values() if x["region"] == s["region"] and x["abbr"] != s["abbr"]][:4]
    return {**s, "cities": cities, "attractions": [a for a in cat["attractions"].values() if a["state"] == s["abbr"]],
            "restaurants": [r for r in cat["restaurants"] if r["city"] in slugs],
            "related": [{"abbr": x["abbr"], "name": x["name"], "tagline": x["tagline"]} for x in related]}

@router.get("/cities")
def cities():
    return list(load_catalog()["cities"].values())

@router.get("/cities/{slug}")
def city(slug: str, db: Session = Depends(get_db)):
    c, cat = _city(slug), load_catalog()
    here = func.ST_GeogFromText(f"SRID=4326;POINT({c['lon']} {c['lat']})")
    # PostGIS radius query: everything within 200 km, nearest first
    ids = db.scalars(select(m.Attraction.id).where(func.ST_DWithin(m.Attraction.geog, here, 200_000))
                     .order_by(func.ST_Distance(m.Attraction.geog, here))).all()
    nearby = db.execute(select(m.City.slug, (func.ST_Distance(m.City.geog, here) / 1000).label("km"))
                        .where(m.City.slug != slug).order_by("km").limit(4)).all()
    return {**c, "state_info": cat["states"][c["state"]], "attractions": [cat["attractions"][i] for i in ids],
            "restaurants": [r for r in cat["restaurants"] if r["city"] == slug],
            "nearby": [{**cat["cities"][s], "km": round(k)} for s, k in nearby]}

@router.get("/attractions")
def attractions():
    return list(load_catalog()["attractions"].values())

@router.get("/collections")
def collections():
    cat = load_catalog()
    by_name = {a["name"]: a for a in cat["attractions"].values()}
    return [{**c, "items": [by_name[n] for n in c["items"] if n in by_name]} for c in cat["collections"]]

@router.get("/search")
def search(q: str = Query(min_length=2, max_length=60)):
    cat, needle = load_catalog(), q.lower().strip()
    hits = []
    for s in cat["states"].values():
        hits.append(("state", s["abbr"], s["name"], s["region"], None, None))
    for c in cat["cities"].values():
        hits.append(("city", c["slug"], c["name"], cat["states"][c["state"]]["name"], c["lat"], c["lon"]))
    for a in cat["attractions"].values():
        hits.append(("attraction", a["id"], a["name"], f"{a['categories'][0]} · {a['state']}", a["lat"], a["lon"]))
    found = [h for h in hits if needle in h[2].lower()]
    found.sort(key=lambda h: (not h[2].lower().startswith(needle), {"state": 0, "city": 1, "attraction": 2}[h[0]], h[2]))
    return [dict(zip(("kind", "ref", "name", "detail", "lat", "lon"), h)) for h in found[:10]]

@router.get("/compare")
def compare(a: str, b: str):
    from ..services.planner import FOOD, NIGHT_RATE
    cat = load_catalog()
    def row(slug):
        c = _city(slug)
        st = cat["states"][c["state"]]
        acts = [x for x in cat["attractions"].values() if x["city"] == slug]
        return {"slug": slug, "name": c["name"], "hotel_night_usd": round(NIGHT_RATE["midrange"] * c["cost_index"]),
                "food_day_usd": round(FOOD[1] * (0.6 + 0.4 * c["cost_index"])), "transit": c["guide"].get("transit", "Plan on a car or rideshare."),
                "attractions": len(acts), "highlights": [x["name"] for x in acts[:4]], "nightlife": c["guide"].get("nightlife", []),
                "climate": st["climate"], "best_season": st["best_season"], "character": c["blurb"]}
    return [row(a), row(b)]

@router.get("/images")
def image(title: str = Query(max_length=160), db: Session = Depends(get_db)):
    """Only catalogue titles can be requested, so this cannot be used as an open proxy."""
    cat = load_catalog()
    known = {c["wiki"] for c in cat["cities"].values()} | {a["wiki"] for a in cat["attractions"].values()} | {s["name"] for s in cat["states"].values()} | {"Georgia (U.S. state)", "Washington (state)"}
    if title not in known:
        raise HTTPException(404, "Unknown image subject")
    row = db.get(m.DestinationImage, title)
    if not row:
        try:
            data = external.wiki_image(title)
        except external.Unavailable:
            return {"url": None}
        row = m.DestinationImage(wiki=title, url=data.get("url"), author=data.get("author"), license=data.get("license"), source_page=data.get("source_page"))
        db.merge(row)
        db.commit()
    return {"url": row.url, "author": row.author, "license": row.license, "source_page": row.source_page}

def _live(fn):
    try:
        return {"available": True, **fn()}
    except external.Unavailable as e:
        return {"available": False, "message": str(e)}

@router.get("/cities/{slug}/weather")
def weather(slug: str):
    c = _city(slug)
    return _live(lambda: external.weather(c["lat"], c["lon"]))

@router.get("/cities/{slug}/nearby/{kind}")
def nearby(slug: str, kind: str, db: Session = Depends(get_db)):
    if kind not in ("hotels", "restaurants", "nightlife"):
        raise HTTPException(404, "Unknown kind")
    c = _city(slug)
    result = _live(lambda: {"source": "OpenStreetMap contributors", "items": external.osm_places(c["lat"], c["lon"], kind)})
    if kind == "hotels" and result["available"]:
        have = set(db.scalars(select(m.Hotel.osm_id).where(m.Hotel.city_slug == slug)))
        for h in result["items"]:
            if h["osm_id"] not in have:
                db.add(m.Hotel(city_slug=slug, osm_id=h["osm_id"], name=h["name"][:160], kind=h["kind"], lat=h["lat"], lon=h["lon"], website=h["website"], amenities=h["amenities"]))
        db.commit()
    return result

@router.get("/states/{abbr}/parks")
def parks(abbr: str):
    if abbr.upper() not in load_catalog()["states"]:
        raise HTTPException(404, "State not found")
    return _live(lambda: external.nps_parks(abbr.upper()))
