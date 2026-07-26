"""
models.py — SQLAlchemy ORM model for the QMS Complaint table.
Stores 15 QMS fields + id (UUID), created_at, and committed_status.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID

from database import Base


class Complaint(Base):
    """Represents a committed pharmaceutical customer complaint in the QMS."""

    __tablename__ = "complaints"

    # ── Primary Key & Metadata ────────────────────────────────────────────────
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    committed_status = Column(Boolean, default=True, nullable=False)

    # ── Section 1: Origin & Customer Details ──────────────────────────────────
    complaint_source = Column(String(255), nullable=True)   # Pharmacy, Email, Distributor …
    customer_name = Column(String(255), nullable=True)       # Apollo Pharmacy, ABC Formulations …

    # ── Section 2: Product & Batch Identification ─────────────────────────────
    product_name = Column(String(255), nullable=True)        # Amoxicillin Capsules …
    product_strength = Column(String(255), nullable=True)    # 500 mg, IP/BP grade …
    batch_number = Column(String(255), nullable=True)        # AMX240602, MFH260712A …
    affected_quantity = Column(String(255), nullable=True)   # 12 capsules, 50 kg (2 HDPE Drums) …
    manufacturing_date = Column(String(255), nullable=True)  # March 2026 …
    expiry_date = Column(String(255), nullable=True)         # February 2028, Not Provided …

    # ── Section 3: Facility & Material Impact ────────────────────────────────
    originating_site = Column(String(255), nullable=True)    # Manufacturing, Packaging …
    impacted_npm = Column(Text, nullable=True)               # Primary Packaging (Bottle), HDPE Drum …

    # ── Section 4: Defect Analysis ───────────────────────────────────────────
    complaint_category = Column(String(255), nullable=True)  # Product Defect – Discoloration …
    complaint_description = Column(Text, nullable=True)      # Formal QMS synthesized description

    # ── AI Copilot Risk Assessment ────────────────────────────────────────────
    severity = Column(String(50), nullable=True)             # Critical | Major | Minor
    suggested_action = Column(Text, nullable=True)           # QA recommended actions
    initial_risk_assessment = Column(Text, nullable=True)    # Detailed AI risk explanation
