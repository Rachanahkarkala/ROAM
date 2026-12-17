from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .. import models as m, security
from ..cache import store
from ..db import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

class Signup(Credentials):
    name: str = Field(min_length=1, max_length=80)

def public(u: m.User):
    return {"id": u.id, "email": u.email, "name": u.name}

def throttle(request: Request):
    if store.hit(f"auth:{security.client_ip(request)}", 300) > 30:
        raise HTTPException(429, "Too many attempts. Try again in a few minutes.")

@router.post("/signup", status_code=201, dependencies=[Depends(throttle)])
def signup(body: Signup, response: Response, db: Session = Depends(get_db)):
    user = m.User(email=body.email.lower(), name=body.name.strip(), password_hash=security.hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "That email is already registered")
    security.set_session(response, user.id)
    return public(user)

@router.post("/login", dependencies=[Depends(throttle)])
def login(body: Credentials, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(m.User).where(m.User.email == body.email.lower()))
    if not user or not security.check_password(body.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    security.set_session(response, user.id)
    return public(user)

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(security.COOKIE, path="/")
    return {"ok": True}

@router.get("/me")
def me(user: m.User | None = Depends(security.optional_user)):
    return public(user) if user else None
