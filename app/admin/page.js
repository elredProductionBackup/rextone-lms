import { requireAdmin } from '../../auth.js'
import sql, { getBalances } from '../../lib/db.js'
import { today, fmt, long, addDays, daysBetween } from '../../lib/leave.js'
import { Icon, Shell, Flash, Empty, Avatar, Progress, TypeBadge, Status, daysWord } from '../ui.js'
import { TodayCard } from '../today.js'

const span = (s, e) => (s === e ? fmt(s, { day: 'numeric', month: 'short' }) : `${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(e, { day: 'numeric', month: 'short' })}`)

export default async function AdminOverview({ searchParams }) {
  const session = await requireAdmin()
  const { ok, error } = await searchParams
  const now = today()
  const year = Number(now.slice(0, 4))
  const [employees, week, recent, [next]] = await Promise.all([
    getBalances(year),
    sql`select l.email, e.name, l.type, l.start_date::text as s, l.end_date::text as e, l.days
        from leaves l join employees e using (email)
        where l.start_date <= ${addDays(now, 6)} and l.end_date >= ${now} order by l.start_date`,
    sql`select l.email, e.name, l.type, l.start_date::text as s, l.end_date::text as e, l.days, l.created_at::date::text as applied
        from leaves l join employees e using (email) order by l.created_at desc limit 5`,
    sql`select date::text as d, name from holidays where date >= ${now} order by date limit 1`,
  ])

  const used = employees.reduce((n, e) => n + e.cl_used + e.pl_used, 0)
  const pooled = employees.reduce((n, e) => n + e.cl_quota + e.pl_quota, 0)
  const outToday = week.filter((l) => l.s <= now).length
  const inDays = next && daysBetween(now, next.d)

  return (
    <Shell session={session} area="admin" active="/admin" title="Overview"
      actions={<a href="/admin/holidays" className="btn">{Icon.plus}Add holiday</a>}>
      <Flash ok={ok} error={error} />
      <TodayCard email={session.user.email} back="/admin" />
      <div className="grid-stats">
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Employees</span><span className="stat-icon">{Icon.users}</span></div>
          <div className="stat-value">{employees.length}</div>
        </div>
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Out today</span><span className="stat-icon amber">{Icon.umbrella}</span></div>
          <div className="stat-value">{outToday}</div>
          <div className="stat-sub">{week.length} on leave in the next 7 days</div>
        </div>
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Leave days used</span><span className="stat-icon violet">{Icon.list}</span></div>
          <div className="stat-value">{used} <small>of {pooled}</small></div>
          <Progress used={used} quota={pooled} violet />
        </div>
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Next holiday</span><span className="stat-icon green">{Icon.calendar}</span></div>
          <div className="stat-value text">{next ? next.name : 'None scheduled'}</div>
          {next && <div className="stat-sub">{fmt(next.d, { day: 'numeric', month: 'long' })} · {inDays === 0 ? 'today' : inDays === 1 ? 'tomorrow' : `in ${inDays} days`}</div>}
        </div>
      </div>

      <div className="grid-2">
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

        <section className="card">
          <div className="card-header">
            <div><h2>Recently applied</h2></div>
            <a href="/admin/leaves" className="btn secondary sm">View all</a>
          </div>
          {recent.length ? recent.map((l, i) => (
            <div className="list-item" key={i}>
              <Avatar name={l.name} email={l.email} />
              <div className="grow">
                <div className="item-title">{l.name || l.email}</div>
                <div className="item-sub">{span(l.s, l.e)} · applied {long(l.applied)}</div>
              </div>
              <TypeBadge type={l.type} />
            </div>
          )) : <Empty title="No leaves yet" />}
        </section>
      </div>
    </Shell>
  )
}
