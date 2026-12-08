'use client'

import { useState } from 'react'
import { DateField, fromISO, toISO, dateLabel } from '../pickers.js'
import { countLeaveDays } from '../../lib/leave.js'

const short = { weekday: 'short', day: 'numeric', month: 'short' }
const plural = (n, half) => (half ? `${half === 'first' ? 'First' : 'Second'} half` : `${n} working day${n === 1 ? '' : 's'}`)

export default function ApplyForm({ action, clLeft, plLeft, holidays, year }) {
  const [type, setType] = useState('CL')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [half, setHalf] = useState('') // '' = full day, 'first' | 'second' = half day

  const off = new Set(holidays.map((h) => h.d))
  const single = start && start === end
  const working = start && end ? countLeaveDays(start, end, off) : 0
  const days = half && single ? 0.5 : working
  const left = type === 'CL' ? clLeft : plLeft
  const problem = !start ? null
    : end < start ? 'Start date can\'t be after end date'
    : days > left ? `Only ${left} ${type} left`
    : null

  // Shared calendar options; selectsStart/End make both popups show the chosen range.
  // Sundays and holidays can't be picked, so every range has at least one working day.
  const range = {
    holidays,
    filterDate: (d) => d.getDay() !== 0 && !off.has(toISO(d)),
    startDate: start ? fromISO(start) : null,
    endDate: end ? fromISO(end) : null,
    maxDate: new Date(year, 11, 31),
    dateFormat: 'EEE, d MMM',
  }

  return (
    <form action={action} className="card-body form">
      <fieldset className="field">
        <legend>Leave type</legend>
        <div className="choices">
          <label className="choice">
            <input type="radio" name="type" value="CL" checked={type === 'CL'} onChange={() => setType('CL')} />
            <span className="choice-title">Casual leave</span>
          </label>
          <label className="choice violet">
            <input type="radio" name="type" value="PL" checked={type === 'PL'} onChange={() => setType('PL')} />
            <span className="choice-title">Privilege leave</span>
          </label>
        </div>
      </fieldset>

      <div className="form-row">
        <div className="field">
          <span>From</span>
          {/* Dates after the chosen To date are disabled, so start can't be after end. */}
          <DateField name="start" label="From date" placeholder="Start date" value={start} selectsStart
            minDate={new Date(year, 0, 1)} {...range} maxDate={end ? fromISO(end) : range.maxDate}
            onChange={(d) => { setStart(d); if (!end) setEnd(d); setHalf('') }} />
        </div>
        <div className="field">
          <span>To</span>
          <DateField name="end" label="To date" placeholder="End date" value={end} selectsEnd align="right"
            minDate={start ? fromISO(start) : new Date(year, 0, 1)} {...range}
            onChange={(d) => { setEnd(d); if (!start) setStart(d); setHalf('') }} />
        </div>
      </div>

      {single && (
        <fieldset className="field">
          <legend>Duration</legend>
          <div className="choices three">
            {[['', 'Full day'], ['first', 'First half'], ['second', 'Second half']].map(([v, label]) => (
              <label className="choice" key={v}>
                <input type="radio" name="half" value={v} checked={half === v} onChange={() => setHalf(v)} />
                <span className="choice-title">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <label className="field">
        <span>Reason <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></span>
        <textarea name="reason" maxLength={500} placeholder="e.g. Family function" />
      </label>

      {start && (
        <div className={`summary ${problem ? 'warn' : ''}`} aria-live="polite">
          <span>{single ? dateLabel(start) : `${dateLabel(start, short)} – ${dateLabel(end, short)}`}</span>
          <b>{problem || plural(days, single && half)}</b>
        </div>
      )}

      <div className="actions">
        <button className="btn" disabled={!start || !!problem}>Submit leave</button>
        <a href="/" className="btn secondary">Cancel</a>
      </div>
    </form>
  )
}
