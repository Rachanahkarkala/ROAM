import secrets
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from .. import models as m
from ..db import get_db
from ..security import current_user
from ..services import concierge, planner
from ..services.catalog import load_catalog
from ..services.pdf import itinerary_pdf

router = APIRouter(tags=["trips"])

class Skeleton(BaseModel):
    city: str
    activities: list[int] = Field(default_factory=list, max_length=12)
    meals: dict = {}
    hotel: dict | None = None

class Plan(BaseModel):
    params: planner.TripParams
    skeleton: list[Skeleton] = Field(min_length=1, max_length=30)

class Edit(Plan):
    op: dict

class SaveTrip(Plan):
    name: str | None = Field(None, max_length=160)

class Chat(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    params: dict | None = None
    has_trip: bool = False

def run(fn):
    try:
        return fn()
    except (planner.PlanError, ValueError) as e:
        raise HTTPException(422, str(e))

def rebuild(body: Plan) -> dict:
    hotels = []
    for s in body.skeleton:  # client-supplied hotel links must be plain web URLs
        d = s.model_dump()
        if d["hotel"]:
            h = d["hotel"]
            site = h.get("website")
            d["hotel"] = {"name": str(h.get("name") or "")[:160] or None,
                          "lat": h["lat"] if isinstance(h.get("lat"), (int, float)) else None,
                          "lon": h["lon"] if isinstance(h.get("lon"), (int, float)) else None,
                          "website": site if isinstance(site, str) and site.startswith(("http://", "https://")) else None}
        hotels.append(d)
    return run(lambda: planner.build(body.params, hotels, load_catalog()))

@router.post("/itineraries/generate")
def generate(params: planner.TripParams):
    return run(lambda: planner.generate(params, load_catalog()))

@router.post("/itineraries/edit")
def edit(body: Edit):
    current = rebuild(body)
    return run(lambda: planner.apply_edit(body.params, current["skeleton"], body.op, load_catalog()))

@router.post("/itineraries/pdf")
def pdf(body: Plan):
    return Response(itinerary_pdf(rebuild(body)), media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="roam-itinerary.pdf"'})

@router.post("/concierge")
def chat(body: Chat):
    return run(lambda: concierge.respond(body.message, body.params, body.has_trip, load_catalog()))

def owned(db: Session, trip_id: int, user: m.User) -> m.Trip:
    trip = db.get(m.Trip, trip_id)
    if not trip or trip.user_id != user.id:
        raise HTTPException(404, "Trip not found")
    return trip

def persist(db: Session, trip: m.Trip, doc: dict, name: str | None):
    """Store the document and mirror it into the normalised trip tables."""
    trip.name = name or trip.name or doc["name"]
    trip.params, trip.document = doc["params"], doc
    trip.start_date = date.fromisoformat(doc["params"]["start_date"]) if doc["params"].get("start_date") else None
    db.add(trip)
    db.flush()
    for table in (m.TripDay, m.TripRoute, m.BudgetBreakdown):
        db.execute(delete(table).where(table.trip_id == trip.id))
    for d in doc["days"]:
        row = m.TripDay(trip_id=trip.id, number=d["number"], day_date=date.fromisoformat(d["date"]) if d["date"] else None, city_slug=d["base"]["slug"])
        db.add(row)
        db.flush()
        db.add_all(m.TripActivity(day_id=row.id, attraction_id=a["id"], position=i, slot=a["slot"]) for i, a in enumerate(d["activities"]))
        if t := d["travel"]:
            db.add(m.TripRoute(trip_id=trip.id, day_number=d["number"], mode=t["mode"], distance_km=t["km"], duration_h=t["hours"], geometry=t["geometry"]))
    db.add_all(m.BudgetBreakdown(trip_id=trip.id, category=k, amount_usd=v) for k, v in doc["budget"]["breakdown"].items())
    db.commit()

def summary(t: m.Trip):
    return {"id": t.id, "name": t.name, "start_date": t.start_date, "updated_at": t.updated_at,
            "overview": t.document["overview"], "shared": bool(t.share_token)}

@router.get("/trips")
def list_trips(user=Depends(current_user), db: Session = Depends(get_db)):
    return [summary(t) for t in db.scalars(select(m.Trip).where(m.Trip.user_id == user.id).order_by(m.Trip.updated_at.desc()))]

@router.post("/trips", status_code=201)
def create(body: SaveTrip, user=Depends(current_user), db: Session = Depends(get_db)):
    trip = m.Trip(user_id=user.id)
    persist(db, trip, rebuild(body), body.name)
    return {"id": trip.id, "name": trip.name}

@router.get("/trips/{trip_id}")
def read(trip_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    t = owned(db, trip_id, user)
    return {"id": t.id, "name": t.name, "share_token": t.share_token, "document": t.document}

@router.put("/trips/{trip_id}")
def update(trip_id: int, body: SaveTrip, user=Depends(current_user), db: Session = Depends(get_db)):
    t = owned(db, trip_id, user)
    persist(db, t, rebuild(body), body.name)
    return {"id": t.id, "name": t.name}

@router.post("/trips/{trip_id}/duplicate", status_code=201)
def duplicate(trip_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    src = owned(db, trip_id, user)
    copy = m.Trip(user_id=user.id)
    persist(db, copy, src.document, f"{src.name} (copy)"[:160])
    return {"id": copy.id}

@router.post("/trips/{trip_id}/share")
def share(trip_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    t = owned(db, trip_id, user)
    t.share_token = t.share_token or secrets.token_urlsafe(24)
    db.commit()
    return {"token": t.share_token}

@router.delete("/trips/{trip_id}/share", status_code=204)
def unshare(trip_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    owned(db, trip_id, user).share_token = None
    db.commit()

@router.delete("/trips/{trip_id}", status_code=204)
def remove(trip_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    db.delete(owned(db, trip_id, user))
    db.commit()

@router.get("/shared/{token}")
def shared(token: str, db: Session = Depends(get_db)):
    t = db.scalar(select(m.Trip).where(m.Trip.share_token == token))
    if not t:
        raise HTTPException(404, "This shared trip does not exist or sharing was turned off")
    return {"name": t.name, "document": t.document}
