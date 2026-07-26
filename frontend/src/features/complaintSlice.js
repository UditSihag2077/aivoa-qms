import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API_BASE = ''  // Uses Vite proxy → http://localhost:8000

// ── Initial Form State ────────────────────────────────────────────────────────
const EMPTY_FORM = {
  complaint_source: '',
  customer_name: '',
  product_name: '',
  product_strength: '',
  batch_number: '',
  affected_quantity: '',
  manufacturing_date: '',
  expiry_date: '',
  originating_site: '',
  impacted_npm: '',
  complaint_category: '',
  complaint_description: '',
  severity: '',
  suggested_action: '',
  initial_risk_assessment: '',
}

// ── Thunks ────────────────────────────────────────────────────────────────────

/** Send a text message to the AI Copilot and update the form with the result. */
export const sendChatMessage = createAsyncThunk(
  'complaint/sendChatMessage',
  async ({ userMessage, chatHistory, formState }, { rejectWithValue }) => {
    try {
      // Build conversation history for the API (exclude system/welcome messages)
      const messages = [
        ...chatHistory
          .filter((m) => m.sender === 'user' || m.sender === 'assistant')
          .map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        { role: 'user', content: userMessage },
      ]

      const { data } = await axios.post(`${API_BASE}/api/copilot/chat`, {
        messages,
        current_form_state: formState,
      })
      return data
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.detail || err.message || 'Chat request failed'
      )
    }
  }
)

/** Upload a document file to the Copilot for automated extraction. */
export const uploadDocument = createAsyncThunk(
  'complaint/uploadDocument',
  async (file, { rejectWithValue }) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      const { data } = await axios.post(`${API_BASE}/api/copilot/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return { data, fileName: file.name }
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.detail || err.message || 'Upload failed'
      )
    }
  }
)

/** Persist the final QMS complaint to the PostgreSQL database. */
export const commitComplaint = createAsyncThunk(
  'complaint/commitComplaint',
  async (formState, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`${API_BASE}/api/complaints/commit`, {
        form_state: formState,
      })
      return data
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.detail || err.message || 'Commit failed'
      )
    }
  }
)

// ── Helpers ───────────────────────────────────────────────────────────────────
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

const isFormMeaningful = (formState) =>
  formState && Object.values(formState).some((v) => v && v.trim() !== '')

// ── Slice ─────────────────────────────────────────────────────────────────────
const complaintSlice = createSlice({
  name: 'complaint',
  initialState: {
    formState: { ...EMPTY_FORM },
    status: 'Pending Triage',          // "Pending Triage" | "Ready to Commit"
    chatHistory: [
      {
        id: 'welcome',
        sender: 'assistant',
        text: 'Welcome to AIVOA Copilot. I am your AI-powered QMS assistant specialising in API & FDF pharmaceutical quality assurance.\n\nPaste a raw complaint email into the chat, or upload a document above to begin automated QMS form population.',
        toolExecuted: null,
        timestamp: new Date().toISOString(),
      },
    ],
    isProcessing: false,
    isCommitting: false,
    lastCommitId: null,
    lastError: null,
  },

  reducers: {
    /** Direct form field update (for edge-case manual patching). */
    updateFormState(state, action) {
      state.formState = { ...state.formState, ...action.payload }
    },
    setStatus(state, action) {
      state.status = action.payload
    },
    /** Reset form back to empty and status back to Pending Triage. */
    resetForm(state) {
      state.formState = { ...EMPTY_FORM }
      state.status = 'Pending Triage'
      state.lastCommitId = null
      state.lastError = null
      state.chatHistory.push({
        id: makeId(),
        sender: 'assistant',
        text: 'Form has been reset. Ready to log a new complaint.',
        toolExecuted: null,
        timestamp: new Date().toISOString(),
      })
    },
    clearError(state) {
      state.lastError = null
    },
  },

  extraReducers: (builder) => {
    // ── sendChatMessage ───────────────────────────────────────────────────────
    builder
      .addCase(sendChatMessage.pending, (state, action) => {
        state.isProcessing = true
        state.lastError = null
        state.chatHistory.push({
          id: makeId(),
          sender: 'user',
          text: action.meta.arg.userMessage,
          toolExecuted: null,
          timestamp: new Date().toISOString(),
        })
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.isProcessing = false
        const { reply, tool_executed, updated_form_state } = action.payload

        // Merge updated form state
        if (updated_form_state) {
          state.formState = { ...state.formState, ...updated_form_state }
        }

        // Promote status when a tool populated the form
        if (tool_executed && isFormMeaningful(updated_form_state)) {
          state.status = 'Ready to Commit'
        }

        state.chatHistory.push({
          id: makeId(),
          sender: 'assistant',
          text: reply || 'Request processed.',
          toolExecuted: tool_executed || null,
          timestamp: new Date().toISOString(),
        })
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.isProcessing = false
        state.lastError = action.payload
        state.chatHistory.push({
          id: makeId(),
          sender: 'assistant',
          text: `⚠️ Error: ${action.payload}. Please check your backend connection.`,
          toolExecuted: null,
          timestamp: new Date().toISOString(),
        })
      })

    // ── uploadDocument ────────────────────────────────────────────────────────
    builder
      .addCase(uploadDocument.pending, (state, action) => {
        state.isProcessing = true
        state.lastError = null
        state.chatHistory.push({
          id: makeId(),
          sender: 'user',
          text: `📄 Uploading document: ${action.meta.arg.name}`,
          toolExecuted: null,
          timestamp: new Date().toISOString(),
        })
      })
      .addCase(uploadDocument.fulfilled, (state, action) => {
        state.isProcessing = false
        const { data } = action.payload
        const { reply, tool_executed, updated_form_state } = data

        if (updated_form_state) {
          state.formState = { ...state.formState, ...updated_form_state }
        }
        if (tool_executed && isFormMeaningful(updated_form_state)) {
          state.status = 'Ready to Commit'
        }

        state.chatHistory.push({
          id: makeId(),
          sender: 'assistant',
          text: reply || 'Document processed.',
          toolExecuted: tool_executed || null,
          timestamp: new Date().toISOString(),
        })
      })
      .addCase(uploadDocument.rejected, (state, action) => {
        state.isProcessing = false
        state.lastError = action.payload
        state.chatHistory.push({
          id: makeId(),
          sender: 'assistant',
          text: `⚠️ Upload error: ${action.payload}`,
          toolExecuted: null,
          timestamp: new Date().toISOString(),
        })
      })

    // ── commitComplaint ───────────────────────────────────────────────────────
    builder
      .addCase(commitComplaint.pending, (state) => {
        state.isCommitting = true
        state.lastError = null
      })
      .addCase(commitComplaint.fulfilled, (state, action) => {
        state.isCommitting = false
        state.lastCommitId = action.payload.id
      })
      .addCase(commitComplaint.rejected, (state, action) => {
        state.isCommitting = false
        state.lastError = action.payload
      })
  },
})

export const { updateFormState, setStatus, resetForm, clearError } = complaintSlice.actions
export default complaintSlice.reducer
