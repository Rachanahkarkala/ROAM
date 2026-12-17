import os
os.environ.update(DATABASE_URL=os.environ.get("TEST_DATABASE_URL", "postgresql+psycopg://roam:roam@localhost:5432/roam_test"),
                  EXTERNAL_ENABLED="false", RATE_LIMIT_PER_MINUTE="100000", LLM_PROVIDER="rules", REDIS_URL="", OSRM_URL="")
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from app import seed
from app.cache import store
from app.db import Base, SessionLocal, engine
from app.main import app
from app.services.catalog import load_catalog

@pytest.fixture(scope="session", autouse=True)
def database():
    with engine.begin() as c:
        c.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed.seed(db)
    load_catalog.cache_clear()

@pytest.fixture(scope="session")
def cat(database):
    return load_catalog()

@pytest.fixture
def client():
    store.clear()
    return TestClient(app, headers={"X-Roam-Client": "web"})
