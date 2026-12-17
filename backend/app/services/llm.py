"""LLM provider abstraction. The model only turns language into a validated `Command`;
all routing, pricing and facts come from the deterministic engine."""
import json, logging
from typing import Literal, Protocol
import httpx
from pydantic import BaseModel, Field, ValidationError
from ..config import settings

log = logging.getLogger("roam.llm")
PROMPT_VERSION = "concierge-v1"
SYSTEM = """You translate a traveller's message into one call of the `plan_command` tool for a USA trip planner.
Only include fields the message supports. City values must be slugs from this list: {cities}.
Interests: {interests}. "Remove X" goes in remove_cities, "add X" in add_cities. Cheaper hotels with more spent on
experiences means priority="experiences". Never invent prices, availability or places."""

class Command(BaseModel):
    days: int | None = Field(None, ge=1, le=30)
    budget_usd: float | None = Field(None, gt=0)
    adults: int | None = Field(None, ge=1, le=12)
    start: str | None = None
    add_cities: list[str] = []
    remove_cities: list[str] = []
    interests: list[str] = []
    style: Literal["relaxed", "balanced", "packed"] | None = None
    transport: Literal["car", "train", "bus", "flights", "public", "mixed"] | None = None
    priority: Literal["balanced", "experiences"] | None = None
    budget_tier: Literal["budget", "moderate", "comfortable", "premium", "luxury"] | None = None

class Provider(Protocol):
    def parse(self, message: str, cities: list[str], interests: list[str]) -> Command | None: ...

class AnthropicProvider:
    url = "https://api.anthropic.com/v1/messages"

    def parse(self, message, cities, interests):
        s = settings()
        body = {"model": s.anthropic_model, "max_tokens": s.llm_max_tokens,
                "system": SYSTEM.format(cities=", ".join(cities), interests=", ".join(interests)),
                "tools": [{"name": "plan_command", "description": "Structured trip request", "input_schema": Command.model_json_schema()}],
                "tool_choice": {"type": "tool", "name": "plan_command"},
                "messages": [{"role": "user", "content": message}]}
        headers = {"x-api-key": s.anthropic_api_key, "anthropic-version": "2023-06-01"}
        for attempt in (1, 2):
            try:
                r = httpx.post(self.url, json=body, headers=headers, timeout=30)
                r.raise_for_status()
                data = r.json()
                log.info("llm prompt=%s usage=%s", PROMPT_VERSION, json.dumps(data.get("usage")))
                call = next(b for b in data["content"] if b["type"] == "tool_use")
                return Command.model_validate(call["input"])
            except (httpx.HTTPError, ValidationError, StopIteration, KeyError, ValueError) as e:
                log.warning("llm attempt %s failed: %s", attempt, type(e).__name__)
        return None

def get_provider() -> Provider | None:
    s = settings()
    return AnthropicProvider() if s.llm_provider == "anthropic" and s.anthropic_api_key else None
