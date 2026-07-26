import { useEffect, useRef, useState } from 'react'

/**
 * FormField — A read-only QMS form input that flashes a blue highlight
 * whenever its `value` changes (populated by the AI Copilot).
 *
 * Props:
 *   label      — field label string
 *   value      — current field value from Redux
 *   type       — "text" | "textarea"
 *   colSpan    — optional "col-span-2" for full-width fields
 */
function FormField({ label, value, type = 'text', colSpan = '' }) {
  const [highlighted, setHighlighted] = useState(false)
  const prevRef = useRef(value)
  const timerRef = useRef(null)

  useEffect(() => {
    // Flash animation when a non-empty value arrives or changes
    if (value && value !== prevRef.current) {
      clearTimeout(timerRef.current)
      setHighlighted(true)
      timerRef.current = setTimeout(() => setHighlighted(false), 1800)
    }
    prevRef.current = value
    return () => clearTimeout(timerRef.current)
  }, [value])

  const isEmpty = !value || value.trim() === ''

  const inputClasses = [
    'w-full rounded-lg border px-3 py-2.5 text-sm outline-none cursor-default',
    'transition-all duration-500',
    highlighted
      ? 'border-blue-400 bg-blue-50 shadow-sm shadow-blue-100'
      : 'border-slate-200 bg-slate-50',
    isEmpty ? 'text-slate-400 italic' : 'text-slate-800',
    highlighted ? 'field-updated' : '',
  ].join(' ')

  return (
    <div className={`flex flex-col gap-1.5 ${colSpan}`}>
      <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
        {label}
      </label>

      {type === 'textarea' ? (
        <textarea
          readOnly
          value={value || ''}
          placeholder="Awaiting AI extraction..."
          rows={3}
          className={`${inputClasses} resize-none leading-relaxed`}
        />
      ) : (
        <input
          readOnly
          type="text"
          value={value || ''}
          placeholder="Awaiting AI extraction..."
          className={inputClasses}
        />
      )}
    </div>
  )
}

export default FormField
