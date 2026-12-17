from datetime import datetime, timedelta, timezone
import bcrypt, jwt
from fastapi import Cookie, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session
from .config import settings
from .db import get_db
from .models import User

COOKIE = "roam_session"

def client_ip(request: Request) -> str:
    ip = request.client.host if request.client else "-"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded and (settings().trusted_proxy or ip in ("127.0.0.1", "::1")):
        return forwarded.split(",")[-1].strip()
    return ip

def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()

def check_password(p: str, h: str) -> bool:
    return bcrypt.checkpw(p.encode(), h.encode())

def set_session(response: Response, user_id: int):
    exp = datetime.now(timezone.utc) + timedelta(days=7)
    token = jwt.encode({"sub": str(user_id), "exp": exp}, settings().jwt_secret, algorithm="HS256")
    response.set_cookie(COOKIE, token, httponly=True, secure=settings().cookie_secure, samesite="lax", max_age=7 * 86400, path="/")

def optional_user(roam_session: str | None = Cookie(None), db: Session = Depends(get_db)) -> User | None:
    if not roam_session:
        return None
    try:
        uid = int(jwt.decode(roam_session, settings().jwt_secret, algorithms=["HS256"])["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
    return db.get(User, uid)

def current_user(user: User | None = Depends(optional_user)) -> User:
    if not user:
        raise HTTPException(401, "Please log in")
    return user
