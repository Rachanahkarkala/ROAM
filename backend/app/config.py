from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "postgresql+psycopg://roam:roam@localhost:5432/roam"
    redis_url: str = ""                      # optional; in-process cache when empty
    jwt_secret: str = "dev-only-change-me-in-production-please-32b"
    cookie_secure: bool = False
    environment: str = "development"
    llm_provider: str = "rules"              # rules | anthropic
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-5-5"
    llm_max_tokens: int = 1200
    nps_api_key: str = ""
    osrm_url: str = ""                       # e.g. your own OSRM server; empty = straight-line estimates
    overpass_url: str = "https://overpass.private.coffee/api/interpreter"
    overpass_fallback_urls: str = "https://overpass.private.coffee/api/interpreter,https://overpass-api.de/api/interpreter"
    external_enabled: bool = True
    rate_limit_per_minute: int = 180
    trusted_proxy: bool = False              # set true only behind a proxy you control that sets X-Forwarded-For
    contact_email: str = "admin@example.com"  # sent in User-Agent to public APIs

    @field_validator("database_url")
    @classmethod
    def use_psycopg(cls, url: str) -> str:
        """Hosted databases hand out postgres:// or postgresql:// links; SQLAlchemy needs the driver named."""
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix):]
        return url

    def check(self):
        if self.environment == "production" and (self.jwt_secret.startswith("dev-only") or len(self.jwt_secret) < 32):
            raise RuntimeError("Set a strong JWT_SECRET (32+ chars) in production")

@lru_cache
def settings() -> Settings:
    return Settings()
