"""
tools.py — LangChain @tool definitions for the AIVOA QMS LangGraph agent.

Three tools:
  • log_complaint_tool    — Parse raw complaint text → structured FormState
  • edit_complaint_tool   — Surgically update specific QMS form fields
  • extract_document_tool — Extract QMS data from an uploaded document
"""
import json
from typing import Optional

from langchain_core.tools import tool
from pydantic import BaseModel


# ── 1. log_complaint_tool ─────────────────────────────────────────────────────
@tool
def log_complaint_tool(
    complaint_source: str,
    customer_name: str,
    product_name: str,
    product_strength: str,
    batch_number: str,
    affected_quantity: str,
    manufacturing_date: str,
    expiry_date: str,
    originating_site: str,
    impacted_npm: str,
    complaint_category: str,
    complaint_description: str,
    severity: str,
    suggested_action: str,
    initial_risk_assessment: str,
) -> str:
    """
    Parse and log a new customer complaint from unstructured text into the QMS system.

    Use this tool when the user provides raw complaint text such as an email,
    letter, verbal report, or pasted message that needs to be structured into the
    pharmaceutical QMS form.

    Extract ALL 15 fields using professional pharmaceutical QMS language.
    Synthesise a formal `complaint_description` even if the original text is informal.
    If a field is genuinely not mentioned, use "Not Specified".

    severity MUST be exactly one of: "Critical", "Major", or "Minor"
      - Critical : patient safety risk, contamination, sterility failure, labeling mix-up
      - Major    : product quality failure, discoloration, specification deviation, regulatory concern
      - Minor    : cosmetic/packaging defect, minor appearance variation
    """
    form_data = {
        "complaint_source": complaint_source,
        "customer_name": customer_name,
        "product_name": product_name,
        "product_strength": product_strength,
        "batch_number": batch_number,
        "affected_quantity": affected_quantity,
        "manufacturing_date": manufacturing_date,
        "expiry_date": expiry_date,
        "originating_site": originating_site,
        "impacted_npm": impacted_npm,
        "complaint_category": complaint_category,
        "complaint_description": complaint_description,
        "severity": severity,
        "suggested_action": suggested_action,
        "initial_risk_assessment": initial_risk_assessment,
    }
    return json.dumps(
        {
            "action": "log_complaint",
            "form_data": form_data,
            "success": True,
            "message": (
                f"Complaint from {customer_name!r} regarding {product_name!r} "
                f"(Batch: {batch_number}) has been logged. "
                f"Severity assessed as {severity!r}."
            ),
        }
    )


# ── 2. edit_complaint_tool ────────────────────────────────────────────────────
#
# FIX: Models such as llama-3.3-70b-versatile and gemma2-9b-it emit flat keys
# directly (e.g. {"batch_number": "BMX240602"}) rather than nesting everything
# inside a single "field_updates_json" wrapper string.  Defining a Pydantic
# args_schema with all 15 fields as top-level Optional[str] = None parameters
# matches the flat key structure the model actually produces, eliminating the
# schema validation error entirely.


class EditComplaintInput(BaseModel):
    """
    Pydantic schema for edit_complaint_tool.
    Every QMS form field is an optional top-level parameter so the LLM can pass
    only the fields it wants to update without any wrapper nesting.
    """
    complaint_source:        Optional[str] = None
    customer_name:           Optional[str] = None
    product_name:            Optional[str] = None
    product_strength:        Optional[str] = None
    batch_number:            Optional[str] = None
    affected_quantity:       Optional[str] = None
    manufacturing_date:      Optional[str] = None
    expiry_date:             Optional[str] = None
    originating_site:        Optional[str] = None
    impacted_npm:            Optional[str] = None
    complaint_category:      Optional[str] = None
    complaint_description:   Optional[str] = None
    severity:                Optional[str] = None
    suggested_action:        Optional[str] = None
    initial_risk_assessment: Optional[str] = None


@tool(args_schema=EditComplaintInput)
def edit_complaint_tool(
    complaint_source:        Optional[str] = None,
    customer_name:           Optional[str] = None,
    product_name:            Optional[str] = None,
    product_strength:        Optional[str] = None,
    batch_number:            Optional[str] = None,
    affected_quantity:       Optional[str] = None,
    manufacturing_date:      Optional[str] = None,
    expiry_date:             Optional[str] = None,
    originating_site:        Optional[str] = None,
    impacted_npm:            Optional[str] = None,
    complaint_category:      Optional[str] = None,
    complaint_description:   Optional[str] = None,
    severity:                Optional[str] = None,
    suggested_action:        Optional[str] = None,
    initial_risk_assessment: Optional[str] = None,
) -> str:
    """
    Surgically update one or more specific fields in the existing QMS complaint form.

    Use this tool when the user requests a correction or update to specific complaint
    details — e.g., "sorry the batch number is BMX240602", "please change affected
    quantity to 48 capsules", "update the originating site to Packaging".

    ONLY populate the fields the user explicitly mentioned; leave all others as null.
    NEVER modify any field that the user did not reference.

    Valid fields (pass only the ones to update):
        complaint_source, customer_name, product_name, product_strength, batch_number,
        affected_quantity, manufacturing_date, expiry_date, originating_site, impacted_npm,
        complaint_category, complaint_description, severity, suggested_action,
        initial_risk_assessment
    """
    # Build update dict from whichever args the LLM actually provided (non-None)
    candidates = {
        "complaint_source":        complaint_source,
        "customer_name":           customer_name,
        "product_name":            product_name,
        "product_strength":        product_strength,
        "batch_number":            batch_number,
        "affected_quantity":       affected_quantity,
        "manufacturing_date":      manufacturing_date,
        "expiry_date":             expiry_date,
        "originating_site":        originating_site,
        "impacted_npm":            impacted_npm,
        "complaint_category":      complaint_category,
        "complaint_description":   complaint_description,
        "severity":                severity,
        "suggested_action":        suggested_action,
        "initial_risk_assessment": initial_risk_assessment,
    }
    updates = {k: v for k, v in candidates.items() if v is not None}

    if not updates:
        return json.dumps(
            {
                "action": "edit_complaint",
                "field_updates": {},
                "success": False,
                "message": "No fields were provided to update.",
            }
        )

    fields_updated = list(updates.keys())
    return json.dumps(
        {
            "action": "edit_complaint",
            "field_updates": updates,
            "success": True,
            "message": f"Updated field(s): {', '.join(fields_updated)}.",
        }
    )


# ── 3. extract_document_tool ──────────────────────────────────────────────────
@tool
def extract_document_tool(
    complaint_source: str,
    customer_name: str,
    product_name: str,
    product_strength: str,
    batch_number: str,
    affected_quantity: str,
    manufacturing_date: str,
    expiry_date: str,
    originating_site: str,
    impacted_npm: str,
    complaint_category: str,
    complaint_description: str,
    severity: str,
    suggested_action: str,
    initial_risk_assessment: str,
    document_name: str = "uploaded_document",
) -> str:
    """
    Extract and structure QMS complaint data from an uploaded document
    (PDF, DOCX, TXT, EML) and populate the pharmaceutical complaint form.

    Use this tool when the user has uploaded a document or the message begins
    with "DOCUMENT_UPLOAD:" followed by document text.

    Parse all 15 QMS fields from the document content with professional
    pharmaceutical language. Use "Not Specified" for fields not found.

    severity MUST be exactly one of: "Critical", "Major", or "Minor"
      - Critical : patient safety risk, contamination, sterility failure, labeling mix-up
      - Major    : product quality failure, discoloration, specification deviation
      - Minor    : cosmetic/packaging defect, minor appearance variation
    """
    form_data = {
        "complaint_source": complaint_source,
        "customer_name": customer_name,
        "product_name": product_name,
        "product_strength": product_strength,
        "batch_number": batch_number,
        "affected_quantity": affected_quantity,
        "manufacturing_date": manufacturing_date,
        "expiry_date": expiry_date,
        "originating_site": originating_site,
        "impacted_npm": impacted_npm,
        "complaint_category": complaint_category,
        "complaint_description": complaint_description,
        "severity": severity,
        "suggested_action": suggested_action,
        "initial_risk_assessment": initial_risk_assessment,
    }
    return json.dumps(
        {
            "action": "extract_document",
            "form_data": form_data,
            "success": True,
            "message": (
                f"Document '{document_name}' processed successfully. "
                f"All QMS parameters extracted and the complaint form has been populated. "
                f"Severity assessed as {severity!r}."
            ),
        }
    )
