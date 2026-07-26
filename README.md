# AIVOA — AI-Powered Customer Complaint Management System
> **Assessment Submission for AIVOA**  
> **Developed by:** [Your Name]  
> **Stack:** React, FastAPI, LangGraph, Groq (Llama 3.3), PostgreSQL

### Pharmaceutical QMS Module · API & FDF Manufacturing

A full-stack QMS application powered by LangGraph + Groq (`gemma2-9b-it`) that intelligently
parses unstructured pharmaceutical complaint text, populates a structured form, and persists
records to PostgreSQL.

---

## Architecture

```
aivoa/
├── backend/                   # Python FastAPI + LangGraph
│   ├── main.py                # FastAPI app & API routes
│   ├── database.py            # SQLAlchemy engine & session
│   ├── models.py              # Complaint ORM model (15 fields + UUID + timestamps)
│   ├── schemas.py             # Pydantic v2 schemas
│   ├── tools.py               # LangChain @tool definitions (3 tools)
│   ├── agent.py               # LangGraph StateGraph agent
│   ├── requirements.txt
│   └── .env                   # ← fill in GROQ_API_KEY + DATABASE_URL
│
├── frontend/                  # React + Vite + Tailwind + Redux Toolkit
│   ├── src/
│   │   ├── app/store.js
│   │   ├── features/complaintSlice.js
│   │   ├── components/
│   │   │   ├── LeftFormPanel.jsx      # Read-only QMS form
│   │   │   ├── RightCopilotPanel.jsx  # AI Copilot chat
│   │   │   ├── FormField.jsx          # Animated read-only field
│   │   │   ├── RiskAssessmentCard.jsx # Severity badge + risk text
│   │   │   └── ChatBubble.jsx         # Chat messages + tool chips
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── DEMO_PROMPTS.txt           # Two realistic complaint prompts for demo
```

---

## Quick Start

### Prerequisites
- Python 3.10+, Conda (miniconda)
- Node.js 18+
- PostgreSQL 14+
- A [Groq API key](https://console.groq.com)

---

### 1. Configure Environment

```bash
# Fill in your keys
nano backend/.env
```

```env
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
DATABASE_URL=postgresql://postgres:password@localhost:5432/aivoa_qms
```

Create the database:
```sql
CREATE DATABASE aivoa_qms;
```

---

### 2. Start the Backend

```bash
cd backend

# Install dependencies (one time)
conda run -n base python -m pip install -r requirements.txt

# Start FastAPI
conda run -n base uvicorn main:app --reload --port 8000
```

Backend runs at: http://localhost:8000
Swagger docs at: http://localhost:8000/docs

---

### 3. Start the Frontend

```bash
cd frontend
npm run dev
```

Frontend runs at: http://localhost:5173

---

## Demo Walkthrough

See `DEMO_PROMPTS.txt` for two realistic complaint emails to paste into the Copilot.

### Step 1 — Log FDF Complaint
Paste **Demo Prompt 1** (Amoxicillin Capsules) into the chat.
→ `log_complaint_tool` fires, all 15 form fields populate, status changes to "Ready to Commit".

### Step 2 — Edit a Field
Type the correction message from `DEMO_PROMPTS.txt`.
→ `edit_complaint_tool` fires, only the corrected fields update surgically.

### Step 3 — Upload a Document
Save Demo Prompt 2 as a `.txt` file, drag it into the upload zone.
→ `extract_document_tool` fires, API complaint is extracted and logged.

### Step 4 — Commit to Database
Click **"Commit to QMS Logger"** → record persists to PostgreSQL → toast notification shows UUID.

---

## AI Tool Architecture

| Tool | Trigger | Action |
|---|---|---|
| `log_complaint_tool` | Raw complaint text pasted | Parses all 15 QMS fields, performs risk assessment |
| `edit_complaint_tool` | Correction / update message | Surgically updates only mentioned fields |
| `extract_document_tool` | Document uploaded | Extracts from file content, populates form |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Liveness probe |
| POST | `/api/copilot/chat` | LangGraph agent chat |
| POST | `/api/copilot/upload` | Document upload + extraction |
| POST | `/api/complaints/commit` | Persist to PostgreSQL |
| GET | `/api/complaints` | List all complaints |
