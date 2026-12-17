from datetime import date, datetime
from geoalchemy2 import Geography
from sqlalchemy import JSON, CheckConstraint, Date, DateTime, ForeignKey, LargeBinary, String, Text, UniqueConstraint, func, Column, Table
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .db import Base

def Point():
    return Geography("POINT", srid=4326, spatial_index=True)

def fk(target: str, **kw):
    return mapped_column(ForeignKey(target, ondelete="CASCADE"), index=True, **kw)

class State(Base):
    __tablename__ = "states"
    abbr: Mapped[str] = mapped_column(String(2), primary_key=True)
    name: Mapped[str] = mapped_column(String(60), unique=True)
    region: Mapped[str] = mapped_column(String(20), index=True)
    capital: Mapped[str] = mapped_column(String(60))
    population_m: Mapped[float]
    profile: Mapped[dict] = mapped_column(JSON)

class City(Base):
    __tablename__ = "cities"
    slug: Mapped[str] = mapped_column(String(60), primary_key=True)
    name: Mapped[str] = mapped_column(String(80), index=True)
    state_abbr: Mapped[str] = fk("states.abbr")
    lat: Mapped[float]
    lon: Mapped[float]
    geog = mapped_column(Point())
    cost_index: Mapped[float]
    wiki: Mapped[str] = mapped_column(String(120))
    blurb: Mapped[str] = mapped_column(Text)
    guide: Mapped[dict] = mapped_column(JSON, default=dict)

attraction_categories = Table(
    "attraction_categories", Base.metadata,
    Column("attraction_id", ForeignKey("attractions.id", ondelete="CASCADE"), primary_key=True),
    Column("category_id", ForeignKey("categories.id", ondelete="CASCADE"), primary_key=True),
)

class Category(Base):
    __tablename__ = "categories"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(40), unique=True)

class Attraction(Base):
    __tablename__ = "attractions"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    state_abbr: Mapped[str] = fk("states.abbr")
    city_slug: Mapped[str | None] = mapped_column(ForeignKey("cities.slug"), index=True)
    lat: Mapped[float]
    lon: Mapped[float]
    geog = mapped_column(Point())
    hours_needed: Mapped[float] = mapped_column(CheckConstraint("hours_needed > 0"))
    fee_usd: Mapped[float | None]
    wiki: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    categories: Mapped[list[Category]] = relationship(secondary=attraction_categories, lazy="selectin")

class Restaurant(Base):
    __tablename__ = "restaurants"
    id: Mapped[int] = mapped_column(primary_key=True)
    city_slug: Mapped[str] = fk("cities.slug")
    name: Mapped[str] = mapped_column(String(120))
    kind: Mapped[str] = mapped_column(String(40))
    meal: Mapped[str] = mapped_column(String(12))
    price_tier: Mapped[int]
    specialty: Mapped[str] = mapped_column(String(160))
    __table_args__ = (UniqueConstraint("city_slug", "name"),)

class Hotel(Base):
    """Real places returned by a live provider (OpenStreetMap). Never holds invented rates or availability."""
    __tablename__ = "hotels"
    id: Mapped[int] = mapped_column(primary_key=True)
    city_slug: Mapped[str] = fk("cities.slug")
    osm_id: Mapped[str] = mapped_column(String(40), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    kind: Mapped[str] = mapped_column(String(30))
    lat: Mapped[float]
    lon: Mapped[float]
    website: Mapped[str | None] = mapped_column(Text)
    amenities: Mapped[list] = mapped_column(JSON, default=list)

class DestinationImage(Base):
    __tablename__ = "destination_images"
    wiki: Mapped[str] = mapped_column(String(160), primary_key=True)
    url: Mapped[str | None] = mapped_column(Text)
    author: Mapped[str | None] = mapped_column(Text)
    license: Mapped[str | None] = mapped_column(String(80))
    source_page: Mapped[str | None] = mapped_column(Text)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class TravelCollection(Base):
    __tablename__ = "travel_collections"
    slug: Mapped[str] = mapped_column(String(60), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    intro: Mapped[str] = mapped_column(Text)
    items: Mapped[list] = mapped_column(JSON)

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(200), unique=True)
    name: Mapped[str] = mapped_column(String(80))
    password_hash: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class UserPreferences(Base):
    __tablename__ = "user_preferences"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    data: Mapped[dict] = mapped_column(JSON, default=dict)

class SavedDestination(Base):
    __tablename__ = "saved_destinations"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = fk("users.id")
    kind: Mapped[str] = mapped_column(String(12))   # state | city | attraction | collection
    ref: Mapped[str] = mapped_column(String(60))
    list_name: Mapped[str] = mapped_column(String(20))  # wishlist | favourite | recent
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    __table_args__ = (UniqueConstraint("user_id", "kind", "ref", "list_name"),)

class Trip(Base):
    __tablename__ = "trips"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = fk("users.id")
    name: Mapped[str] = mapped_column(String(160))
    params: Mapped[dict] = mapped_column(JSON)
    document: Mapped[dict] = mapped_column(JSON)
    start_date: Mapped[date | None] = mapped_column(Date)
    share_token: Mapped[str | None] = mapped_column(String(48), unique=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class TripDay(Base):
    __tablename__ = "trip_days"
    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = fk("trips.id")
    number: Mapped[int]
    day_date: Mapped[date | None] = mapped_column(Date)
    city_slug: Mapped[str] = mapped_column(ForeignKey("cities.slug"))
    __table_args__ = (UniqueConstraint("trip_id", "number"),)

class TripActivity(Base):
    __tablename__ = "trip_activities"
    id: Mapped[int] = mapped_column(primary_key=True)
    day_id: Mapped[int] = fk("trip_days.id")
    attraction_id: Mapped[int] = mapped_column(ForeignKey("attractions.id"))
    position: Mapped[int]
    slot: Mapped[str] = mapped_column(String(12))

class TripRoute(Base):
    __tablename__ = "trip_routes"
    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = fk("trips.id")
    day_number: Mapped[int]
    mode: Mapped[str] = mapped_column(String(12))
    distance_km: Mapped[float]
    duration_h: Mapped[float]
    geometry: Mapped[dict] = mapped_column(JSON)

class BudgetBreakdown(Base):
    __tablename__ = "budget_breakdowns"
    trip_id: Mapped[int] = mapped_column(ForeignKey("trips.id", ondelete="CASCADE"), primary_key=True)
    category: Mapped[str] = mapped_column(String(24), primary_key=True)
    amount_usd: Mapped[float] = mapped_column(CheckConstraint("amount_usd >= 0"))

class Review(Base):
    """Travel-journal entry: the user's own notes and rating."""
    __tablename__ = "reviews"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = fk("users.id")
    title: Mapped[str] = mapped_column(String(160))
    place: Mapped[str] = mapped_column(String(160))
    notes: Mapped[str] = mapped_column(Text, default="")
    rating: Mapped[int] = mapped_column(CheckConstraint("rating between 1 and 5"))
    visited_on: Mapped[date | None] = mapped_column(Date)
    photo: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    photo_type: Mapped[str | None] = mapped_column(String(30))
