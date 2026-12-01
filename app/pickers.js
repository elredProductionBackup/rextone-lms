'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'

// Local Date <-> 'YYYY-MM-DD' (no timezone shift).
export const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const dateLabel = (s, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  fromISO(s).toLocaleDateString('en-IN', opts)

export const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" />
  </svg>
)

// Shared calendar look: Monday start, weekends muted, holidays red with a dot.
export function Calendar({ holidays = [], ...props }) {
  return (
    <DayPicker
      weekStartsOn={1}
      showOutsideDays
      modifiers={{ holiday: holidays.map(fromISO), weekend: { dayOfWeek: [0, 6] } }}
      modifiersClassNames={{ holiday: 'is-holiday', weekend: 'is-weekend' }}
      {...props}
    />
  )
}

// Button that opens a calendar popover. Submits its value through a hidden input named `name`.
// navigate: instead of a form field, go to ?<name>=<date> on pick (used for page date filters).
export function DateField({ name, defaultValue = '', holidays, placeholder = 'Pick a date', navigate, align = 'left', label }) {
  const [value, setValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const pick = (d) => {
    if (!d) return
    const iso = toISO(d)
    setValue(iso)
    setOpen(false)
    if (navigate) router.push(`?${name}=${iso}`)
  }

  return (
    <div className="datefield" ref={ref} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      {!navigate && <input type="hidden" name={name} value={value} />}
      <button type="button" className="date-btn" aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)}>
        <CalendarIcon />
        <span className={value ? '' : 'placeholder'}>{value ? dateLabel(value) : placeholder}</span>
      </button>
      {open && (
        <div className={`popover ${align}`} role="dialog" aria-label={label || 'Choose date'}>
          <Calendar mode="single" holidays={holidays} selected={value ? fromISO(value) : undefined}
            defaultMonth={value ? fromISO(value) : undefined} onSelect={pick} autoFocus />
        </div>
      )}
    </div>
  )
}
