"""Idempotent seed: python -m app.seed"""
from sqlalchemy import select
from .db import SessionLocal
from . import models as m
from .data import states, places as p
from .services.geo import haversine_km

COLLECTIONS = [
    ("national-parks", "America's Most Beautiful National Parks", "Granite, geysers, arches and ice.", ["Yosemite Valley","Grand Canyon South Rim","Yellowstone's Old Faithful","Grand Teton National Park","Acadia National Park","Arches National Park","Going-to-the-Sun Road"]),
    ("road-trips", "Best Road Trips in the USA", "Drives where the road is the point.", ["Going-to-the-Sun Road","Blue Ridge Parkway at Asheville","Shenandoah National Park","Golden Gate Bridge & Presidio","Columbia River Gorge"]),
    ("coast", "Most Beautiful Coastal Places", "Lighthouses, coves and boardwalks.", ["La Jolla Cove","Cape May historic district","Portland Head Light","Cape Hatteras","Assateague Island"]),
    ("food", "Best Cities for Food Lovers", "Come hungry.", ["French Quarter walk","Pike Place Market","Ferry Building & Embarcadero","South Congress"]),
    ("history", "America's Most Historic Destinations", "Stand where it happened.", ["Independence Hall & Liberty Bell","Freedom Trail","Edmund Pettus Bridge, Selma","Colonial Williamsburg","MLK Jr. National Historical Park","Bandelier National Monument"]),
    ("nightlife", "Best Places for Nightlife", "Neon, brass and honky-tonk.", ["The Strip after dark","Frenchmen Street music","Ryman Auditorium","South Beach & Art Deco district"]),
    ("hidden-gems", "Hidden Gems Worth Visiting", "Fewer crowds, big reward.", ["Monument Rocks","Effigy Mounds National Monument","Craters of the Moon","Apostle Islands","Buffalo National River"]),
    ("autumn", "Best Autumn Destinations", "Follow the color.", ["Shenandoah National Park","Franconia Notch","Acadia National Park","Lake Champlain waterfront"]),
    ("winter", "Winter Escapes", "Trade frost for sun.", ["Everglades National Park","Waikīkī Beach","Desert Botanical Garden","South Beach & Art Deco district"]),
    ("california", "The Ultimate California Road Trip", "San Francisco to San Diego by way of the Sierra.", ["Golden Gate Bridge & Presidio","Yosemite Valley","Sequoia National Park","Griffith Observatory","La Jolla Cove"]),
]

def pt(lat, lon):
    return f"SRID=4326;POINT({lon} {lat})"

def seed(db):
    if db.scalar(select(m.State).limit(1)):
        return False
    for s in states.load():
        core = {k: s.pop(k) for k in ("abbr", "name", "region", "capital", "population_m")}
        db.add(m.State(**core, profile=s))
    db.flush()
    for slug, name, st, lat, lon, ci, wiki, blurb in p._rows(p.CITIES):
        db.add(m.City(slug=slug, name=name, state_abbr=st, lat=float(lat), lon=float(lon), geog=pt(lat, lon),
                      cost_index=float(ci), wiki=wiki, blurb=blurb, guide=p.GUIDES.get(slug, {})))
    db.flush()
    cats: dict[str, m.Category] = {}
    def add(name, st, city, lat, lon, cs, hours, fee, wiki, desc):
        objs = []
        for c in cs.split(";"):
            if c not in cats:
                cats[c] = m.Category(name=c)
            objs.append(cats[c])
        db.add(m.Attraction(name=name, state_abbr=st, city_slug=city, lat=float(lat), lon=float(lon), geog=pt(lat, lon),
                            hours_needed=float(hours), fee_usd=float(fee) if fee else None, wiki=wiki,
                            description=desc, categories=objs))
    for city, name, st, *rest in p._rows(p.PLACES):
        add(name, st, city, *rest)
    cities = p._rows(p.CITIES)
    for st, name, lat, lon, *rest in p._rows(p.EXTRA):
        near = min(cities, key=lambda c: haversine_km(float(lat), float(lon), float(c[3]), float(c[4])))
        add(name, st, near[0], lat, lon, *rest)
    for city, name, kind, meal, tier, spec in p._rows(p.RESTAURANTS):
        db.add(m.Restaurant(city_slug=city, name=name, kind=kind, meal=meal, price_tier=int(tier), specialty=spec))
    for slug, title, intro, items in COLLECTIONS:
        db.add(m.TravelCollection(slug=slug, title=title, intro=intro, items=items))
    db.commit()
    return True

if __name__ == "__main__":
    with SessionLocal() as db:
        print("Seeded." if seed(db) else "Already seeded; nothing to do.")
