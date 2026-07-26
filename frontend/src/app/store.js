import { configureStore } from '@reduxjs/toolkit'
import complaintReducer from '../features/complaintSlice'

/**
 * Redux store — single source of truth for all QMS state:
 *   • formState     — all 15 complaint fields
 *   • status        — "Pending Triage" | "Ready to Commit"
 *   • chatHistory   — AI copilot conversation messages
 *   • isProcessing  — agent is running
 *   • isCommitting  — DB write in flight
 */
export const store = configureStore({
  reducer: {
    complaint: complaintReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types that may carry non-serializable data
        ignoredActions: ['complaint/sendChatMessage/fulfilled'],
      },
    }),
})

export default store
