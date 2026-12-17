import httpx
from app.cache import store
from app.config import settings
from app.services import external

def _fake(monkeypatch, handler):
    store.clear()
    monkeypatch.setattr(settings(), "external_enabled", True)
    def request(method, url, **kw):
        status, body = handler(url)
        return httpx.Response(status, json=body, request=httpx.Request(method, url))
    monkeypatch.setattr(external.httpx, "request", request)

def test_second_map_server_is_used_when_first_fails(monkeypatch):
    seen = []
    def handler(url):
        seen.append(url)
        if len(seen) == 1:
            return 429, {}
        return 200, {"elements": [{"type": "node", "id": 1, "lat": 1, "lon": 2, "tags": {"name": "Bar", "amenity": "bar"}}]}
    _fake(monkeypatch, handler)
    assert external.osm_places(1, 2, "nightlife")[0]["name"] == "Bar"
    assert len(seen) == 2 and seen[0] != seen[1]

def test_failure_states_the_reason(monkeypatch):
    _fake(monkeypatch, lambda url: (406, {}))
    try:
        external.osm_places(3, 4, "hotels")
        raise AssertionError("expected Unavailable")
    except external.Unavailable as e:
        assert "HTTP 406" in str(e)

def test_hosted_database_links_get_the_driver():
    from app.config import Settings
    for url in ("postgres://u:p@h/db?sslmode=require", "postgresql://u:p@h/db?sslmode=require"):
        assert Settings(database_url=url).database_url == "postgresql+psycopg://u:p@h/db?sslmode=require"
