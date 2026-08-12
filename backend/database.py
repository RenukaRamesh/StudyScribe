from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# This creates a file called ai_notes.db in the backend folder
SQLALCHEMY_DATABASE_URL = "sqlite:///./ai_notes.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}  # needed only for SQLite
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """
    This function gives a database session to each API request
    and closes it automatically when the request is done.
    FastAPI will call this using 'Depends(get_db)'.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()