import sql from '../lib/db.js'
import { today, fmt } from '../lib/leave.js'
import { clock } from '../lib/attendance.js'
import { punchToday } from './actions.js'
import { Icon } from './ui.js'

// Today's attendance with a Check in / Check out button, for people who missed the Slack message.
// back: the page to return to after the button ('/attendance' or '/admin').
export async function TodayCard({ email, back }) {
  const date = today()
  const [row] = await sql`select check_in, check_out from attendance where email = ${email} and date = ${date}`
  const next = !row ? 'checkin' : !row.check_out ? 'checkout' : null

  return (
    <section className="card today">
      <div className="today-info">
        <span className="stat-label">Today · {fmt(date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        <div className="today-times">
          <span><span className="muted">In</span> <b>{row ? clock(row.check_in) : '—'}</b></span>
          <span><span className="muted">Out</span> <b>{row?.check_out ? clock(row.check_out) : '—'}</b></span>
        </div>
      </div>
      {next ? (
        <form action={punchToday}>
          <input type="hidden" name="action" value={next} />
          <input type="hidden" name="back" value={back} />
          <button className={next === 'checkin' ? 'btn' : 'btn secondary'}>{Icon.clock}{next === 'checkin' ? 'Check in' : 'Check out'}</button>
        </form>
      ) : <span className="badge green"><span className="dot" />Done for today</span>}
    </section>
  )
}
