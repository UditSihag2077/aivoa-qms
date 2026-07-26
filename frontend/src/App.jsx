import { Activity } from 'lucide-react'
import LeftFormPanel from './components/LeftFormPanel'
import RightCopilotPanel from './components/RightCopilotPanel'

/**
 * App — Root layout component.
 *
 * Layout:
 *   ┌─────────────────────────────────────────────────────┐
 *   │                   Global Header                      │
 *   ├─────────────────────┬───────────────────────────────┤
 *   │   LeftFormPanel     │    RightCopilotPanel          │
 *   │  (52% / read-only   │   (48% / AI chat)             │
 *   │   QMS form)         │                               │
 *   └─────────────────────┴───────────────────────────────┘
 */
function App() {
  return (
    <div className="flex flex-col h-screen bg-slate-100 overflow-hidden">

      {/* ── Global Header ─────────────────────────────────────────────────── */}
      <header className="flex-shrink-0 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between z-10 shadow-sm">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm"
            style={{ background: 'linear-gradient(135deg, #1e40af, #4f46e5)' }}
          >
            <span className="text-white font-black text-sm tracking-tight">A</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-black text-slate-900 text-base tracking-tight">AIVOA</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500 text-sm font-medium">
              Customer Complaint Management System
            </span>
          </div>
        </div>

        {/* Right meta */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <span className="w-2 h-2 bg-green-400 rounded-full shadow shadow-green-200 animate-pulse" />
            All Systems Operational
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg">
            <Activity size={11} className="text-blue-500" />
            QMS v1.0.0
          </div>
        </div>
      </header>

      {/* ── Two-Panel Main Content ────────────────────────────────────────── */}
      <main className="flex flex-1 min-h-0 gap-4 p-4">
        <LeftFormPanel />
        <RightCopilotPanel />
      </main>
    </div>
  )
}

export default App
