from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from sqlmodel import Field, SQLModel, create_engine, Session


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp required by SQLModel."""
    return datetime.now(timezone.utc)


class ScanLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    message: str
    risk_level: str
    score: int
    reasons: str
    tip: str
    created_at: datetime = Field(default_factory=utc_now)


class QuizResult(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    score: int
    total: int
    created_at: datetime = Field(default_factory=utc_now)


BASE_DIR = Path(__file__).resolve().parent
sqlite_file_name = BASE_DIR / "phish_guard.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"
engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})


def create_db_and_tables():
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session