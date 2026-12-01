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
