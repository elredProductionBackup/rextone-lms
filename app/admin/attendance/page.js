import { requireAdmin } from '../../../auth.js'
import sql from '../../../lib/db.js'
import { today, fmt, addDays } from '../../../lib/leave.js'
import { LATE_AFTER, hhmm, offDayOf, attendanceStatus } from '../../../lib/attendance.js'
import { Shell, Flash, Empty, Avatar } from '../../ui.js'
import { setAttendance } from '../actions.js'
import { DateField } from '../../pickers.js'

export default async function Attendance({ searchParams }) {
  const session = await requireAdmin()
  const sp = await searchParams
  const now = today()
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date || '') ? sp.date : now

  const [rows, leaves, holidays] = await Promise.all([
    sql`select e.email, e.name, a.check_in, a.check_out from employees e
        left join attendance a on a.email = e.email and a.date = ${date} order by e.name`,
    sql`select email, type from leaves where ${date} between start_date and end_date`,
    sql`select date::text as d, name from holidays`,
  ])
  const holiday = holidays.find((h) => h.d === date)

  const leaveOf = Object.fromEntries(leaves.map((l) => [l.email, l.type]))
  const offDay = offDayOf(date, holiday?.name)
  const notStarted = date > now || (date === now && hhmm(Date.now()) <= LATE_AFTER)
  const list = rows.map((r) => ({
    ...r,
    st: attendanceStatus({ checkIn: r.check_in, leaveType: leaveOf[r.email], offDay, notStarted }),
  }))
  const count = (label) => list.filter((r) => r.st[1].startsWith(label)).length

  return (
    <Shell session={session} area="admin" active="/admin/attendance"
      title={`Attendance · ${fmt(date, { weekday: 'short', day: 'numeric', month: 'short' })}`}
      actions={
        <div className="inline-form">
          <a href={`?date=${addDays(date, -1)}`} className="btn secondary sm" aria-label="Previous day">‹</a>
          <DateField key={date} name="date" defaultValue={date} holidays={holidays.map(({ d, name }) => ({ d, name }))} navigate align="right" label="Choose date" />
          <a href={`?date=${addDays(date, 1)}`} className="btn secondary sm" aria-label="Next day">›</a>
        </div>
      }>
      <Flash error={sp.error} ok={sp.ok} />
      {offDay && <div className="alert ok">{holiday ? `Holiday: ${holiday.name}` : 'Weekend'}. No attendance message is sent on this day.</div>}

      <div className="grid-stats">
        <div className="card stat"><span className="stat-label">On time</span><div className="stat-value">{count('On time')}</div></div>
        <div className="card stat"><span className="stat-label">Late (after {LATE_AFTER})</span><div className="stat-value">{count('Late')}</div></div>
        <div className="card stat"><span className="stat-label">On leave</span><div className="stat-value">{count('On leave')}</div></div>
        <div className="card stat"><span className="stat-label">Absent</span><div className="stat-value">{count('Absent')}</div></div>
      </div>

      <section className="card">
        {list.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Employee</th><th>Status</th><th className="right">Check in · Check out</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.email}>
                    <td className="cell-main">
                      <div className="who">
                        <Avatar name={r.name} email={r.email} />
                        <div><div className="who-name">{r.name || r.email}</div><div className="who-mail">{r.email}</div></div>
                      </div>
                    </td>
                    <td data-label="Status"><span className={`badge ${r.st[0]}`}><span className="dot" />{r.st[1]}</span></td>
                    <td className="right cell-full">
                      {/* Clearing both times and saving deletes the record (marks absent). */}
                      <form action={setAttendance} className="inline-form" title="Clear both times and save to remove the record">
                        <input type="hidden" name="email" value={r.email} />
                        <input type="hidden" name="date" value={date} />
                        <input className="input-time" type="time" name="in" defaultValue={r.check_in ? hhmm(r.check_in) : ''} aria-label={`Check-in time for ${r.email}`} />
                        <input className="input-time" type="time" name="out" defaultValue={r.check_out ? hhmm(r.check_out) : ''} aria-label={`Check-out time for ${r.email}`} />
                        <button className="btn secondary sm">Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="No employees yet" />}
      </section>
    </Shell>
  )
}
