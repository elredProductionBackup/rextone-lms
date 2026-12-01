import { TZ } from './leave.js'

// Check-ins after this time (IST, 24h) count as late.
export const LATE_AFTER = '10:00'

// Timestamp -> '09:42' (24h, IST), used for comparisons and <input type="time">.
export const hhmm = (ts) => new Date(ts).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })

// Timestamp -> '9:42 am' for display.
export const clock = (ts) => (ts ? new Date(ts).toLocaleTimeString('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) : '—')

// 'Weekend', the holiday name, or null for a working day.
export function offDayOf(date, holidayName) {
  if (holidayName) return holidayName
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay()
  return weekday === 0 || weekday === 6 ? 'Weekend' : null
}

// Returns [badge class, label] for one person on one day.
export function attendanceStatus({ checkIn, leaveType, offDay, notStarted }) {
  if (checkIn) return hhmm(checkIn) > LATE_AFTER ? ['amber', 'Late'] : ['green', 'On time']
  if (leaveType) return [leaveType.toLowerCase(), `On leave · ${leaveType}`]
  if (offDay) return ['', offDay]
  if (notStarted) return ['', 'Not yet']
  return ['red', 'Absent']
}

// Check in / check out for today, shared by the Slack buttons and the web buttons.
// The (email, date) primary key plus "check_out is null" mean repeat taps never add or overwrite anything.
// Returns { result: 'done' | 'already' | 'not-checked-in', at: timestamp }.
export async function punch(email, date, action) {
  const { default: sql } = await import('./db.js') // lazy: keeps the pure helpers above free of the DB
  if (action === 'checkin') {
    const [added] = await sql`insert into attendance (email, date) values (${email}, ${date})
                              on conflict (email, date) do nothing returning check_in`
    if (added) return { result: 'done', at: added.check_in }
    const [row] = await sql`select check_in from attendance where email = ${email} and date = ${date}`
    return { result: 'already', at: row.check_in }
  }
  const [row] = await sql`select check_out from attendance where email = ${email} and date = ${date}`
  if (!row) return { result: 'not-checked-in' }
  if (row.check_out) return { result: 'already', at: row.check_out }
  const [done] = await sql`update attendance set check_out = now()
                           where email = ${email} and date = ${date} and check_out is null returning check_out`
  if (done) return { result: 'done', at: done.check_out }
  const [again] = await sql`select check_out from attendance where email = ${email} and date = ${date}`
  return { result: 'already', at: again.check_out }
}
