import { useDispatch, useSelector } from 'react-redux'
import {
  CheckCircle,
  RefreshCw,
  ClipboardList,
  Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'

import FormField from './FormField'
import RiskAssessmentCard from './RiskAssessmentCard'
import { resetForm, commitComplaint } from '../features/complaintSlice'

/** Section divider with numbered badge */
function SectionHeader({ number, title }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <div className="w-6 h-6 rounded-md bg-blue-600 flex items-center justify-center flex-shrink-0">
        <span className="text-white text-[10px] font-bold">{number}</span>
      </div>
      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.12em]">
        {title}
      </span>
      <div className="flex-1 h-px bg-slate-200" />
    </div>
  )
}

/** Status badge — yellow for Pending, green for Ready */
function StatusBadge({ status }) {
  const isReady = status === 'Ready to Commit'
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all duration-500 ${
        isReady
          ? 'bg-green-50 text-green-700 border-green-300'
          : 'bg-amber-50 text-amber-700 border-amber-300'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${isReady ? 'bg-green-500' : 'bg-amber-500'} animate-pulse`}
      />
      {status}
    </span>
  )
}

/**
 * LeftFormPanel — The read-only QMS complaint form.
 * All fields are populated exclusively by the AI Copilot via Redux.
 */
function LeftFormPanel() {
  const dispatch = useDispatch()
  const { formState, status, isCommitting } = useSelector((s) => s.complaint)

  const handleCommit = async () => {
    const requiredFields = ['product_name', 'batch_number', 'complaint_description', 'severity']
    const missing = requiredFields.filter((f) => !formState[f])

    if (missing.length > 0) {
      toast.error('Please ask the AI Copilot to fill in key fields before committing.', {
        duration: 3500,
        style: { fontSize: '13px' },
      })
      return
    }

    const result = await dispatch(commitComplaint(formState))
    if (commitComplaint.fulfilled.match(result)) {
      toast.success(
        `✅ Complaint committed to QMS Logger\nID: ${result.payload.id?.slice(0, 8)}…`,
        { duration: 5000, style: { fontSize: '13px', whiteSpace: 'pre-line' } }
      )
    } else {
      toast.error(`Commit failed: ${result.payload}`, { duration: 4000 })
    }
  }

  const handleReset = () => {
    dispatch(resetForm())
    toast('Form reset.', { icon: '🔄', duration: 2000 })
  }

  return (
    <div className="flex flex-col w-[52%] min-w-0 bg-white rounded-2xl border border-slate-200 shadow-panel overflow-hidden">
      {/* ── Panel Header ─────────────────────────────────────────────────── */}
      <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ClipboardList size={18} className="text-blue-600" strokeWidth={2} />
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              Log Customer Complaint
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            API &amp; FDF Quality Assurance Module
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      {/* ── Scrollable Form Body ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

        {/* Section 1: Origin & Customer Details */}
        <section>
          <SectionHeader number="1" title="Origin & Customer Details" />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Complaint Source" value={formState.complaint_source} />
            <FormField label="Customer Name" value={formState.customer_name} />
          </div>
        </section>

        {/* Section 2: Product & Batch Identification */}
        <section>
          <SectionHeader number="2" title="Product & Batch Identification" />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Product Name" value={formState.product_name} />
            <FormField label="Product Strength / Grade" value={formState.product_strength} />
            <FormField label="Batch / Lot Number" value={formState.batch_number} />
            <FormField label="Affected Quantity" value={formState.affected_quantity} />
            <FormField label="Manufacturing Date" value={formState.manufacturing_date} />
            <FormField label="Expiry Date" value={formState.expiry_date} />
          </div>
        </section>

        {/* Section 3: Facility & Material Impact */}
        <section>
          <SectionHeader number="3" title="Facility & Material Impact" />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Originating Site" value={formState.originating_site} />
            <FormField label="Impacted Non-Product Materials" value={formState.impacted_npm} />
          </div>
        </section>

        {/* Section 4: Defect Analysis */}
        <section>
          <SectionHeader number="4" title="Defect Analysis" />
          <div className="grid grid-cols-2 gap-4 mb-4">
            <FormField
              label="Complaint Category"
              value={formState.complaint_category}
              colSpan="col-span-2"
            />
          </div>
          <FormField
            label="Formal Complaint Description"
            value={formState.complaint_description}
            type="textarea"
          />
        </section>

        {/* AI Risk Assessment */}
        <section>
          <RiskAssessmentCard
            severity={formState.severity}
            suggestedAction={formState.suggested_action}
            riskAssessment={formState.initial_risk_assessment}
          />
        </section>
      </div>

      {/* ── Footer Actions ───────────────────────────────────────────────── */}
      <div className="px-6 py-4 border-t border-slate-100 flex items-center gap-3 flex-shrink-0 bg-slate-50/60">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-600 text-sm font-medium hover:bg-slate-50 hover:border-slate-400 transition-all duration-150 active:scale-[0.98]"
        >
          <RefreshCw size={14} />
          Reset Form
        </button>

        <button
          onClick={handleCommit}
          disabled={isCommitting || status === 'Pending Triage'}
          className={`flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-[0.98]
            ${
              status === 'Ready to Commit' && !isCommitting
                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-200'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
        >
          {isCommitting ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Committing…
            </>
          ) : (
            <>
              <CheckCircle size={15} />
              Commit to QMS Logger
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default LeftFormPanel
