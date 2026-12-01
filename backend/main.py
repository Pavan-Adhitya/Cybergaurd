from contextlib import asynccontextmanager
import re
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlmodel import Session, select

try:
    from database import QuizResult, ScanLog, create_db_and_tables, get_session
except ImportError:
    from .database import QuizResult, ScanLog, create_db_and_tables, get_session


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables on application startup."""
    create_db_and_tables()
    yield


app = FastAPI(title="PhishGuard API", lifespan=lifespan)

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# Allow Vite React dev server to talk to FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    message: str


class QuizSubmitRequest(BaseModel):
    score: int
    total: int


URGENT_WORDS = [
    "urgent",
    "immediately",
    "suspended",
    "locked",
    "verify now",
    "within 24 hours",
    "within 2 hours",
    "account closed",
    "act now",
]

SENSITIVE_WORDS = [
    "password",
    "pin",
    "otp",
    "cvv",
    "ssn",
    "bank account",
    "credit card",
    "login",
]

SUSPICIOUS_DOMAINS = ["bit.ly", "tinyurl.com", "t.co", "ngrok", "free-gift", "verify-"]


def score_message(text: str):
    lower = text.lower()
    score = 0
    reasons = []

    if any(word in lower for word in URGENT_WORDS):
        score += 2
        reasons.append("Uses urgent or threatening language to rush action (+2)")

    if any(word in lower for word in SENSITIVE_WORDS):
        score += 3
        reasons.append("Asks for passwords, OTPs, PINs, or account details (+3)")

    urls = re.findall(r"(https?://\S+|www\.\S+|\b[a-z0-9-]+\.(?:xyz|top|click|info|ru|tk)\b)", lower)
    if urls:
        score += 3
        reasons.append("Contains a link or uncommon web address (+3)")
        if any(bad in u for u in urls for bad in SUSPICIOUS_DOMAINS):
            score += 2
            reasons.append("Uses a shortener or lookalike/suspicious domain (+2)")

    if "http://" in lower:
        score += 1
        reasons.append("Uses unencrypted http:// instead of https:// (+1)")

    if score >= 6:
        risk_level = "High Risk"
        tip = "Do not click links or share OTPs/PINs. Open the official app or website directly."
    elif score >= 3:
        risk_level = "Suspicious"
        tip = "Pause and double-check the sender or URL through an official channel before replying."
    else:
        risk_level = "Safe"
        tip = "No obvious phishing red flags found, but always stay cautious with unexpected links."
        if not reasons:
            reasons.append("No common urgency, credential, or risky link patterns detected")

    return risk_level, score, reasons, tip


@app.get("/")
def read_root():
    return {
        "service": "PhishGuard API",
        "status": "running",
        "health": "/health",
        "docs": "/docs",
    }


@app.get("/health")
def health_check(session: Session = Depends(get_session)):
    try:
        session.exec(select(ScanLog.id).limit(1)).first()
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {exc}",
        ) from exc
    return {
        "status": "ok",
        "service": "PhishGuard API",
        "database": "connected",
    }


@app.post("/analyze")
def analyze_message(payload: AnalyzeRequest, session: Session = Depends(get_session)):
    text = payload.message.strip()
    if not text:
        return {
            "risk_level": "Safe",
            "score": 0,
            "reasons": ["Empty message"],
            "tip": "Paste an email, SMS, or link to scan it.",
        }

    risk_level, score, reasons, tip = score_message(text)
    log = ScanLog(
        message=text,
        risk_level=risk_level,
        score=score,
        reasons=" | ".join(reasons),
        tip=tip,
    )
    session.add(log)
    session.commit()
    session.refresh(log)

    return {
        "id": log.id,
        "risk_level": risk_level,
        "score": score,
        "reasons": reasons,
        "tip": tip,
    }


@app.get("/history")
def get_history(session: Session = Depends(get_session)):
    logs = session.exec(select(ScanLog).order_by(ScanLog.id.desc()).limit(15)).all()
    return logs


@app.post("/quiz")
def save_quiz(payload: QuizSubmitRequest, session: Session = Depends(get_session)):
    result = QuizResult(score=payload.score, total=payload.total)
    session.add(result)
    session.commit()
    session.refresh(result)
    return {"saved": True, "id": result.id, "score": result.score, "total": result.total}