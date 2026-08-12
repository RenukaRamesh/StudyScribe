"""
auth.py
-------
Handles password hashing and JWT (JSON Web Token) creation/verification.

How login works here:
1. User registers with a username + password -> password gets hashed (never stored plain)
2. User logs in with username + password -> if correct, we hand back a "token"
   (a signed string that proves who they are)
3. On every request to a protected endpoint, the frontend sends that token back
   in the "Authorization" header -> we verify it and know which user is calling
"""

import os
import secrets
from datetime import datetime, timedelta

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
import models

# Secret key used to sign tokens. In a real production app this MUST be kept
# private (e.g. in .env) - for a college project, a fixed string is fine,
# but we still read it from .env so it's easy to change.
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-secret-change-me-please")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # tokens last 7 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# This tells FastAPI: "expect a token at the /login endpoint's response,
# and check for it in future requests' Authorization header"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")


def generate_reset_token() -> str:
    """Creates a random, hard-to-guess token used in password reset links."""
    return secrets.token_urlsafe(32)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    """
    Reads the token sent by the frontend, verifies it, and returns the
    matching User from the database. Used as a dependency on any endpoint
    that should only work for logged-in users.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise credentials_exception
    return user