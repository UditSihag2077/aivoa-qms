"""
main.py — FastAPI application entry point for the AIVOA QMS API.

Endpoints:
  GET  /health                  — liveness probe
  POST /api/copilot/chat        — LangGraph agent chat
  POST /api/copilot/upload      — document upload + extraction
  POST /api/complaints/commit   — persist complaint to PostgreSQL
  GET  /api/complaints          — list all committed complaints
"""
import io

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from agent import run_agent
from database import Base, engine, get_db
from models import Complaint
from schemas import ChatRequest, ChatResponse, CommitPayload, ComplaintOut

# ── Database Bootstrap ────────────────────────────────────────────────────────
try:
    Base.metadata.create_all(bind=engine)
    print("✅  PostgreSQL tables created / verified.")
except Exception as _db_err:
    print(
        f"⚠️   Database unreachable ({_db_err}). "
        "Running without DB persistence — /api/complaints/commit will fail."
    )

# ── FastAPI App ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="AIVOA QMS API",
    description=(
        "AI-Powered Customer Complaint Management System "
        "for API & FDF Pharmaceutical Manufacturing QMS"
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite default
        "http://localhost:3000",   # CRA default
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/health", tags=["System"])
def health() -> dict:
    return {"status": "ok", "service": "AIVOA QMS API", "version": "1.0.0"}


# ── Copilot Chat ──────────────────────────────────────────────────────────────
@app.post("/api/copilot/chat", response_model=ChatResponse, tags=["Copilot"])
def chat(request: ChatRequest) -> ChatResponse:
    """
    Invoke the LangGraph agent with the current chat history and form state.
    Returns the agent's reply, the tool that was executed (if any), and the
    updated QMS form state.
    """
    messages = [{"role": m.role, "content": m.content} for m in request.messages]
    result = run_agent(messages, request.current_form_state)
    return ChatResponse(
        reply=result["reply"],
        tool_executed=result["tool_executed"],
        updated_form_state=result["updated_form_state"],
    )


# ── Document Upload & Extraction ──────────────────────────────────────────────
@app.post("/api/copilot/upload", response_model=ChatResponse, tags=["Copilot"])
async def upload_document(file: UploadFile = File(...)) -> ChatResponse:
    """
    Accept a file upload (PDF, TXT, EML), extract its text content,
    and run it through the LangGraph agent to populate the QMS form.
    """
    raw: bytes = await file.read()
    filename: str = file.filename or "document"

    # ── Text Extraction ──────────────────────────────────────────────────────
    text_content = ""
    if filename.lower().endswith(".pdf"):
        try:
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(raw))
            text_content = "\n".join(
                page.extract_text() or "" for page in reader.pages
            )
        except Exception:
            text_content = raw.decode("utf-8", errors="ignore")
    else:
        text_content = raw.decode("utf-8", errors="ignore")

    if not text_content.strip():
        return ChatResponse(
            reply=(
                "The uploaded document appears to be empty or unreadable. "
                "Please try uploading a TXT or PDF file with complaint content."
            ),
            tool_executed=None,
            updated_form_state={},
        )

    # Truncate to avoid token limits; 3000 chars covers most complaint documents
    message_content = (
        f"DOCUMENT_UPLOAD: {filename}\n\nDocument Content:\n{text_content[:3000]}"
    )
    result = run_agent(
        [{"role": "user", "content": message_content}], {}
    )
    return ChatResponse(
        reply=result["reply"],
        tool_executed=result["tool_executed"],
        updated_form_state=result["updated_form_state"],
    )


# ── Commit Complaint to DB ────────────────────────────────────────────────────
@app.post("/api/complaints/commit", response_model=ComplaintOut, tags=["Complaints"])
def commit_complaint(
    payload: CommitPayload, db: Session = Depends(get_db)
) -> ComplaintOut:
    """
    Persist a completed QMS complaint form to PostgreSQL.
    Returns the newly created Complaint record including its UUID.
    """
    fs = payload.form_state
    complaint = Complaint(
        complaint_source=fs.complaint_source,
        customer_name=fs.customer_name,
        product_name=fs.product_name,
        product_strength=fs.product_strength,
        batch_number=fs.batch_number,
        affected_quantity=fs.affected_quantity,
        manufacturing_date=fs.manufacturing_date,
        expiry_date=fs.expiry_date,
        originating_site=fs.originating_site,
        impacted_npm=fs.impacted_npm,
        complaint_category=fs.complaint_category,
        complaint_description=fs.complaint_description,
        severity=fs.severity,
        suggested_action=fs.suggested_action,
        initial_risk_assessment=fs.initial_risk_assessment,
        committed_status=True,
    )
    db.add(complaint)
    try:
        db.commit()
        db.refresh(complaint)
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database commit failed: {exc}")
    return complaint


# ── List All Complaints ───────────────────────────────────────────────────────
@app.get("/api/complaints", response_model=list[ComplaintOut], tags=["Complaints"])
def list_complaints(db: Session = Depends(get_db)) -> list[ComplaintOut]:
    """Return all committed complaints ordered by most recent first."""
    return (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .all()
    )
