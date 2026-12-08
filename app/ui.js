import { signOut, isAdmin } from '../auth.js'

const stroke = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const Icon = {
  calendar: <svg {...stroke}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>,
  user: <svg {...stroke}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
  users: <svg {...stroke}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" /></svg>,
  umbrella: <svg {...stroke}><path d="M3 12a9 9 0 0 1 18 0z" /><path d="M12 12v7a2 2 0 0 1-4 0" /></svg>,
  trash: <svg {...stroke}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>,
  plus: <svg {...stroke}><path d="M12 5v14M5 12h14" /></svg>,
  home: <svg {...stroke}><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  grid: <svg {...stroke}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  list: <svg {...stroke}><path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>,
  send: <svg {...stroke}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" /></svg>,
  clock: <svg {...stroke}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  check: <svg {...stroke}><path d="M20 6L9 17l-5-5" /></svg>,
  alert: <svg {...stroke}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>,
  logout: <svg {...stroke}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" /></svg>,
  cake: <svg {...stroke}><path d="M4 21h16M5 21v-8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8M5 15c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 5 0M12 11V8M12 5.5V5" /></svg>,
  close: <svg {...stroke}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  menu: <svg {...stroke}><path d="M4 6h16M4 12h16M4 18h16" /></svg>,
  google: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  ),
}

// [href, icon, label]
const NAV = {
  employee: ['Workspace', [
    ['/', 'home', 'Dashboard'],
    ['/apply', 'send', 'Apply leave'],
    ['/my-leaves', 'list', 'My leaves'],
    ['/attendance', 'clock', 'My attendance'],
    ['/holidays', 'calendar', 'Holidays'],
  ]],
  admin: ['Administration', [
    ['/admin', 'grid', 'Overview'],
    ['/admin/attendance', 'clock', 'Attendance'],
    ['/admin/employees', 'users', 'Employees'],
    ['/admin/celebrations', 'cake', 'Birthdays'],
    ['/admin/leaves', 'list', 'Leave records'],
    ['/admin/holidays', 'calendar', 'Holidays'],
  ]],
}

async function logout() {
  'use server'
  await signOut({ redirectTo: '/' })
}

// Initials avatar; color picked from email so each person keeps the same color.
export function Avatar({ name, email }) {
  const initials = (name || email).split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const color = ['', 'v', 'g'][[...email].reduce((n, c) => n + c.charCodeAt(0), 0) % 3]
  return <span className={`ava ${color}`} aria-hidden="true">{initials}</span>
}

// Page frame. area: 'employee' | 'admin'; active: current path.
export function Shell({ session, area, active, title, badge, actions, children }) {
  const { name, email } = session.user
  const [label, items] = NAV[area]
  return (
    <>
      {/* CSS-only drawer for phones: the checkbox holds open/closed; every link is a full page load so it resets. */}
      <input type="checkbox" id="nav-open" className="nav-toggle" aria-label="Menu" />
      <header className="topbar">
        <div className="topbar-left">
          <label htmlFor="nav-open" className="menu-btn" aria-hidden="true">{Icon.menu}</label>
          <a href={area === 'admin' ? '/admin' : '/'} className="logo" aria-label="Rextone HRMS home"><img src="/icon.svg" alt="" width="32" height="32" /></a>
          {isAdmin(session) && (
            <a href={area === 'admin' ? '/' : '/admin'} className={area === 'admin' ? 'mode on' : 'mode'} role="switch" aria-checked={area === 'admin'} aria-label="Admin view">
              <span className="mode-text">{area === 'admin' ? 'Admin' : 'Employee'}</span><span className="mode-knob" />
            </a>
          )}
        </div>
        <div className="topbar-right">
          <div className="user">
            <Avatar name={name} email={email} />
            <div className="hide-sm"><div className="user-name">{name}</div><div className="user-mail">{email}</div></div>
          </div>
          <span className="divider-v hide-sm" />
          <form action={logout}><button className="btn secondary sm">{Icon.logout}<span className="hide-sm">Sign out</span></button></form>
        </div>
      </header>
      <div className="layout">
        <aside className="sidebar">
          <nav className="nav" aria-label={label}>
            <div className="nav-head"><div className="nav-label">{label}</div><label htmlFor="nav-open" className="nav-close" aria-hidden="true">{Icon.close}</label></div>
            {items.map(([href, icon, text]) => (
              <a key={href} href={href} aria-current={href === active ? 'page' : undefined}>{Icon[icon]}{text}</a>
            ))}
          </nav>
        </aside>
        <label htmlFor="nav-open" className="nav-backdrop" aria-hidden="true" />
        <main className="content">
          <div className="container">
            <div className="page-head">
              <div>
                <h1>{title}{badge}</h1>
              </div>
              {actions && <div className="actions">{actions}</div>}
            </div>
            {children}
          </div>
        </main>
      </div>
    </>
  )
}

export function Flash({ error, ok }) {
  if (error) return <div className="alert error" role="alert">{Icon.alert}{error}</div>
  if (ok) return <div className="alert ok" role="status">{Icon.check}{ok}</div>
  return null
}

export function Empty({ title, children }) {
  return <div className="empty"><b>{title}</b>{children}</div>
}

export const pct = (used, quota) => Math.min(100, quota ? (used / quota) * 100 : 0)

export function Progress({ used, quota, violet }) {
  return <div className={`progress ${violet ? 'violet' : ''}`}><span style={{ width: `${pct(used, quota)}%` }} /></div>
}

export const TypeBadge = ({ type }) => <span className={`badge ${type.toLowerCase()}`}>{type}</span>

// Leave status from dates, all 'YYYY-MM-DD'.
export function Status({ s, e, now }) {
  if (e < now) return <span className="badge"><span className="dot" />Completed</span>
  if (s <= now) return <span className="badge amber"><span className="dot" />On leave</span>
  return <span className="badge green"><span className="dot" />Upcoming</span>
}

// half: 'first' | 'second' | null (older half-day rows have none, so they stay 'Half day').
export const daysWord = (n, half) =>
  half ? `${half === 'first' ? 'First' : 'Second'} half` : n === 0.5 ? 'Half day' : `${n} ${n === 1 ? 'day' : 'days'}`
