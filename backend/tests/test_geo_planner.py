import pytest
from pydantic import ValidationError
from app.services.geo import haversine_km, order_route
from app.services.planner import MAX_DAY_H, PlanError, TripParams, apply_edit, generate, season_fits

def test_haversine_new_york_to_los_angeles():
    assert 3900 < haversine_km(40.7128, -74.0060, 34.0522, -118.2437) < 3980

def test_route_order_avoids_backtracking():
    at = lambda lon: {"lat": 40.0, "lon": lon}
    assert [p["lon"] for p in order_route(at(0), [at(3), at(1), at(2)])] == [1, 2, 3]

@pytest.mark.parametrize("days", [0, -1, 31])
def test_invalid_durations(days):
    with pytest.raises(ValidationError):
        TripParams(days=days)

def test_invalid_date_region_and_start(cat):
    with pytest.raises(ValidationError):
        TripParams(days=3, start_date="2027-02-30")
    with pytest.raises(ValidationError):
        TripParams(days=3, regions=["Mars"])
    with pytest.raises(PlanError):
        generate(TripParams(days=3, start="atlantis"), cat)

@pytest.mark.parametrize("kw", [dict(days=1), dict(days=30), dict(days=6, start="HNL", regions=["Pacific"]),
                                dict(days=9, start="LAX", transport="car", style="packed"),
                                dict(days=5, start="denver", transport="train", children=2)])
def test_generated_trips_hold_invariants(cat, kw):
    doc = generate(TripParams(**kw), cat)
    assert len(doc["days"]) == kw["days"]
    ids = [a["id"] for d in doc["days"] for a in d["activities"]]
    assert len(ids) == len(set(ids)), "no attraction is repeated"
    assert all(d["active_hours"] <= MAX_DAY_H or d["warnings"] for d in doc["days"]), "overfull days must be flagged"
    assert doc["budget"]["total"] == sum(doc["budget"]["breakdown"].values()) or abs(doc["budget"]["total"] - sum(doc["budget"]["breakdown"].values())) <= 4

def test_long_ground_leg_becomes_flight_with_warning(cat):
    doc = generate(TripParams(days=6, must_include=["new-york", "los-angeles"], transport="train"), cat)
    legs = [d["travel"] for d in doc["days"] if d["travel"]]
    assert legs[-1]["mode"] == "flight" and "too far" in legs[-1]["note"]

def test_budget_is_respected_or_reported(cat):
    roomy = generate(TripParams(days=5, budget_usd=6000, budget_tier="luxury"), cat)
    assert roomy["budget"]["total"] <= 6000 and roomy["budget"]["adjustments"]
    tiny = generate(TripParams(days=10, budget_usd=200), cat)
    assert tiny["budget"]["over_by"] > 0 and "over your" in tiny["warnings"][0]

def test_no_matching_destination(cat):
    with pytest.raises(PlanError):
        generate(TripParams(days=3, regions=["Pacific"], start="miami", exclude_cities=["honolulu", "anchorage", "seattle", "portland-or"]), cat)

def test_edits_recalculate(cat):
    p = TripParams(days=4, start="new-york", must_include=["new-york", "boston"])
    doc = generate(p, cat)
    first = doc["days"][0]["activities"][0]
    after = apply_edit(p, doc["skeleton"], {"type": "remove_activity", "day": 1, "id": first["id"]}, cat)
    assert first["id"] not in [a["id"] for a in after["days"][0]["activities"]]
    assert first["id"] in after["params"]["exclude_attractions"]
    assert after["budget"]["total"] <= doc["budget"]["total"]
    with pytest.raises(PlanError):
        apply_edit(p, doc["skeleton"], {"type": "add_activity", "id": next(a["id"] for a in cat["attractions"].values() if a["city"] == "honolulu"), "day": 1}, cat)

def test_season_ranges():
    assert season_fits("Nov-Apr", 1) and not season_fits("Nov-Apr", 7)
