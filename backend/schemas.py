"""
schemas.py — Pydantic v2 schemas for request/response validation.
Covers FormState, ChatRequest/Response, CommitPayload, and ComplaintOut.
"""
import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


# ── Core QMS Form State ────────────────────────────────────────────────────────
class FormState(BaseModel):
    """Mirrors all 15 pharmaceutical QMS complaint fields."""

    # Section 1: Origin & Customer Details
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None

    # Section 2: Product & Batch Identification
    product_name: Optional[str] = None
    product_strength: Optional[str] = None
    batch_number: Optional[str] = None
    affected_quantity: Optional[str] = None
    manufacturing_date: Optional[str] = None
    expiry_date: Optional[str] = None

    # Section 3: Facility & Material Impact
    originating_site: Optional[str] = None
    impacted_npm: Optional[str] = None

    # Section 4: Defect Analysis
    complaint_category: Optional[str] = None
    complaint_description: Optional[str] = None

    # AI Risk Assessment
    severity: Optional[str] = None
    suggested_action: Optional[str] = None
    initial_risk_assessment: Optional[str] = None


# ── Copilot Chat ───────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    """A single message in the conversation history."""
    role: str       # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    """Payload sent to POST /api/copilot/chat."""
    messages: List[ChatMessage]
    current_form_state: dict = {}


class ChatResponse(BaseModel):
    """Response from the LangGraph agent."""
    reply: str
    tool_executed: Optional[str] = None
    updated_form_state: Optional[dict] = None


# ── DB Commit ─────────────────────────────────────────────────────────────────
class CommitPayload(BaseModel):
    """Payload sent to POST /api/complaints/commit."""
    form_state: FormState


# ── Complaint Read Model ───────────────────────────────────────────────────────
class ComplaintOut(BaseModel):
    """Full complaint record returned from the database."""
    id: uuid.UUID
    created_at: datetime
    committed_status: bool

    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    product_strength: Optional[str] = None
    batch_number: Optional[str] = None
    affected_quantity: Optional[str] = None
    manufacturing_date: Optional[str] = None
    expiry_date: Optional[str] = None
    originating_site: Optional[str] = None
    impacted_npm: Optional[str] = None
    complaint_category: Optional[str] = None
    complaint_description: Optional[str] = None
    severity: Optional[str] = None
    suggested_action: Optional[str] = None
    initial_risk_assessment: Optional[str] = None

    model_config = {"from_attributes": True}
