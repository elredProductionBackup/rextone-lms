import { requireAdmin } from '../../auth.js'
import sql from '../../lib/db.js'
import { today, fmt, addDays, daysBetween } from '../../lib/leave.js'
import { Icon, Shell, Empty, Avatar, TypeBadge, Status, daysWord } from '../ui.js'

const span = (s, e) => (s === e ? fmt(s, { day: 'numeric', month: 'short' }) : `${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(e, { day: 'numeric', month: 'short' })}`)

export default async function AdminOverview() {
  const session = await requireAdmin()
  const now = today()
  const [[{ count }], week, [next]] = await Promise.all([
    sql`select count(*)::int as count from employees`,
    sql`select l.email, e.name, l.type, l.start_date::text as s, l.end_date::text as e, l.days
        from leaves l join employees e using (email)
        where l.start_date <= ${addDays(now, 6)} and l.end_date >= ${now} order by l.start_date`,
    sql`select date::text as d, name from holidays where date >= ${now} order by date limit 1`,
  ])

  const outToday = week.filter((l) => l.s <= now).length
  const inDays = next && daysBetween(now, next.d)

  return (
    <Shell session={session} area="admin" active="/admin" title="Overview"
      actions={<a href="/admin/holidays" className="btn">{Icon.plus}Add holiday</a>}>
      <div className="grid-stats">
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Employees</span><span className="stat-icon">{Icon.users}</span></div>
          <div className="stat-value">{count}</div>
        </div>
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Out today</span><span className="stat-icon amber">{Icon.umbrella}</span></div>
          <div className="stat-value">{outToday}</div>
          <div className="stat-sub">{week.length} on leave in the next 7 days</div>
        </div>
        <div className="card stat stat-wide">
          <div className="stat-top"><span className="stat-label">Next holiday</span><span className="stat-icon green">{Icon.calendar}</span></div>
          <div className="stat-value text">{next ? next.name : 'None scheduled'}</div>
          {next && <div className="stat-sub">{fmt(next.d, { day: 'numeric', month: 'long' })} · {inDays === 0 ? 'today' : inDays === 1 ? 'tomorrow' : `in ${inDays} days`}</div>}
        </div>
      </div>

      <section className="card">
        <div className="card-header"><div><h2>Out this week</h2></div></div>
        {week.length ? week.map((l, i) => (
          <div className="list-item" key={i}>
            <Avatar name={l.name} email={l.email} />
            <div className="grow">
              <div className="item-title">{l.name || l.email}</div>
              <div className="item-sub">{span(l.s, l.e)} · {daysWord(l.days)}</div>
            </div>
            <div className="item-tags"><TypeBadge type={l.type} /><Status s={l.s} e={l.e} now={now} /></div>
          </div>
        )) : <Empty title="Everyone is in" />}
      </section>
    </Shell>
  )
}
