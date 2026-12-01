import { requireUser } from '../../auth.js'
import sql from '../../lib/db.js'
import { today, fmt, addDays } from '../../lib/leave.js'
import { LATE_AFTER, hhmm, clock, offDayOf, attendanceStatus } from '../../lib/attendance.js'
import { Shell, Empty, Flash } from '../ui.js'
import { TodayCard } from '../today.js'

// 'YYYY-MM' shifted by n months.
const shiftMonth = (month, n) => {
  const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

export default async function MyAttendance({ searchParams }) {
  const session = await requireUser()
  const email = session.user.email
  const sp = await searchParams
  const now = today()
  const month = /^\d{4}-\d{2}$/.test(sp.month || '') ? sp.month : now.slice(0, 7)
  const first = `${month}-01`
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1)
  const end = last < now ? last : now

  const [rows, leaves, holidays] = await Promise.all([
    sql`select date::text as d, check_in, check_out from attendance where email = ${email} and date between ${first} and ${last}`,
    sql`select type, start_date::text as s, end_date::text as e from leaves where email = ${email} and start_date <= ${last} and end_date >= ${first}`,
    sql`select date::text as d, name from holidays where date between ${first} and ${last}`,
  ])
  const byDate = Object.fromEntries(rows.map((r) => [r.d, r]))
  const holidayOf = Object.fromEntries(holidays.map((h) => [h.d, h.name]))

  // Every day of the month up to today, newest first, skipping weekends.
  const days = []
  for (let d = first; d <= end; d = addDays(d, 1)) {
    const offDay = offDayOf(d, holidayOf[d])
    if (offDay === 'Weekend' && !byDate[d]) continue
    const r = byDate[d] || {}
    const leaveType = leaves.find((l) => l.s <= d && d <= l.e)?.type
    const notStarted = d === now && hhmm(Date.now()) <= LATE_AFTER
    days.unshift({ d, ...r, st: attendanceStatus({ checkIn: r.check_in, leaveType, offDay, notStarted }) })
  }
  const count = (label) => days.filter((x) => x.st[1].startsWith(label)).length

  return (
    <Shell session={session} area="employee" active="/attendance"
      title={`My attendance · ${fmt(first, { month: 'long', year: 'numeric' })}`}
      actions={
        <div className="inline-form">
          <a href={`?month=${shiftMonth(month, -1)}`} className="btn secondary sm" aria-label="Previous month">‹ Prev</a>
          {month < now.slice(0, 7) && <a href={`?month=${shiftMonth(month, 1)}`} className="btn secondary sm" aria-label="Next month">Next ›</a>}
        </div>
      }>
      <Flash ok={sp.ok} error={sp.error} />
      {month === now.slice(0, 7) && <TodayCard email={email} back="/attendance" />}
      <div className="grid-stats">
        <div className="card stat"><span className="stat-label">On time</span><div className="stat-value">{count('On time')}</div></div>
        <div className="card stat"><span className="stat-label">Late (after {LATE_AFTER})</span><div className="stat-value">{count('Late')}</div></div>
        <div className="card stat"><span className="stat-label">On leave</span><div className="stat-value">{count('On leave')}</div></div>
        <div className="card stat"><span className="stat-label">Absent</span><div className="stat-value">{count('Absent')}</div></div>
      </div>

      <section className="card">
        {days.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Date</th><th>Check in</th><th>Check out</th><th>Status</th></tr></thead>
              <tbody>
                {days.map((x) => (
                  <tr key={x.d}>
                    <td className="cell-main">{fmt(x.d, { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                    <td data-label="Check in" className="nowrap">{clock(x.check_in)}</td>
                    <td data-label="Check out" className="nowrap">{clock(x.check_out)}</td>
                    <td data-label="Status"><span className={`badge ${x.st[0]}`}><span className="dot" />{x.st[1]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="No attendance for this month" />}
      </section>
    </Shell>
  )
}
