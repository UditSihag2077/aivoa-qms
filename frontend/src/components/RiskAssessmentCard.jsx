import { Eye } from 'lucide-react'

/**
 * RiskAssessmentCard — The "AI Copilot Risk Assessment" sub-card inside the left panel.
 * Displays severity (with color-coded badge), suggested action, and risk assessment text.
 */

const SEVERITY_CONFIG = {
  Critical: {
    bg: 'bg-red-50',
    border: 'border-red-300',
    badgeBg: 'bg-red-100',
    badgeText: 'text-red-700',
    badgeBorder: 'border-red-300',
    dot: 'bg-red-500',
    ring: 'ring-red-100',
    label: 'Critical',
  },
  Major: {
    bg: 'bg-amber-50',
    border: 'border-amber-300',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-700',
    badgeBorder: 'border-amber-300',
    dot: 'bg-amber-500',
    ring: 'ring-amber-100',
    label: 'Major',
  },
  Minor: {
    bg: 'bg-green-50',
    border: 'border-green-300',
    badgeBg: 'bg-green-100',
    badgeText: 'text-green-700',
    badgeBorder: 'border-green-300',
    dot: 'bg-green-500',
    ring: 'ring-green-100',
    label: 'Minor',
  },
}

const EMPTY_CONFIG = {
  bg: 'bg-slate-50',
  border: 'border-slate-200',
  badgeBg: 'bg-slate-100',
  badgeText: 'text-slate-500',
  badgeBorder: 'border-slate-200',
  dot: 'bg-slate-300',
  ring: 'ring-slate-100',
  label: null,
}

function RiskAssessmentCard({ severity, suggestedAction, riskAssessment }) {
  const cfg = SEVERITY_CONFIG[severity] || EMPTY_CONFIG

  return (
    <div className={`rounded-xl border-2 ${cfg.border} ${cfg.bg} p-4 space-y-4 transition-all duration-500`}>
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-blue-600 rounded-md flex items-center justify-center shadow-sm">
            <Eye size={12} className="text-white" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-semibold text-slate-700">AI Copilot Risk Assessment</span>
        </div>
        <span className="text-[10px] font-medium text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
          Groq · gemma2-9b-it
        </span>
      </div>

      {/* Severity + Suggested Action row */}
      <div className="grid grid-cols-2 gap-3">
        {/* Severity Badge */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
            Severity
          </label>
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 
              ${cfg.badgeBg} ${cfg.badgeBorder} transition-all duration-500`}
          >
            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${cfg.dot} ring-4 ${cfg.ring}`} />
            <span className={`text-sm font-bold ${cfg.badgeText}`}>
              {severity || <span className="text-slate-400 italic font-normal text-xs">Awaiting AI assessment…</span>}
            </span>
          </div>
        </div>

        {/* Suggested Action */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
            Suggested Action
          </label>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 min-h-[42px] text-sm text-slate-700 leading-snug">
            {suggestedAction || (
              <span className="text-slate-400 italic text-xs">Awaiting AI extraction…</span>
            )}
          </div>
        </div>
      </div>

      {/* Risk Assessment Text */}
      <div className="flex flex-col gap-1.5">
        <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
          Initial Risk Assessment
        </label>
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 min-h-[88px] text-sm text-slate-700 leading-relaxed">
          {riskAssessment || (
            <span className="text-slate-400 italic text-xs">Awaiting AI extraction…</span>
          )}
        </div>
      </div>
    </div>
  )
}

export default RiskAssessmentCard
