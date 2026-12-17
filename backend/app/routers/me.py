from datetime import date
from typing import Literal
from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from .. import models as m
from ..db import get_db
from ..security import current_user

router = APIRouter(prefix="/me", tags=["account"])

class Saved(BaseModel):
    kind: Literal["state", "city", "attraction", "collection"]
    ref: str = Field(min_length=1, max_length=60)
    list_name: Literal["wishlist", "favourite", "recent"]

@router.get("/saved")
def saved(user=Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(m.SavedDestination).where(m.SavedDestination.user_id == user.id).order_by(m.SavedDestination.created_at.desc()))
    return [{"kind": r.kind, "ref": r.ref, "list_name": r.list_name} for r in rows]

def _match(user_id, s: Saved):
    return [m.SavedDestination.user_id == user_id, m.SavedDestination.kind == s.kind,
            m.SavedDestination.ref == s.ref, m.SavedDestination.list_name == s.list_name]

@router.put("/saved", status_code=204)
def save(body: Saved, user=Depends(current_user), db: Session = Depends(get_db)):
    db.execute(delete(m.SavedDestination).where(*_match(user.id, body)))
    db.add(m.SavedDestination(user_id=user.id, **body.model_dump()))
    db.commit()

@router.post("/saved/remove", status_code=204)
def unsave(body: Saved, user=Depends(current_user), db: Session = Depends(get_db)):
    db.execute(delete(m.SavedDestination).where(*_match(user.id, body)))
    db.commit()

class Prefs(BaseModel):
    home_city: str = Field("", max_length=60)
    interests: list[str] = Field(default_factory=list, max_length=20)
    budget_tier: str = Field("moderate", max_length=20)
    style: str = Field("balanced", max_length=20)

@router.get("/preferences")
def get_prefs(user=Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(m.UserPreferences, user.id)
    return row.data if row else Prefs().model_dump()

@router.put("/preferences")
def put_prefs(body: Prefs, user=Depends(current_user), db: Session = Depends(get_db)):
    db.merge(m.UserPreferences(user_id=user.id, data=body.model_dump()))
    db.commit()
    return body

class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=80)

@router.put("/profile")
def profile(body: Profile, user=Depends(current_user), db: Session = Depends(get_db)):
    db.get(m.User, user.id).name = body.name.strip()
    db.commit()
    return body

def sniff(data: bytes) -> str | None:
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None

@router.get("/journal")
def journal(user=Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(m.Review).where(m.Review.user_id == user.id).order_by(m.Review.id.desc()))
    return [{"id": r.id, "title": r.title, "place": r.place, "notes": r.notes, "rating": r.rating,
             "visited_on": r.visited_on, "has_photo": bool(r.photo_type)} for r in rows]

@router.post("/journal", status_code=201)
def add_entry(title: str = Form(min_length=1, max_length=160), place: str = Form(min_length=1, max_length=160),
              rating: int = Form(ge=1, le=5), notes: str = Form("", max_length=5000), visited_on: date | None = Form(None),
              photo: UploadFile | None = File(None), user=Depends(current_user), db: Session = Depends(get_db)):
    entry = m.Review(user_id=user.id, title=title, place=place, rating=rating, notes=notes, visited_on=visited_on)
    if photo and photo.filename:
        data = photo.file.read(2_000_001)
        kind = sniff(data)
        if len(data) > 2_000_000 or not kind:
            raise HTTPException(422, "Photo must be a JPEG, PNG or WebP under 2 MB")
        entry.photo, entry.photo_type = data, kind
    db.add(entry)
    db.commit()
    return {"id": entry.id}

def _entry(db, entry_id, user):
    e = db.get(m.Review, entry_id)
    if not e or e.user_id != user.id:
        raise HTTPException(404, "Entry not found")
    return e

@router.get("/journal/{entry_id}/photo")
def photo(entry_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    e = _entry(db, entry_id, user)
    if not e.photo_type:
        raise HTTPException(404, "No photo")
    return Response(e.photo, media_type=e.photo_type, headers={"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"})

@router.delete("/journal/{entry_id}", status_code=204)
def remove_entry(entry_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_entry(db, entry_id, user))
    db.commit()
