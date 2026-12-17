"""Deterministic, constraint-checked itinerary engine.

Pipeline: validate params -> choose bases -> order route -> fill days -> price -> validate.
`build()` turns an editable *skeleton* into a full document, so every edit is re-routed and re-priced.
"""
from __future__ import annotations
import calendar
import math
import re
from copy import deepcopy
from datetime import date, timedelta
from pydantic import BaseModel, Field, field_validator
from .external import road_route
from .geo import ROAD_FACTOR, dist, great_circle, order_route

REGIONS = ["Northeast", "Southeast", "Midwest", "Southwest", "West", "Pacific"]
INTERESTS = {  # interest -> attraction categories it matches
    "Nature": {"Natural wonders", "National parks", "Mountains"}, "National parks": {"National parks"},
    "Adventure": {"Adventure"}, "Beaches": {"Beaches"}, "Historical sites": {"Historical landmarks"},
    "Architecture": {"Architecture"}, "Food": {"Food"}, "Nightlife": {"Entertainment"}, "Shopping": {"Shopping"},
    "Museums": {"Museums"}, "Entertainment": {"Entertainment"}, "Photography": {"Photography", "Natural wonders"},
    "Road trips": {"National parks", "Mountains"}, "Cultural experiences": {"Cultural experiences", "Museums"},
}
TIERS = ["budget", "moderate", "comfortable", "premium", "luxury"]
STAYS = ["hostel", "budget", "midrange", "unique", "resort", "luxury"]          # cheapest -> dearest
NIGHT_RATE = {"hostel": 45, "budget": 95, "midrange": 170, "unique": 230, "resort": 320, "luxury": 430}
TIER_STAY = dict(zip(TIERS, ["budget", "midrange", "midrange", "unique", "luxury"]))
FOOD = [35, 60, 90, 140, 220]
FUN = [8, 18, 30, 60, 110]
SHOP = [5, 15, 30, 60, 120]
PACE = {"relaxed": (6.0, 4), "balanced": (8.0, 3), "packed": (10.0, 2)}         # hours/day, days/base
AIRPORTS = {"JFK": "new-york", "EWR": "newark", "LGA": "new-york", "LAX": "los-angeles", "SFO": "san-francisco",
            "ORD": "chicago", "BOS": "boston", "IAD": "washington-dc", "DCA": "washington-dc", "MIA": "miami",
            "SEA": "seattle", "LAS": "las-vegas", "DEN": "denver", "ATL": "atlanta", "AUS": "austin",
            "HNL": "honolulu", "ANC": "anchorage", "MCO": "orlando", "PHX": "phoenix", "IAH": "houston",
            "BNA": "nashville", "MSY": "new-orleans", "PHL": "philadelphia", "SAN": "san-diego", "BUF": "buffalo"}
MAX_GROUND_KM = 900
MAX_DAY_H = 13.0

class TripParams(BaseModel):
    days: int = Field(ge=1, le=30)
    start: str = "new-york"
    start_date: date | None = None
    adults: int = Field(2, ge=1, le=12)
    children: int = Field(0, ge=0, le=8)
    regions: list[str] = []
    budget_tier: str = "moderate"
    budget_usd: float | None = Field(None, gt=0)
    style: str = "balanced"
    interests: list[str] = []
    transport: str = "mixed"
    accommodation: str | None = None
    priority: str = "balanced"            # balanced | experiences
    must_include: list[str] = []          # city slugs
    exclude_cities: list[str] = []
    exclude_attractions: list[int] = []

    @field_validator("regions")
    @classmethod
    def _regions(cls, v):
        bad = set(v) - set(REGIONS)
        if bad:
            raise ValueError(f"unknown region(s): {sorted(bad)}")
        return v

    @field_validator("budget_tier", "style", "transport", "accommodation", "priority")
    @classmethod
    def _choice(cls, v, info):
        allowed = {"budget_tier": TIERS, "style": list(PACE), "accommodation": STAYS, "priority": ["balanced", "experiences"],
                   "transport": ["car", "train", "bus", "flights", "public", "mixed"]}[info.field_name]
        if v is not None and v not in allowed:
            raise ValueError(f"must be one of {allowed}")
        return v

class PlanError(ValueError):
    pass

def season_fits(best: str, month: int) -> bool:
    names = {m: i for i, m in enumerate(calendar.month_abbr) if m}
    for part in best.split(","):
        got = [names[x] for x in re.findall(r"[A-Z][a-z]{2}", part) if x in names]
        if not got:
            continue
        a, b = got[0], got[-1]
        if (a <= month <= b) if a <= b else (month >= a or month <= b):
            return True
    return False

def resolve_start(start: str, cat: dict) -> str:
    slug = AIRPORTS.get(start.upper(), start.lower().strip().replace(" ", "-"))
    if slug not in cat["cities"]:
        raise PlanError(f"Unknown starting city or airport '{start}'")
    return slug

def wanted_categories(p: TripParams) -> set[str]:
    return set().union(*[INTERESTS.get(i, set()) for i in p.interests]) if p.interests else set()

def attraction_score(a: dict, wanted: set[str]) -> float:
    return 1.0 + 2.5 * len(wanted & set(a["categories"]))

def pool_for(slug: str, p: TripParams, cat: dict) -> list[dict]:
    w = wanted_categories(p)
    items = [a for a in cat["attractions"].values() if a["city"] == slug and a["id"] not in p.exclude_attractions]
    return sorted(items, key=lambda a: (-attraction_score(a, w), dist(a, cat["cities"][slug]), a["id"]))

def local_travel_h(city: dict, a: dict) -> float:
    d = dist(city, a) * ROAD_FACTOR
    return round(min(d, 500) * 2 / 70, 1) if d > 8 else 0.4

def choose_bases(p: TripParams, cat: dict) -> list[str]:
    cities, start = cat["cities"], resolve_start(p.start, cat)
    must = [s for s in p.must_include if s in cities and s not in p.exclude_cities]
    unknown = [s for s in p.must_include if s not in cities]
    if unknown:
        raise PlanError(f"Unknown destination(s): {', '.join(unknown)}")
    n = min(p.days, max(1, round(p.days / PACE[p.style][1])), 8)
    n = max(n, min(len(must), p.days))
    flying = p.transport in ("flights", "mixed")
    w = wanted_categories(p)

    def in_region(c):
        return not p.regions or cat["states"][c["state"]]["region"] in p.regions

    def score(slug):
        c = cities[slug]
        s = sum(attraction_score(a, w) for a in pool_for(slug, p, cat)) + (1.5 if c.get("guide") else 0)
        if p.start_date and season_fits(cat["states"][c["state"]]["best_season"], p.start_date.month):
            s *= 1.2
        return s

    chosen = must[: p.days]
    # A requested list of places means exactly those places; only top up when they cannot fill the trip.
    if chosen:
        room = sum(max(1, len(pool_for(s, p, cat))) for s in chosen)
        if room >= p.days * 0.6:
            n = len(chosen)
    if start not in chosen and in_region(cities[start]) and start not in p.exclude_cities and not must and len(chosen) < n:
        chosen.append(start)
    def content_days(slugs):
        return sum(sum(a["hours_needed"] + local_travel_h(cities[s], a) for a in pool_for(s, p, cat)) / PACE[p.style][0] for s in slugs)

    while len(chosen) < n or (not must and len(chosen) < 10 and content_days(chosen) < p.days * 0.9):
        anchor = cities[chosen[-1] if chosen else start]
        cands = []
        for slug, c in cities.items():
            if slug in chosen or slug in p.exclude_cities or not in_region(c) or not pool_for(slug, p, cat):
                continue
            d = dist(anchor, c)
            island = c["state"] in ("HI", "AK")
            if chosen and not flying and (d * ROAD_FACTOR > MAX_GROUND_KM or island != (anchor["state"] in ("HI", "AK"))):
                continue
            if chosen and d < 60:
                continue
            cands.append((score(slug) / (1 + d / (900 if flying else 300)), slug))
        if not cands:
            break
        chosen.append(max(cands)[1])
    if not chosen:
        raise PlanError("No destinations match these settings. Widen the region or change transport.")
    ordered = order_route(cities[start], [cities[s] for s in chosen])
    return [c["slug"] for c in ordered]

def allocate_days(bases: list[str], p: TripParams, cat: dict) -> list[str]:
    w = wanted_categories(p)
    weights = [max(1.0, sum((a["hours_needed"] + local_travel_h(cat["cities"][b], a)) * attraction_score(a, w) for a in pool_for(b, p, cat))) for b in bases]
    counts = [1] * len(bases)
    for _ in range(p.days - len(bases)):
        i = max(range(len(bases)), key=lambda k: weights[k] / (counts[k] + 0.5))
        counts[i] += 1
    return [b for b, c in zip(bases, counts) for _ in range(c)][: p.days]

def leg(a: dict, b: dict, p: TripParams) -> dict:
    d = dist(a, b)
    road = d * ROAD_FACTOR
    island = (a["state"] in ("HI", "AK")) != (b["state"] in ("HI", "AK")) or "HI" in (a["state"], b["state"]) and a["state"] != b["state"]
    note, mode = None, {"flights": "flight", "mixed": "car", "public": "bus"}.get(p.transport, p.transport)
    if island or (p.transport == "flights" and road > 250) or (p.transport == "mixed" and road > 500):
        mode = "flight"
    elif p.transport == "flights":
        mode = "car"
    elif road > MAX_GROUND_KM:
        mode = "flight"
        note = f"{road:.0f} km is too far for one day by {p.transport}; a flight is shown instead."
    if island and p.transport not in ("flights", "mixed"):
        note = "Reaching this destination requires a flight."
    basis = "estimate from straight-line distance"
    real = road_route([[a["lon"], a["lat"]], [b["lon"], b["lat"]]]) if mode in ("car", "bus") else None
    if mode == "flight":
        km, hours, per_person, geom = d, d / 750 + 3, 60 + 0.11 * d, great_circle(a, b)
    else:
        km, geom = road, [[a["lon"], a["lat"]], [b["lon"], b["lat"]]]
        hours = km / {"car": 80, "train": 70, "bus": 65}[mode]
        per_person = {"car": 0, "train": max(25, km * 0.14), "bus": max(15, km * 0.08)}[mode]
        if real:
            km, hours, geom, basis = real["km"], real["hours"], real["geometry"]["coordinates"], "OSRM road route"
        if mode in ("train", "bus") and not note:
            note = f"Check that a {mode} service runs on this pair; schedules are not verified."
    people = p.adults + p.children
    cost = km * 0.14 if mode == "car" else per_person * people
    return {"from": a["name"], "to": b["name"], "mode": mode, "km": round(km), "hours": round(hours, 1),
            "cost": round(cost), "note": note, "geometry": {"type": "LineString", "coordinates": geom},
            "basis": basis}

def _clock(h: float) -> str:
    h = min(h, 23.75)
    return f"{int(h):02d}:{int(round((h % 1) * 60)) % 60:02d}"

def schedule(city: dict, ids: list[int], start_h: float, cat: dict, wanted: set[str]) -> list[dict]:
    out, t = [], start_h
    for aid in ids:
        a = cat["attractions"].get(aid)
        if not a:
            continue
        travel = local_travel_h(city, a)
        begin = t + travel / 2
        if 12 <= begin < 13:
            begin = 13.0
        end = begin + a["hours_needed"]
        matched = sorted(wanted & set(a["categories"]))
        out.append({**a, "start": _clock(begin), "end": _clock(end), "travel_h": travel,
                    "slot": "morning" if begin < 12 else "afternoon" if begin < 17 else "evening",
                    "why": f"Matches your interest in {', '.join(matched).lower()}." if matched
                    else f"A signature {a['categories'][0].lower()} stop near {city['name']}."})
        t = end + travel / 2 + 0.25
    return out

def fill_day(slug: str, p: TripParams, cat: dict, used: set[int], travel_h: float) -> list[int]:
    budget = max(0.0, PACE[p.style][0] - travel_h)
    city, chosen, spent = cat["cities"][slug], [], 0.0
    for a in pool_for(slug, p, cat):
        if a["id"] in used:
            continue
        need = a["hours_needed"] + local_travel_h(city, a)
        full_day_trip = not chosen and travel_h == 0 and budget < need <= MAX_DAY_H
        if spent + need <= budget or full_day_trip:
            chosen.append(a["id"])
            used.add(a["id"])
            spent += need
        if spent >= budget - 1:
            break
    return chosen

def meals_for(slug: str, idx: int, cat: dict) -> dict:
    city = cat["cities"][slug]
    dishes = cat["states"][city["state"]]["dishes"]
    out = {}
    for k, meal in enumerate(("breakfast", "lunch", "dinner")):
        opts = [r for r in cat["restaurants"] if r["city"] == slug and r["meal"] == meal]
        out[meal] = opts[idx % len(opts)]["id"] if opts else None
        if out[meal] is None:
            out[meal + "_dish"] = dishes[(idx + k) % len(dishes)]
    return out

def skeleton_for(p: TripParams, cat: dict) -> list[dict]:
    plan = allocate_days(choose_bases(p, cat), p, cat)
    used: set[int] = set()
    days, prev = [], cat["cities"][resolve_start(p.start, cat)]
    seen: dict[str, int] = {}
    for i, slug in enumerate(plan):
        city = cat["cities"][slug]
        travel = leg(prev, city, p)["hours"] if prev["slug"] != slug else 0
        idx = seen.get(slug, 0)
        seen[slug] = idx + 1
        days.append({"city": slug, "activities": fill_day(slug, p, cat, used, travel), "meals": meals_for(slug, idx, cat), "hotel": None})
        prev = city
    return days

def price(p: TripParams, days: list[dict], stay: str, tier: int, fun_mult: float) -> dict:
    people, heads = p.adults + p.children, p.adults + 0.6 * p.children
    rooms = people if stay == "hostel" else math.ceil(people / 2)
    b = {k: 0.0 for k in ("accommodation", "transportation", "food", "attractions", "entertainment", "shopping", "miscellaneous")}
    car_days = 0
    for i, d in enumerate(days):
        ci = d["base"]["cost_index"]
        c = dict.fromkeys(b, 0.0)
        if i < len(days) - 1:
            c["accommodation"] = NIGHT_RATE[stay] * ci * rooms
            d["hotel"]["est_price_per_night"] = round(NIGHT_RATE[stay] * ci)
        else:
            d["hotel"]["est_price_per_night"] = None
        d["hotel"]["category"] = stay
        c["food"] = FOOD[tier] * (0.6 + 0.4 * ci) * heads
        c["attractions"] = sum((a["fee_usd"] or 0) * (p.adults + 0.7 * p.children) for a in d["activities"])
        c["entertainment"] = FUN[tier] * fun_mult * heads
        c["shopping"] = SHOP[tier] * heads
        leg_ = d["travel"]
        c["transportation"] = leg_["cost"] if leg_ else 0
        if p.transport == "car" or (leg_ and leg_["mode"] == "car"):
            c["transportation"] += 60 * math.ceil(people / 5)
            car_days += 1
        else:
            c["transportation"] += 9 * people
        c["miscellaneous"] = 0.08 * sum(c.values())
        d["costs"] = {k: round(v) for k, v in c.items()} | {"total": round(sum(c.values()))}
        for k in b:
            b[k] += d["costs"][k]
    return b

def build(p: TripParams, skeleton: list[dict], cat: dict) -> dict:
    if not skeleton:
        raise PlanError("An itinerary needs at least one day")
    wanted = wanted_categories(p)
    start = cat["cities"][resolve_start(p.start, cat)]
    rest = {r["id"]: r for r in cat["restaurants"]}
    prev, days, warnings, total_km = start, [], [], 0
    for i, s in enumerate(skeleton):
        city = cat["cities"].get(s.get("city"))
        if not city:
            raise PlanError("Unknown city in itinerary")
        travel = leg(prev, city, p) if prev["slug"] != city["slug"] else None
        start_h = 9.0 + (travel["hours"] if travel else 0)
        acts = schedule(city, s.get("activities", []), start_h, cat, wanted)
        meals = {}
        for m in ("breakfast", "lunch", "dinner"):
            r = rest.get(s.get("meals", {}).get(m))
            meals[m] = r or {"id": None, "name": None, "specialty": s.get("meals", {}).get(m + "_dish") or cat["states"][city["state"]]["dishes"][0]}
        active = (travel["hours"] if travel else 0) + sum(a["hours_needed"] + a["travel_h"] for a in acts)
        day_warn = []
        if active > MAX_DAY_H:
            day_warn.append(f"Day is overfull ({active:.0f} h of travel and activities). Remove or move a stop.")
        if travel and travel["note"]:
            day_warn.append(travel["note"])
        night = (city.get("guide") or {}).get("nightlife", [])
        hotel = s.get("hotel") or {}
        free = None
        if not acts:
            gems = (city.get("guide") or {}).get("hidden_gems", [])
            free = f"Open time in {city['name']}" + (f": consider {gems[i % len(gems)]}." if gems else ".")
        days.append({
            "number": i + 1, "date": str(p.start_date + timedelta(days=i)) if p.start_date else None,
            "from": prev["name"],
            "base": {k: city[k] for k in ("slug", "name", "state", "lat", "lon", "cost_index", "wiki")},
            "travel": travel, "activities": acts, "free_time": free, "meals": meals,
            "nightlife": night[i % len(night)] if night and ("Nightlife" in p.interests) else None,
            "hotel": {"name": hotel.get("name"), "lat": hotel.get("lat"), "lon": hotel.get("lon"), "website": hotel.get("website"),
                      "km_to_stops": round(sum(dist(hotel, a) for a in acts) / len(acts), 1) if hotel.get("lat") and acts else None},
            "active_hours": round(active, 1), "warnings": day_warn,
        })
        total_km += travel["km"] if travel else 0
        warnings += [f"Day {i + 1}: {w}" for w in day_warn]
        if p.start_date:
            best = cat["states"][city["state"]]["best_season"]
            if not season_fits(best, p.start_date.month):
                msg = f"{city['name']} is usually best {best}; check weather for your dates."
                if msg not in warnings:
                    warnings.append(msg)
        prev = city

    # Price, then step down until a custom budget is met (or report the shortfall honestly).
    tier = TIERS.index(p.budget_tier)
    stay = p.accommodation or TIER_STAY[p.budget_tier]
    fun = 1.0
    adjustments = []
    if p.priority == "experiences":
        stay = STAYS[max(0, STAYS.index(stay) - 1)]
        fun = 1.8
        adjustments.append(f"Moved lodging to {stay} and raised the experiences allowance.")
    b = price(p, days, stay, tier, fun)
    while p.budget_usd and sum(b.values()) > p.budget_usd:
        si = STAYS.index(stay)
        if si > 1 and si - 1 >= tier:
            stay = STAYS[si - 1]
            adjustments.append(f"Lodging lowered to {stay}.")
        elif tier > 0:
            tier -= 1
            adjustments.append(f"Food, shopping and leisure lowered to {TIERS[tier]} level.")
        elif si > 0:
            stay = STAYS[si - 1]
            adjustments.append(f"Lodging lowered to {stay}.")
        else:
            break
        b = price(p, days, stay, tier, fun)
    total = round(sum(b.values()))
    over = round(total - p.budget_usd) if p.budget_usd and total > p.budget_usd else 0
    if over:
        warnings.insert(0, f"Estimated cost is ${over:,} over your ${p.budget_usd:,.0f} budget even at the cheapest settings. Shorten the trip or drop a long leg.")

    names = list(dict.fromkeys(d["base"]["name"] for d in days))
    regions = list(dict.fromkeys(cat["states"][d["base"]["state"]]["region"] for d in days))
    theme = p.interests[0] if p.interests else "Highlights"
    return {
        "name": f"{p.days}-Day {theme}: {names[0]}" + (f" to {names[-1]}" if len(names) > 1 else ""),
        "params": p.model_dump(mode="json"),
        "skeleton": skeleton,
        "overview": {"days": len(days), "regions": regions, "start": start["name"], "destinations": names,
                     "nights": max(0, len(days) - 1), "hotels": len(names) if len(days) > 1 else 0,
                     "distance_km": total_km, "total_usd": total},
        "days": days,
        "budget": {"breakdown": {k: round(v) for k, v in b.items()}, "total": total, "limit": p.budget_usd,
                   "over_by": over, "adjustments": adjustments, "basis": "Planning estimates in USD, not live prices. Excludes international flights."},
        "warnings": warnings,
    }

def generate(p: TripParams, cat: dict) -> dict:
    return build(p, skeleton_for(p, cat), cat)

def apply_edit(p: TripParams, skeleton: list[dict], op: dict, cat: dict) -> dict:
    """Edit operations from the dashboard and the concierge. Returns a rebuilt document."""
    sk = deepcopy(skeleton)
    kind = op.get("type")

    def day():
        n = op.get("day")
        if not isinstance(n, int) or not 1 <= n <= len(sk):
            raise PlanError("Invalid day number")
        return sk[n - 1]

    used = {i for d in sk for i in d["activities"]}
    if kind == "remove_activity":
        d = day()
        d["activities"] = [i for i in d["activities"] if i != op.get("id")]
        p = p.model_copy(update={"exclude_attractions": sorted({*p.exclude_attractions, op.get("id")})})
    elif kind == "add_activity":
        a = cat["attractions"].get(op.get("id"))
        if not a:
            raise PlanError("Unknown attraction")
        if a["id"] in used:
            raise PlanError(f"{a['name']} is already in your trip")
        if op.get("day"):
            d = day()
        else:
            d = min(sk, key=lambda x: (dist(a, cat["cities"][x["city"]]) // 50, len(x["activities"])))
        if dist(a, cat["cities"][d["city"]]) > 450:
            raise PlanError(f"{a['name']} is too far from {cat['cities'][d['city']]['name']}. Add its city to the trip first.")
        d["activities"].append(a["id"])
    elif kind == "reorder":
        d = day()
        if sorted(op.get("ids", [])) != sorted(d["activities"]):
            raise PlanError("Reorder must contain the same activities")
        d["activities"] = list(op["ids"])
    elif kind == "set_restaurant":
        d, meal = day(), op.get("meal")
        r = next((r for r in cat["restaurants"] if r["id"] == op.get("id") and r["city"] == d["city"]), None)
        if meal not in ("breakfast", "lunch", "dinner") or not r:
            raise PlanError("Unknown restaurant for that day")
        d["meals"][meal] = r["id"]
    elif kind == "set_hotel":
        d = day()
        hotel = {k: op.get(k) for k in ("name", "lat", "lon", "website")}
        for x in sk:
            if x["city"] == d["city"]:
                x["hotel"] = hotel
    elif kind == "regenerate_day":
        d, n = day(), op["day"]
        travel = 0
        prev = cat["cities"][sk[n - 2]["city"] if n > 1 else resolve_start(p.start, cat)]
        if prev["slug"] != d["city"]:
            travel = leg(prev, cat["cities"][d["city"]], p)["hours"]
        fresh = fill_day(d["city"], p, cat, set(used), travel)
        if not fresh:
            raise PlanError("No unused attractions left near this base")
        d["activities"] = fresh
    else:
        raise PlanError("Unknown edit operation")
    return build(p, sk, cat)
