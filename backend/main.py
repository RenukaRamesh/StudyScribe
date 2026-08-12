"""
main.py
-------
This is the entry point of our backend server.

Run it with:
    uvicorn main:app --reload

Then open http://127.0.0.1:8000/docs to see the auto-generated
API testing page (Swagger UI) - very useful for testing without
even building the frontend yet.
"""

import os
import shutil
import uuid
from datetime import datetime, timedelta

from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import engine, get_db, Base
import models
import schemas
from utils.extract_text import extract_text
from utils.transcribe import transcribe
from utils.ai_summary import generate_notes, generate_flashcards, generate_quiz
from utils.email_sender import send_password_reset_email
from fastapi.security import OAuth2PasswordRequestForm
import auth

# This creates the ai_notes.db file and the 'lectures' table
# the FIRST time you run the server (if they don't already exist)
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Lecture Notes Generator")

# Allow the React frontend (running on a different port) to call this API.
# Vite's default dev server port is 5173.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Which file extensions map to which type
ALLOWED_EXTENSIONS = {
    ".pdf": "pdf",
    ".txt": "text",
    ".docx": "text",
    ".mp3": "audio",
    ".wav": "audio",
    ".m4a": "audio",
    ".ogg": "audio",
    ".webm": "audio",
    ".mp4": "video",
    ".mov": "video",
    ".mkv": "video",
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
}


@app.post("/register", response_model=schemas.UserResponse)
def register(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    """Creates a new user account."""
    existing = db.query(models.User).filter(models.User.username == user_in.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already taken")

    existing_email = db.query(models.User).filter(models.User.email == user_in.email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    user = models.User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=auth.hash_password(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    Logs a user in. Expects form data with 'username' and 'password'
    (this is the standard OAuth2 form format FastAPI's docs page uses).
    Returns a token the frontend must send on every future request.
    """
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")

    token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": token, "token_type": "bearer"}


@app.post("/forgot-password")
def forgot_password(payload: schemas.ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Sends a password reset email if the given email exists in our system.
    Always returns the same generic message, whether or not the email was
    found - this prevents strangers from checking which emails are registered.
    """
    user = db.query(models.User).filter(models.User.email == payload.email).first()

    if user:
        token = auth.generate_reset_token()
        user.reset_token = token
        user.reset_token_expires = datetime.utcnow() + timedelta(minutes=30)
        db.commit()

        try:
            send_password_reset_email(user.email, token)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Could not send email: {str(e)}")

    return {"message": "If that email is registered, a reset link has been sent."}


@app.post("/reset-password")
def reset_password(payload: schemas.ResetPasswordRequest, db: Session = Depends(get_db)):
    """Sets a new password, given a valid (unexpired) reset token from the emailed link."""
    user = db.query(models.User).filter(models.User.reset_token == payload.token).first()

    if not user or not user.reset_token_expires or user.reset_token_expires < datetime.utcnow():
        raise HTTPException(status_code=400, detail="This reset link is invalid or has expired.")

    user.hashed_password = auth.hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()

    return {"message": "Password updated successfully. You can now log in."}


@app.get("/")
def health_check():
    """Simple endpoint to check the server is alive."""
    return {"status": "ok", "message": "AI Lecture Notes Generator backend is running"}


@app.post("/upload", response_model=schemas.LectureResponse)
def upload_lecture(
    title: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """
    Step 1 of the pipeline: accept a file (pdf/text/audio/video),
    save it to disk, and create a database record for it.

    Processing (extracting text / transcribing / AI notes) happens
    in later phases - for now the file just gets stored with
    status = 'uploaded'.
    """
    ext = os.path.splitext(file.filename)[1].lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {list(ALLOWED_EXTENSIONS.keys())}",
        )

    file_type = ALLOWED_EXTENSIONS[ext]

    # Give the saved file a unique name so two uploads never overwrite each other
    unique_name = f"{uuid.uuid4().hex}{ext}"
    saved_path = os.path.join(UPLOAD_DIR, unique_name)

    with open(saved_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    lecture = models.Lecture(
        title=title,
        original_filename=file.filename,
        file_type=file_type,
        file_path=saved_path,
        status="uploaded",
        user_id=current_user.id,
    )
    db.add(lecture)
    db.commit()
    db.refresh(lecture)

    return lecture


@app.post("/process/{lecture_id}", response_model=schemas.LectureResponse)
def process_lecture(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """
    Step 2 of the pipeline: takes an already-uploaded lecture and pulls
    the raw text out of it.
    - pdf/text files -> extract_text()
    - audio/video files -> transcribe() using Whisper

    Call this AFTER /upload, using the "id" it returned.
    """
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    lecture.status = "processing"
    db.commit()

    try:
        if lecture.file_type in ("pdf", "text", "image"):
            raw_text = extract_text(lecture.file_path, lecture.file_type)
        elif lecture.file_type in ("audio", "video"):
            raw_text = transcribe(lecture.file_path, lecture.file_type)
        else:
            raise ValueError(f"Unsupported file_type: {lecture.file_type}")

        lecture.raw_text = raw_text
        lecture.status = "extracted"
        db.commit()
        db.refresh(lecture)
        return lecture

    except Exception as e:
        lecture.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@app.post("/generate-notes/{lecture_id}", response_model=schemas.LectureResponse)
def generate_lecture_notes(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """
    Step 3 of the pipeline: takes the raw_text (already extracted/transcribed
    in Phase 2) and sends it to Groq to produce structured, well-organized
    lecture notes.

    Call this AFTER /process/{lecture_id}, using the same "id".
    """
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    if not lecture.raw_text or not lecture.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="This lecture has no extracted text yet. Run /process/{lecture_id} first.",
        )

    try:
        notes = generate_notes(lecture.raw_text)
        lecture.ai_notes = notes
        lecture.status = "completed"
        db.commit()
        db.refresh(lecture)
        return lecture

    except Exception as e:
        lecture.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=f"AI notes generation failed: {str(e)}")


@app.post("/generate-flashcards/{lecture_id}", response_model=schemas.LectureResponse)
def generate_lecture_flashcards(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Generates 8-12 flashcards from the lecture's AI notes."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")
    if not lecture.ai_notes or not lecture.ai_notes.strip():
        raise HTTPException(
            status_code=400,
            detail="This lecture has no notes yet. Run /generate-notes/{lecture_id} first.",
        )

    try:
        lecture.flashcards = generate_flashcards(lecture.ai_notes)
        db.commit()
        db.refresh(lecture)
        return lecture
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Flashcard generation failed: {str(e)}")


@app.post("/generate-quiz/{lecture_id}", response_model=schemas.LectureResponse)
def generate_lecture_quiz(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Generates a 6-question multiple-choice quiz from the lecture's AI notes."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")
    if not lecture.ai_notes or not lecture.ai_notes.strip():
        raise HTTPException(
            status_code=400,
            detail="This lecture has no notes yet. Run /generate-notes/{lecture_id} first.",
        )

    try:
        lecture.quiz = generate_quiz(lecture.ai_notes)
        db.commit()
        db.refresh(lecture)
        return lecture
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Quiz generation failed: {str(e)}")


@app.get("/lectures", response_model=list[schemas.LectureListItem])
def list_lectures(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Returns all lectures belonging to the logged-in user, most recent first."""
    return (
        db.query(models.Lecture)
        .filter(models.Lecture.user_id == current_user.id)
        .order_by(models.Lecture.id.desc())
        .all()
    )


@app.get("/lectures/{lecture_id}", response_model=schemas.LectureResponse)
def get_lecture(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Returns full details (including notes, once generated) for one lecture."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")
    return lecture


@app.patch("/lectures/{lecture_id}", response_model=schemas.LectureResponse)
def update_lecture(
    lecture_id: int,
    update: schemas.LectureUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Renames a lecture and/or updates its tags."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    if update.title is not None and update.title.strip():
        lecture.title = update.title.strip()
    if update.tags is not None:
        lecture.tags = update.tags.strip()
    if update.folder is not None:
        lecture.folder = update.folder.strip()

    db.commit()
    db.refresh(lecture)
    return lecture


@app.delete("/lectures/{lecture_id}")
def delete_lecture(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Deletes a lecture and its uploaded file from disk."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    if lecture.file_path and os.path.exists(lecture.file_path):
        try:
            os.remove(lecture.file_path)
        except OSError:
            pass  # file already gone or in use - not critical, DB record still gets removed

    db.delete(lecture)
    db.commit()
    return {"message": "Lecture deleted"}


@app.get("/users/me", response_model=schemas.UserResponse)
def get_current_user_profile(current_user: models.User = Depends(auth.get_current_user)):
    """Returns the logged-in user's profile info."""
    return current_user


@app.post("/lectures/{lecture_id}/quiz-attempts", response_model=schemas.QuizAttemptResponse)
def record_quiz_attempt(
    lecture_id: int,
    attempt: schemas.QuizAttemptCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Saves the result of a completed quiz attempt, for tracking progress over time."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    record = models.QuizAttempt(
        lecture_id=lecture_id,
        user_id=current_user.id,
        score=attempt.score,
        total=attempt.total,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@app.get("/lectures/{lecture_id}/quiz-attempts", response_model=list[schemas.QuizAttemptResponse])
def list_quiz_attempts(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Returns all past quiz attempts for a lecture, oldest first."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    return (
        db.query(models.QuizAttempt)
        .filter(models.QuizAttempt.lecture_id == lecture_id)
        .order_by(models.QuizAttempt.created_at.asc())
        .all()
    )


@app.post("/lectures/{lecture_id}/share", response_model=schemas.LectureResponse)
def share_lecture(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Generates (or returns the existing) public share link token for a lecture's notes."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    if not lecture.share_token:
        lecture.share_token = auth.generate_reset_token()
        db.commit()
        db.refresh(lecture)

    return lecture


@app.delete("/lectures/{lecture_id}/share", response_model=schemas.LectureResponse)
def unshare_lecture(
    lecture_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Revokes the public share link for a lecture."""
    lecture = db.query(models.Lecture).filter(models.Lecture.id == lecture_id).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="Lecture not found")
    if lecture.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This lecture belongs to another user")

    lecture.share_token = None
    db.commit()
    db.refresh(lecture)
    return lecture


@app.get("/public/lectures/{token}", response_model=schemas.PublicLectureResponse)
def get_public_lecture(token: str, db: Session = Depends(get_db)):
    """
    Publicly viewable (no login required) - returns just the title and notes
    for a lecture that has been shared via its share_token.
    """
    lecture = db.query(models.Lecture).filter(models.Lecture.share_token == token).first()
    if not lecture:
        raise HTTPException(status_code=404, detail="This share link is invalid or has been revoked.")
    return lecture


@app.patch("/users/me/password")
def change_password(
    payload: schemas.ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Changes the logged-in user's password (requires the current password)."""
    if not auth.verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    current_user.hashed_password = auth.hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully"}


@app.delete("/users/me")
def delete_account(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Deletes the logged-in user's account and all their lectures/files."""
    lectures = db.query(models.Lecture).filter(models.Lecture.user_id == current_user.id).all()
    for lecture in lectures:
        if lecture.file_path and os.path.exists(lecture.file_path):
            try:
                os.remove(lecture.file_path)
            except OSError:
                pass
        db.delete(lecture)

    db.delete(current_user)
    db.commit()
    return {"message": "Account deleted"}