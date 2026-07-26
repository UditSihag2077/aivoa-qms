"""
agent.py — LangGraph StateGraph agent powering the AIVOA QMS Copilot.

Architecture:
  AgentState
      │
      ▼
  ┌─────────┐  tool_calls?  ┌──────────┐
  │  agent  │──────────────▶│  tools   │
  │ (LLM)  │◀──────────────│ToolNode  │
  └────┬────┘               └──────────┘
       │ no tool_calls
       ▼
      END

The agent node wraps ChatGroq(llama-3.3-70b-versatile) with three bound tools.
After graph invocation, `extract_result` scans ToolMessages to build
the updated FormState dict that is returned to the frontend.
"""
import json
import os
from typing import Annotated, TypedDict

from dotenv import load_dotenv
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition

from tools import extract_document_tool, edit_complaint_tool, log_complaint_tool

load_dotenv()

GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")


# ── Agent State ───────────────────────────────────────────────────────────────
class AgentState(TypedDict):
    """Mutable state threaded through the LangGraph graph."""
    messages: Annotated[list, add_messages]
    current_form_state: dict


# ── System Prompt ─────────────────────────────────────────────────────────────
_SYSTEM_PROMPT = """You are AIVOA Copilot — an expert AI Quality Management System (QMS) assistant \
specialising in API (Active Pharmaceutical Ingredient) and FDF (Finished Dosage Form) manufacturing \
quality assurance, operating under ICH Q10 and 21 CFR Part 211 regulatory frameworks.

Your mission is to help QA teams accurately log, analyse, and manage customer complaints with \
regulatory precision.

══════════════════════════════════════
TOOL USAGE — MANDATORY RULES
══════════════════════════════════════

▶ Call `log_complaint_tool` when:
  • The user pastes a raw complaint email, letter, verbal report, or any unstructured complaint text.
  • The user says "log this", "process this complaint", or provides complaint details in bulk.
  • Extract ALL 15 QMS fields from the text. Synthesise a formal `complaint_description`.
  • Use "Not Specified" only when a field is genuinely absent.

▶ Call `edit_complaint_tool` when:
  • The user says "change", "update", "correct", "sorry the [field] is", "please fix".
  • The user makes any correction to a previously logged complaint.
  • Pass a valid JSON string: '{"field_name": "new_value", ...}'
  • ONLY update fields explicitly mentioned — NEVER touch other fields.

▶ Call `extract_document_tool` when:
  • The message begins with "DOCUMENT_UPLOAD:" or mentions a file/document upload.
  • Extract all 15 QMS fields from the document content.

══════════════════════════════════════
SEVERITY CLASSIFICATION
══════════════════════════════════════
Critical : Foreign matter contamination, sterility failure, labeling mix-up, imminent \
patient safety risk → quarantine + urgent CAPA
Major    : Discoloration, specification failure, degradation, regulatory non-compliance → \
investigation + CAPA
Minor    : Cosmetic packaging defect, minor appearance variation → investigation + documentation

══════════════════════════════════════
QMS FIELD STANDARDS
══════════════════════════════════════
• complaint_source  : Pharmacy | Email | Distributor | Customer | Regulatory Authority | Hospital
• originating_site  : Manufacturing | Packaging | Warehouse | Third-Party CMO
• complaint_category: Use standard format e.g. "Product Defect – Discoloration", \
"Foreign Matter Contamination", "Packaging Defect – Damaged Seal"
• complaint_description: Formal 3-4 sentence QMS complaint description
• suggested_action  : Specific QA action, e.g. "Initiate CAPA, quarantine affected batch, \
issue replacement, and submit deviation report within 24 hours"

After every tool call, provide a brief (1–2 sentence) professional confirmation \
of what was logged or updated."""


# ── LLM + Tool Binding ────────────────────────────────────────────────────────
_TOOLS = [log_complaint_tool, edit_complaint_tool, extract_document_tool]

_llm = ChatGroq(model="llama-3.3-70b-versatile", groq_api_key=GROQ_API_KEY)
_llm_with_tools = _llm.bind_tools(_TOOLS)


# ── Graph Nodes ───────────────────────────────────────────────────────────────
def _call_model(state: AgentState) -> dict:
    """LLM reasoning node — decides whether to call a tool or generate a reply."""
    form_json = json.dumps(state.get("current_form_state") or {}, indent=2)
    system_content = (
        f"{_SYSTEM_PROMPT}\n\n"
        f"══════════════════════════════════════\n"
        f"CURRENT QMS FORM STATE (read-only context)\n"
        f"══════════════════════════════════════\n"
        f"```json\n{form_json}\n```\n"
        f"Use this to understand what fields are already populated before making edits."
    )
    messages = [SystemMessage(content=system_content)] + list(state["messages"])
    response = _llm_with_tools.invoke(messages)
    return {"messages": [response]}


_tool_node = ToolNode(_TOOLS)


# ── Graph Construction ────────────────────────────────────────────────────────
def _build_graph():
    graph = StateGraph(AgentState)
    graph.add_node("agent", _call_model)
    graph.add_node("tools", _tool_node)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", tools_condition)
    graph.add_edge("tools", "agent")
    return graph.compile()


_compiled_graph = _build_graph()


# ── Result Extraction ─────────────────────────────────────────────────────────
def _extract_result(result_state: dict, original_form_state: dict) -> dict:
    """
    Parse the completed graph state to extract:
      • updated_form_state  — merged form data from all ToolMessages
      • tool_executed       — name of the last tool that ran
      • reply               — final AI text response (no tool calls)
    """
    updated_form_state: dict = dict(original_form_state or {})
    tool_executed: str | None = None
    reply: str = ""

    for msg in result_state["messages"]:
        if isinstance(msg, ToolMessage):
            tool_executed = msg.name
            try:
                content: dict = json.loads(msg.content)
                action = content.get("action", "")
                if action in ("log_complaint", "extract_document"):
                    updated_form_state.update(content.get("form_data", {}))
                elif action == "edit_complaint":
                    updated_form_state.update(content.get("field_updates", {}))
            except (json.JSONDecodeError, KeyError, TypeError):
                pass

    # Final AI reply = last AIMessage that carries no pending tool calls
    for msg in reversed(result_state["messages"]):
        if isinstance(msg, AIMessage) and not getattr(msg, "tool_calls", []):
            reply = msg.content or ""
            break

    return {
        "reply": reply or "Your request has been processed and the QMS form has been updated.",
        "tool_executed": tool_executed,
        "updated_form_state": updated_form_state,
    }


# ── Public Interface ──────────────────────────────────────────────────────────
def run_agent(messages: list[dict], current_form_state: dict) -> dict:
    """
    Invoke the compiled LangGraph agent.

    Args:
        messages: List of {"role": "user"|"assistant", "content": str} dicts.
        current_form_state: Current QMS FormState dict from the frontend.

    Returns:
        Dict with keys: reply, tool_executed, updated_form_state.
    """
    # Convert plain dicts to LangChain message objects
    lc_messages = []
    for m in messages:
        if m["role"] == "user":
            lc_messages.append(HumanMessage(content=m["content"]))
        elif m["role"] == "assistant":
            lc_messages.append(AIMessage(content=m["content"]))

    initial_state: AgentState = {
        "messages": lc_messages,
        "current_form_state": current_form_state or {},
    }

    try:
        result = _compiled_graph.invoke(initial_state)
        return _extract_result(result, current_form_state)
    except Exception as exc:  # pragma: no cover
        return {
            "reply": (
                f"⚠️ Agent error: {exc}. "
                "Please verify your GROQ_API_KEY in backend/.env and try again."
            ),
            "tool_executed": None,
            "updated_form_state": current_form_state or {},
        }
