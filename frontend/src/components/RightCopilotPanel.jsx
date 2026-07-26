import { FileText, Send, Upload, X, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import { sendChatMessage, uploadDocument } from '../features/complaintSlice'
import ChatBubble, { TypingIndicator } from './ChatBubble'

const ACCEPTED_TYPES = ['.pdf', '.txt', '.eml', '.docx']
const MAX_SIZE_MB = 10

/**
 * RightCopilotPanel — The AIVOA AI Copilot chat interface.
 *
 * Features:
 *   • Drag-and-drop / click-to-browse file upload
 *   • Scrollable chat area with auto-scroll on new messages
 *   • Text input with Enter-to-send / Shift+Enter for newline
 *   • Tool execution chips rendered per AI message
 *   • "Powered by LangGraph" branding footer
 */
function RightCopilotPanel() {
  const dispatch = useDispatch()
  const { chatHistory, isProcessing, formState } = useSelector((s) => s.complaint)

  const [inputText, setInputText] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [uploadedFile, setUploadedFile] = useState(null)

  const chatEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const textareaRef = useRef(null)

  // Auto-scroll chat to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory, isProcessing])

  // ── Send text message ─────────────────────────────────────────────────────
  const handleSend = useCallback(() => {
    const text = inputText.trim()
    if (!text || isProcessing) return
    dispatch(sendChatMessage({ userMessage: text, chatHistory, formState }))
    setInputText('')
    textareaRef.current?.focus()
  }, [inputText, isProcessing, chatHistory, formState, dispatch])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // ── File handling ─────────────────────────────────────────────────────────
  const processFile = useCallback(
    (file) => {
      if (!file) return
      const ext = '.' + file.name.split('.').pop().toLowerCase()
      if (!ACCEPTED_TYPES.includes(ext)) {
        alert(`Unsupported file type. Please upload: ${ACCEPTED_TYPES.join(', ')}`)
        return
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        alert(`File too large. Maximum size is ${MAX_SIZE_MB} MB.`)
        return
      }
      setUploadedFile(file)
      dispatch(uploadDocument(file))
    },
    [dispatch]
  )

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files?.[0]
      if (file) processFile(file)
    },
    [processFile]
  )

  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true) }
  const handleDragLeave = () => setDragOver(false)
  const handleFileInput = (e) => { processFile(e.target.files?.[0]) }

  return (
    <div className="flex flex-col flex-1 min-w-0 rounded-2xl border border-slate-200 shadow-panel overflow-hidden bg-white">

      {/* ── Panel Header ───────────────────────────────────────────────────── */}
      <div
        className="px-6 py-4 flex items-center justify-between flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #1e40af 0%, #3730a3 60%, #4f46e5 100%)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
            <Zap size={16} className="text-white" fill="white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white leading-tight">AIVOA Copilot</h2>
            <p className="text-[10px] text-blue-200">AI Complaint Intake Assistant</p>
          </div>
        </div>
        <span className="text-[10px] font-bold text-blue-200 bg-white/15 border border-white/25 px-2.5 py-1 rounded-full tracking-widest">
          BETA
        </span>
      </div>

      {/* ── Upload Zone ────────────────────────────────────────────────────── */}
      <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex-shrink-0">
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-xl border-2 border-dashed px-5 py-4 text-center cursor-pointer transition-all duration-200 group
            ${dragOver
              ? 'border-blue-500 bg-blue-50 scale-[1.01]'
              : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
            }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            className="hidden"
            onChange={handleFileInput}
          />

          {uploadedFile && isProcessing ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-blue-600 font-medium">
                Processing {uploadedFile.name}…
              </span>
            </div>
          ) : uploadedFile && !isProcessing ? (
            <div className="flex items-center justify-center gap-2">
              <FileText size={15} className="text-green-600" />
              <span className="text-sm text-green-700 font-medium">{uploadedFile.name}</span>
              <button
                onClick={(e) => { e.stopPropagation(); setUploadedFile(null) }}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <X size={13} />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3">
              <Upload
                size={18}
                className={`transition-colors ${dragOver ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-500'}`}
              />
              <div>
                <p className={`text-sm font-medium transition-colors ${dragOver ? 'text-blue-700' : 'text-slate-600 group-hover:text-blue-600'}`}>
                  Drag & drop complaint document here
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  or{' '}
                  <span className="text-blue-500 underline underline-offset-2">click to browse</span>
                  {' '}· PDF, TXT, EML · Max {MAX_SIZE_MB}MB
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Chat Messages ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-0">
        {chatHistory.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}
        {isProcessing && <TypingIndicator />}
        <div ref={chatEndRef} />
      </div>

      {/* ── Input Area ─────────────────────────────────────────────────────── */}
      <div className="px-5 pb-4 pt-3 border-t border-slate-100 flex-shrink-0">
        <div className={`flex items-end gap-2.5 rounded-xl border bg-white px-4 py-3 transition-all duration-150
          ${isProcessing ? 'border-slate-200' : 'border-slate-300 focus-within:border-blue-400 focus-within:shadow-sm focus-within:shadow-blue-100'}`}
        >
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isProcessing}
            placeholder={
              isProcessing
                ? 'AI is processing your request…'
                : 'Paste a complaint email or type a correction… (Enter to send)'
            }
            rows={1}
            style={{ resize: 'none', overflow: 'hidden' }}
            onInput={(e) => {
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
            }}
            className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none leading-relaxed disabled:opacity-50"
          />

          <button
            onClick={handleSend}
            disabled={!inputText.trim() || isProcessing}
            className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-95
              ${inputText.trim() && !isProcessing
                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
          >
            {isProcessing ? (
              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send size={15} strokeWidth={2.5} />
            )}
          </button>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-2.5 px-1">
          <p className="text-[10px] text-slate-400">
            All AI responses may contain errors. Please verify information.
          </p>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm flex items-center justify-center"
                 style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}>
              <Zap size={7} className="text-white" fill="white" />
            </div>
            <span className="text-[10px] font-semibold text-slate-500">
              Powered by LangGraph
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RightCopilotPanel
