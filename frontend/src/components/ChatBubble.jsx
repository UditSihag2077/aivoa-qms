/**
 * ChatBubble — Renders a single message in the AIVOA Copilot conversation.
 *
 * Handles three visual states:
 *   • user     — right-aligned blue bubble
 *   • assistant — left-aligned white card with AI avatar + optional tool chip
 *   • loading  — animated typing indicator (when isProcessing)
 */

/** Small green chip showing which LangGraph tool was executed. */
function ToolChip({ toolName }) {
  const labels = {
    log_complaint_tool:      { icon: '⚙️', label: 'log_complaint' },
    edit_complaint_tool:     { icon: '✏️', label: 'edit_complaint' },
    extract_document_tool:   { icon: '📄', label: 'extract_document' },
  }
  const { icon, label } = labels[toolName] || { icon: '🔧', label: toolName }

  return (
    <div className="flex items-center gap-1.5 mt-2">
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-mono">
        {icon} {label}
      </span>
      <span className="text-[10px] text-slate-400 font-medium">tool executed</span>
    </div>
  )
}

/** Animated "AI is thinking" typing indicator. */
export function TypingIndicator() {
  return (
    <div className="flex gap-3 slide-up">
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full flex-shrink-0 mt-0.5 flex items-center justify-center"
           style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}>
        <span className="text-white text-[10px] font-bold">AI</span>
      </div>

      {/* Bubble */}
      <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-card">
        <div className="flex items-center gap-1.5 h-4">
          <span className="typing-dot w-2 h-2 rounded-full bg-slate-400 inline-block" />
          <span className="typing-dot w-2 h-2 rounded-full bg-slate-400 inline-block" />
          <span className="typing-dot w-2 h-2 rounded-full bg-slate-400 inline-block" />
        </div>
      </div>
    </div>
  )
}

/** Format an ISO timestamp to a short time string. */
function fmtTime(ts) {
  if (!ts) return ''
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function ChatBubble({ message }) {
  const { sender, text, toolExecuted, timestamp } = message

  if (sender === 'user') {
    return (
      <div className="flex justify-end slide-up">
        <div className="max-w-[82%]">
          <div className="bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed shadow-sm whitespace-pre-wrap">
            {text}
          </div>
          <p className="text-right text-[10px] text-slate-400 mt-1 pr-1">{fmtTime(timestamp)}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3 slide-up">
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-full flex-shrink-0 mt-0.5 flex items-center justify-center shadow-sm"
        style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
      >
        <span className="text-white text-[10px] font-bold">AI</span>
      </div>

      {/* Content */}
      <div className="max-w-[85%]">
        <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-slate-700 leading-relaxed shadow-card whitespace-pre-wrap">
          {text}
        </div>
        {toolExecuted && <ToolChip toolName={toolExecuted} />}
        <p className="text-[10px] text-slate-400 mt-1 pl-1">{fmtTime(timestamp)}</p>
      </div>
    </div>
  )
}

export default ChatBubble
