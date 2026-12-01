import { auth, signIn } from '../auth.js'
import sql, { getBalance } from '../lib/db.js'
import { today, fmt, long, daysBetween } from '../lib/leave.js'
import { Icon, Shell, Flash, Empty, Progress, TypeBadge, Status, daysWord } from './ui.js'

async function login(formData) {
  'use server'
  await signIn('google', { redirectTo: formData.get('role') === 'admin' ? '/admin' : '/' })
}

function SignIn({ error }) {
  return (
    <div className="auth">
      <div className="card auth-card">
        <div className="logo">{Icon.calendar}</div>
        <div className="eyebrow">Workspace portal</div>
        <h1>Leave Management</h1>
        <p className="muted">Sign in with your work Google account</p>
        {error && <div className="alert error" style={{ marginTop: 20, textAlign: 'left' }}>{Icon.alert}{error}</div>}

        <div className="auth-label">Select your role</div>
        <form action={login}>
          <button className="role" name="role" value="employee">
            <span className="role-icon">{Icon.user}</span>
            <span className="grow">
              <span className="role-title">Employee</span><span className="badge cl">Standard</span>
              <div className="item-sub">Apply leave, view balance and holidays</div>
            </span>
            <span className="role-g">{Icon.google}</span>
          </button>
          <button className="role admin" name="role" value="admin">
            <span className="role-icon">{Icon.shield}</span>
            <span className="grow">
              <span className="role-title">Admin</span><span className="badge pl">Manager</span>
              <div className="item-sub">Manage holidays, quotas and leave records</div>
            </span>
            <span className="role-g">{Icon.google}</span>
          </button>
        </form>

        <div className="auth-foot">{Icon.lock} Restricted to @{process.env.ALLOWED_DOMAIN} accounts</div>
      </div>
    </div>
  )
}

export default async function Home({ searchParams }) {
  const { error } = await searchParams
  const session = await auth()
  if (!session?.user?.email) return <SignIn error={error} />

  const email = session.user.email.toLowerCase()
  const now = today()
  const year = Number(now.slice(0, 4))
  const [b, upcoming, holidays] = await Promise.all([
    getBalance(email, year),
    sql`select type, start_date::text as s, end_date::text as e, days from leaves
        where email = ${email} and end_date >= ${now} order by start_date limit 5`,
    sql`select date::text as d, name from holidays where date >= ${now} order by date limit 5`,
  ])
  const next = holidays[0]
  const inDays = next && daysBetween(now, next.d)

  return (
    <Shell session={session} area="employee" active="/"
      title={`Welcome back, ${session.user.name?.split(' ')[0] || 'there'}`}
      actions={<a href="/apply" className="btn">{Icon.plus}Apply leave</a>}>
      <Flash error={error} />

      <div className="grid-stats">
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Casual leave (CL)</span><span className="stat-icon">{Icon.umbrella}</span></div>
          <div className="stat-value">{b.cl_quota - b.cl_used} <small>of {b.cl_quota} left</small></div>
          <Progress used={b.cl_used} quota={b.cl_quota} />
          <div className="stat-sub">{daysWord(b.cl_used)} used</div>
        </div>
        <div className="card stat">
          <div className="stat-top"><span className="stat-label">Privilege leave (PL)</span><span className="stat-icon violet">{Icon.umbrella}</span></div>
          <div className="stat-value">{b.pl_quota - b.pl_used} <small>of {b.pl_quota} left</small></div>
          <Progress used={b.pl_used} quota={b.pl_quota} violet />
          <div className="stat-sub">{daysWord(b.pl_used)} used</div>
        </div>
        <div className="card stat stat-wide">
          <div className="stat-top"><span className="stat-label">Next holiday</span><span className="stat-icon green">{Icon.calendar}</span></div>
          <div className="stat-value text">{next ? next.name : 'None scheduled'}</div>
          {next && <div className="stat-sub">{fmt(next.d, { weekday: 'long', day: 'numeric', month: 'long' })} · {inDays === 0 ? 'today' : inDays === 1 ? 'tomorrow' : `in ${inDays} days`}</div>}
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div><h2>My upcoming leaves</h2></div>
            <a href="/my-leaves" className="btn secondary sm">View all</a>
          </div>
          {upcoming.length ? upcoming.map((l) => (
            <div className="list-item" key={l.s}>
              <div className="date-chip accent"><b>{Number(l.s.slice(8))}</b><span>{fmt(l.s, { month: 'short' })}</span></div>
              <div className="grow">
                <div className="item-title">{l.s === l.e ? long(l.s) : `${fmt(l.s, { day: 'numeric', month: 'short' })} – ${long(l.e)}`}</div>
                <div className="item-sub">{daysWord(l.days)}</div>
              </div>
              <div className="item-tags"><TypeBadge type={l.type} /><Status s={l.s} e={l.e} now={now} /></div>
            </div>
          )) : <Empty title="No upcoming leaves" />}
        </section>

        <section className="card">
          <div className="card-header">
            <div><h2>Upcoming holidays</h2></div>
            <a href="/holidays" className="btn secondary sm">Full calendar</a>
          </div>
          {holidays.length ? holidays.map((h) => (
            <div className="list-item" key={h.d}>
              <div className="date-chip"><b>{Number(h.d.slice(8))}</b><span>{fmt(h.d, { month: 'short' })}</span></div>
              <div className="grow">
                <div className="item-title">{h.name}</div>
                <div className="item-sub">{fmt(h.d, { weekday: 'long' })}, {h.d.slice(0, 4)}</div>
              </div>
            </div>
          )) : <Empty title="No upcoming holidays" />}
        </section>
      </div>
    </Shell>
  )
}
