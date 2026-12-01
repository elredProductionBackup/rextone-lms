import { requireAdmin } from '../../../auth.js'
import sql from '../../../lib/db.js'
import { today, fmt, addDays, TZ } from '../../../lib/leave.js'
import { Shell, Empty, Avatar } from '../../ui.js'

// Check-ins after this time (IST, 24h) count as late.
const LATE_AFTER = '10:00'

const hhmm = (ts) => new Date(ts).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })
const time = (ts) => (ts ? new Date(ts).toLocaleTimeString('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) : '—')

export default async function Attendance({ searchParams }) {
  const session = await requireAdmin()
  const sp = await searchParams
  const now = today()
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date || '') ? sp.date : now

  const [rows, leaves, [holiday]] = await Promise.all([
    sql`select e.email, e.name, a.check_in, a.check_out from employees e
        left join attendance a on a.email = e.email and a.date = ${date} order by e.name`,
    sql`select email, type from leaves where ${date} between start_date and end_date`,
    sql`select name from holidays where date = ${date}`,
  ])

  const leaveOf = Object.fromEntries(leaves.map((l) => [l.email, l.type]))
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay()
  const offDay = holiday ? holiday.name : weekday === 0 || weekday === 6 ? 'Weekend' : null
  const notStarted = date > now || (date === now && hhmm(Date.now()) <= LATE_AFTER)

  const status = (r) => {
    if (r.check_in) return hhmm(r.check_in) > LATE_AFTER ? ['amber', 'Late'] : ['green', 'On time']
    if (leaveOf[r.email]) return [leaveOf[r.email].toLowerCase(), `On leave · ${leaveOf[r.email]}`]
    if (offDay) return ['', offDay]
    if (notStarted) return ['', 'Not yet']
    return ['red', 'Absent']
  }
  const list = rows.map((r) => ({ ...r, st: status(r) }))
  const count = (label) => list.filter((r) => r.st[1].startsWith(label)).length

  return (
    <Shell session={session} area="admin" active="/admin/attendance"
      title={`Attendance · ${fmt(date, { weekday: 'short', day: 'numeric', month: 'short' })}`}
      actions={
        <form className="inline-form">
          <a href={`?date=${addDays(date, -1)}`} className="btn secondary sm" aria-label="Previous day">‹</a>
          <input type="date" name="date" defaultValue={date} aria-label="Date" />
          <a href={`?date=${addDays(date, 1)}`} className="btn secondary sm" aria-label="Next day">›</a>
          <button className="btn sm">Go</button>
        </form>
      }>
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
              <thead><tr><th>Employee</th><th>Check in</th><th>Check out</th><th>Status</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.email}>
                    <td className="cell-main">
                      <div className="who">
                        <Avatar name={r.name} email={r.email} />
                        <div><div className="who-name">{r.name || r.email}</div><div className="who-mail">{r.email}</div></div>
                      </div>
                    </td>
                    <td data-label="Check in" className="nowrap">{time(r.check_in)}</td>
                    <td data-label="Check out" className="nowrap">{time(r.check_out)}</td>
                    <td data-label="Status"><span className={`badge ${r.st[0]}`}><span className="dot" />{r.st[1]}</span></td>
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
