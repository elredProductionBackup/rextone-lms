'use client'

import { forwardRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'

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

// Shared calendar setup: Monday start, holidays ([{ d: 'YYYY-MM-DD', name }]) marked with their name on hover.
export const calendarProps = (holidays = []) => ({
  calendarStartDay: 1,
  holidays: holidays.map((h) => ({ date: h.d, holidayName: h.name })), // library wants 'YYYY-MM-DD' strings
})

// The button shown in place of a text input; react-datepicker passes value/onClick.
const Trigger = forwardRef(function Trigger({ value, onClick, placeholder, label }, ref) {
  return (
    <button type="button" ref={ref} className="date-btn" onClick={onClick} aria-label={label}>
      <CalendarIcon />
      <span className={value ? '' : 'placeholder'}>{value || placeholder}</span>
    </button>
  )
})

// Date button with a calendar popup. Submits through a hidden input named `name`.
// Uncontrolled by default; pass value + onChange ('YYYY-MM-DD') to control it.
// navigate: instead of a form field, go to ?<name>=<date> on pick (used for page date filters).
// Other props (selectsStart, minDate, ...) go straight to react-datepicker.
export function DateField({ name, form, value: controlled, onChange, defaultValue = '', holidays, placeholder = 'Pick a date', navigate, align = 'left', label, dateFormat = 'EEE, d MMM yyyy', ...rest }) {
  const [own, setOwn] = useState(defaultValue)
  const value = controlled ?? own
  const router = useRouter()

  const pick = (d) => {
    if (!d) return
    const iso = toISO(d)
    setOwn(iso)
    onChange?.(iso)
    if (navigate) router.push(`?${name}=${iso}`)
  }

  return (
    <div className="datefield">
      {!navigate && <input type="hidden" name={name} value={value} form={form} />}
      <DatePicker
        selected={value ? fromISO(value) : null}
        onChange={pick}
        dateFormat={dateFormat}
        placeholderText={placeholder}
        customInput={<Trigger label={label} />}
        popperPlacement={align === 'right' ? 'bottom-end' : 'bottom-start'}
        showPopperArrow={false}
        portalId="datepicker-portal" // render on <body> so table/card overflow can't clip it
        {...calendarProps(holidays)}
        {...rest}
      />
    </div>
  )
}

export { DatePicker }
