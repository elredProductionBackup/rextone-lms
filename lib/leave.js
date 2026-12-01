export const TZ = 'Asia/Kolkata'

// 'YYYY-MM-DD' in office timezone
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })

// 'YYYY-MM-DD' -> 'Tue, 1 Dec'
export const fmt = (d, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts })

// 'YYYY-MM-DD' -> '12 Oct 2026'
export const long = (d) => fmt(d, { day: '2-digit', month: 'short', year: 'numeric' })

// Whole days from a to b ('YYYY-MM-DD').
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)

export function addDays(date, n) {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// Working days in [start, end], skipping Sat/Sun and holidays (Set of 'YYYY-MM-DD').
export function countLeaveDays(start, end, holidays = new Set()) {
  let n = 0
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const day = new Date(d + 'T00:00:00Z').getUTCDay()
    if (day !== 0 && day !== 6 && !holidays.has(d)) n++
  }
  return n
}
