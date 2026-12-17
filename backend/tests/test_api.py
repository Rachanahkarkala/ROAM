import json, pathlib, uuid
import pytest
from sqlalchemy import func, select
from app import models as m
from app.db import SessionLocal

def signup(client):
    email = f"{uuid.uuid4().hex[:10]}@example.com"
    r = client.post("/api/v1/auth/signup", json={"email": email, "password": "correct-horse", "name": "Test"})
    assert r.status_code == 201
    return email

def test_catalogue(client):
    states = client.get("/api/v1/states").json()
    assert len(states) == 51
    for s in states:
        detail = client.get(f"/api/v1/states/{s['abbr']}").json()
        assert detail["attractions"] and detail["cities"], s["abbr"]
    city = client.get("/api/v1/cities/new-york").json()
    assert city["attractions"] and city["nearby"][0]["slug"] == "newark"
    assert client.get("/api/v1/search", params={"q": "yose"}).json()[0]["name"].startswith("Yosemite")
    assert client.get("/api/v1/states/ZZ").status_code == 404

def test_provider_failure_is_reported_not_invented(client):
    for url in ("/api/v1/cities/boston/weather", "/api/v1/cities/boston/nearby/hotels", "/api/v1/states/CA/parks"):
        body = client.get(url).json()
        assert body["available"] is False and body["message"] and "items" not in body
    assert client.get("/api/v1/images", params={"title": "Not a catalogue title"}).status_code == 404

def test_csrf_header_required(client):
    r = client.post("/api/v1/itineraries/generate", json={"days": 2}, headers={"X-Roam-Client": ""})
    assert r.status_code == 403

def test_auth_and_authorisation(client):
    assert client.get("/api/v1/trips").status_code == 401
    email = signup(client)
    assert client.post("/api/v1/auth/signup", json={"email": email, "password": "correct-horse", "name": "x"}).status_code == 409
    assert client.post("/api/v1/auth/login", json={"email": email, "password": "wrong-horse"}).status_code == 401
    doc = client.post("/api/v1/itineraries/generate", json={"days": 3}).json()
    body = {"params": doc["params"], "skeleton": doc["skeleton"]}
    trip = client.post("/api/v1/trips", json=body).json()
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.TripDay).where(m.TripDay.trip_id == trip["id"])) == 3
        assert db.scalar(select(func.sum(m.BudgetBreakdown.amount_usd)).where(m.BudgetBreakdown.trip_id == trip["id"])) > 0
    copy = client.post(f"/api/v1/trips/{trip['id']}/duplicate").json()
    assert copy["id"] != trip["id"]
    token = client.post(f"/api/v1/trips/{trip['id']}/share").json()["token"]
    client.post("/api/v1/auth/logout")
    assert client.get(f"/api/v1/shared/{token}").status_code == 200
    signup(client)
    for method, url in (("get", ""), ("delete", ""), ("post", "/share"), ("post", "/duplicate")):
        assert getattr(client, method)(f"/api/v1/trips/{trip['id']}{url}").status_code == 404

def test_saved_journal_and_pdf(client):
    signup(client)
    item = {"kind": "city", "ref": "boston", "list_name": "wishlist"}
    assert client.put("/api/v1/me/saved", json=item).status_code == 204
    assert client.put("/api/v1/me/saved", json=item).status_code == 204
    assert client.get("/api/v1/me/saved").json() == [item]
    bad = client.post("/api/v1/me/journal", data={"title": "t", "place": "p", "rating": 4}, files={"photo": ("a.jpg", b"<script>", "image/jpeg")})
    assert bad.status_code == 422
    ok = client.post("/api/v1/me/journal", data={"title": "Acadia", "place": "Maine", "rating": 5}, files={"photo": ("a.png", b"\x89PNG\r\n\x1a\n0000", "image/png")})
    assert ok.status_code == 201
    doc = client.post("/api/v1/itineraries/generate", json={"days": 2}).json()
    pdf = client.post("/api/v1/itineraries/pdf", json={"params": doc["params"], "skeleton": doc["skeleton"]})
    assert pdf.content.startswith(b"%PDF")

CASES = json.loads((pathlib.Path(__file__).parent / "eval_cases.json").read_text())

@pytest.mark.parametrize("case", CASES, ids=[c["id"] for c in CASES])
def test_concierge_eval(client, case):
    params, result, had = None, None, False
    for message in case["turns"]:
        result = client.post("/api/v1/concierge", json={"message": message, "params": params, "has_trip": had}).json()
        params, had = result["params"], had or bool(result["itinerary"])
    expect = case["expect"]
    if expect.get("asks"):
        assert result["itinerary"] is None and "Tell me" in result["reply"]
        return
    trip = result["itinerary"]
    slugs = {d["base"]["slug"] for d in trip["days"]}
    assert set(expect.get("includes", [])) <= slugs
    assert not set(expect.get("excludes", [])) & slugs
    for key in ("days", "priority", "budget_usd"):
        if key in expect:
            assert trip["params"][key] == expect[key]
