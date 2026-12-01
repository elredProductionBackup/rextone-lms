'use client'

import { useState } from 'react'
import { Calendar, toISO, fromISO, dateLabel } from '../pickers.js'
import { countLeaveDays } from '../../lib/leave.js'

const short = { weekday: 'short', day: 'numeric', month: 'short' }
const plural = (n) => (n === 0.5 ? 'Half day' : `${n} working day${n === 1 ? '' : 's'}`)

// Click once = single day. Click another day = range. Click again after a range = start over.
function nextRange(prev, day) {
  if (!prev?.from || toISO(prev.from) !== toISO(prev.to)) return { from: day, to: day }
  return day < prev.from ? { from: day, to: prev.from } : { from: prev.from, to: day }
}

export default function ApplyForm({ action, clLeft, plLeft, holidays, year, today }) {
  const [type, setType] = useState('CL')
  const [range, setRange] = useState(undefined)
  const [half, setHalf] = useState(false)

  const start = range ? toISO(range.from) : ''
  const end = range ? toISO(range.to) : ''
  const single = start && start === end
  const working = start ? countLeaveDays(start, end, new Set(holidays)) : 0
  const days = half && single ? 0.5 : working
  const left = type === 'CL' ? clLeft : plLeft
  const problem = !start ? null : !working ? 'No working days in this range' : days > left ? `Only ${left} ${type} left` : null

  return (
    <form action={action} className="card-body form">
      <fieldset className="field">
        <legend>Leave type</legend>
        <div className="choices">
          <label className="choice">
            <input type="radio" name="type" value="CL" checked={type === 'CL'} onChange={() => setType('CL')} />
            <span className="choice-title">Casual leave</span>
            <span className="choice-sub"><b>{clLeft}</b> days left</span>
          </label>
          <label className="choice violet">
            <input type="radio" name="type" value="PL" checked={type === 'PL'} onChange={() => setType('PL')} />
            <span className="choice-title">Privilege leave</span>
            <span className="choice-sub"><b>{plLeft}</b> days left</span>
          </label>
        </div>
      </fieldset>

      <div className="field">
        <span>Dates</span>
        <div className="calendar-box">
          <Calendar mode="range" holidays={holidays} selected={range}
            onSelect={(_, day) => { setRange((prev) => nextRange(prev, day)); setHalf(false) }}
            defaultMonth={fromISO(today)} startMonth={new Date(year, 0)} endMonth={new Date(year, 11)} />
        </div>
        <span className="hint">Tap a day, then tap the last day for a range. Weekends and <span className="holiday-key">holidays</span> are not counted.</span>
      </div>
      <input type="hidden" name="start" value={start} />
      <input type="hidden" name="end" value={end} />

      {single && (
        <label className="switch">
          <input type="checkbox" name="half" checked={half} onChange={(e) => setHalf(e.target.checked)} />
          Half day <span className="muted">(uses 0.5 day)</span>
        </label>
      )}

      <label className="field">
        <span>Reason <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></span>
        <textarea name="reason" maxLength={500} placeholder="e.g. Family function" />
      </label>

      <div className={`summary ${problem ? 'warn' : ''}`} aria-live="polite">
        {start ? (
          <>
            <span>{single ? dateLabel(start) : `${dateLabel(start, short)} – ${dateLabel(end, short)}`}</span>
            <b>{problem || plural(days)}</b>
          </>
        ) : <span className="muted">Pick your dates on the calendar</span>}
      </div>

      <div className="actions">
        <button className="btn" disabled={!start || !!problem}>Submit leave</button>
        <a href="/" className="btn secondary">Cancel</a>
      </div>
    </form>
  )
}
