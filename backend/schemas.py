"""
schemas.py
----------
Pydantic schemas define what data looks like when it goes IN and OUT
of our API (this is different from models.py, which is the actual
database table structure).
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class LectureResponse(BaseModel):
    id: int
    title: str
    original_filename: str
    file_type: str
    status: str
    raw_text: Optional[str] = None
    ai_notes: Optional[str] = None
    flashcards: Optional[str] = None
    quiz: Optional[str] = None
    tags: Optional[str] = None
    folder: Optional[str] = None
    share_token: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class LectureListItem(BaseModel):
    id: int
    title: str
    file_type: str
    status: str
    tags: Optional[str] = None
    folder: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class LectureUpdate(BaseModel):
    title: Optional[str] = None
    tags: Optional[str] = None
    folder: Optional[str] = None


class UserCreate(BaseModel):
    username: str
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class QuizAttemptCreate(BaseModel):
    score: int
    total: int


class QuizAttemptResponse(BaseModel):
    id: int
    lecture_id: int
    score: int
    total: int
    created_at: datetime

    class Config:
        from_attributes = True


class PublicLectureResponse(BaseModel):
    title: str
    ai_notes: Optional[str] = None

    class Config:
        from_attributes = True