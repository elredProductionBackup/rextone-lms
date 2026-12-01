'use client'

import { forwardRef, useEffect, useRef, useState } from 'react'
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const Chevron = ({ d = 'M9 6l6 6-6 6' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

// Calendar header with clickable month and year that open a grid to jump straight there.
function MonthYearHeader({ monthDate, changeMonth, changeYear, decreaseMonth, increaseMonth, prevMonthButtonDisabled, nextMonthButtonDisabled, min, max }) {
  const [view, setView] = useState(null) // null | 'month' | 'year'
  const listRef = useRef(null)
  const y = monthDate.getFullYear(), m = monthDate.getMonth()
  const lo = min ? min.getFullYear() : y - 100, hi = max ? max.getFullYear() : y + 10
  const years = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  const monthOff = (i) => (max && y === hi && i > max.getMonth()) || (min && y === lo && i < min.getMonth())

  useEffect(() => { // keep the selected year in view
    const box = listRef.current, cur = box?.querySelector('[aria-pressed="true"]')
    if (view === 'year' && cur) box.scrollTop = cur.offsetTop - box.clientHeight / 2 + cur.offsetHeight / 2
  }, [view])

  const toggle = (v) => setView(view === v ? null : v)
  return (
    <div className="dp-head">
      <button type="button" className="dp-nav" onClick={decreaseMonth} disabled={prevMonthButtonDisabled || !!view} aria-label="Previous month"><Chevron d="M15 6l-6 6 6 6" /></button>
      <div className="dp-title">
        <button type="button" className="dp-pick" aria-expanded={view === 'month'} onClick={() => toggle('month')}>
          {monthDate.toLocaleString('en-IN', { month: 'long' })}<Chevron d="M6 9l6 6 6-6" />
        </button>
        <button type="button" className="dp-pick" aria-expanded={view === 'year'} onClick={() => toggle('year')}>
          {y}<Chevron d="M6 9l6 6 6-6" />
        </button>
      </div>
      <button type="button" className="dp-nav" onClick={increaseMonth} disabled={nextMonthButtonDisabled || !!view} aria-label="Next month"><Chevron /></button>

      {view === 'month' && (
        <div className="dp-panel months">
          {MONTHS.map((name, i) => (
            <button type="button" key={name} className="dp-cell" aria-pressed={i === m} disabled={monthOff(i)}
              onClick={() => { changeMonth(i); setView(null) }}>{name}</button>
          ))}
        </div>
      )}
      {view === 'year' && (
        <div className="dp-panel years" ref={listRef}>
          {years.map((yr) => (
            <button type="button" key={yr} className="dp-cell" aria-pressed={yr === y}
              onClick={() => { changeYear(yr); setView('month') }}>{yr}</button>
          ))}
        </div>
      )}
    </div>
  )
}

// Date button with a calendar popup. Submits through a hidden input named `name`.
// Uncontrolled by default; pass value + onChange ('YYYY-MM-DD') to control it.
// navigate: instead of a form field, go to ?<name>=<date> on pick (used for page date filters).
// monthYear: clickable month/year in the header to jump far (birthdays, joining dates).
// Other props (selectsStart, minDate, ...) go straight to react-datepicker.
export function DateField({ name, form, value: controlled, onChange, defaultValue = '', holidays, placeholder = 'Pick a date', navigate, align = 'left', label, dateFormat = 'EEE, d MMM yyyy', monthYear, ...rest }) {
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
        renderCustomHeader={monthYear ? (p) => <MonthYearHeader {...p} min={rest.minDate} max={rest.maxDate} /> : undefined}
        {...calendarProps(holidays)}
        {...rest}
      />
    </div>
  )
}

export { DatePicker }
