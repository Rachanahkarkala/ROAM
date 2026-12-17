"""Loads the read-only destination catalogue into plain dicts (cached per process)."""
from functools import lru_cache
from sqlalchemy import select
from ..db import SessionLocal
from .. import models as m

def city_dict(c: m.City) -> dict:
    return {"slug": c.slug, "name": c.name, "state": c.state_abbr, "lat": c.lat, "lon": c.lon,
            "cost_index": c.cost_index, "wiki": c.wiki, "blurb": c.blurb, "guide": c.guide}

def attraction_dict(a: m.Attraction) -> dict:
    return {"id": a.id, "name": a.name, "state": a.state_abbr, "city": a.city_slug, "lat": a.lat, "lon": a.lon,
            "hours_needed": a.hours_needed, "fee_usd": a.fee_usd, "wiki": a.wiki, "description": a.description,
            "categories": [c.name for c in a.categories]}

@lru_cache
def load_catalog() -> dict:
    with SessionLocal() as db:
        return {
            "states": {s.abbr: {"abbr": s.abbr, "name": s.name, "region": s.region, "capital": s.capital,
                                "population_m": s.population_m, **s.profile}
                       for s in db.scalars(select(m.State).order_by(m.State.name))},
            "cities": {c.slug: city_dict(c) for c in db.scalars(select(m.City).order_by(m.City.name))},
            "attractions": {a.id: attraction_dict(a) for a in db.scalars(select(m.Attraction).order_by(m.Attraction.id))},
            "restaurants": [{"id": r.id, "city": r.city_slug, "name": r.name, "kind": r.kind, "meal": r.meal,
                             "price_tier": r.price_tier, "specialty": r.specialty}
                            for r in db.scalars(select(m.Restaurant).order_by(m.Restaurant.id))],
            "collections": [{"slug": c.slug, "title": c.title, "intro": c.intro, "items": c.items}
                            for c in db.scalars(select(m.TravelCollection).order_by(m.TravelCollection.title))],
        }
