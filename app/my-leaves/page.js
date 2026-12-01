import { requireUser } from '../../auth.js'
import sql from '../../lib/db.js'
import { today, long } from '../../lib/leave.js'
import { Icon, Shell, Flash, Empty, TypeBadge, Status, daysWord } from '../ui.js'

export default async function MyLeaves({ searchParams }) {
  const session = await requireUser()
  const { ok } = await searchParams
  const now = today()
  const year = Number(now.slice(0, 4))
  const leaves = await sql`
    select type, start_date::text as s, end_date::text as e, days, reason, created_at::date::text as applied from leaves
    where email = ${session.user.email} and extract(year from start_date) = ${year} order by start_date desc`

  return (
    <Shell session={session} area="employee" active="/my-leaves" title="My leaves"
      actions={<a href="/apply" className="btn">{Icon.plus}Apply leave</a>}>
      <Flash ok={ok} />
      <section className="card">
        {leaves.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Dates</th><th>Type</th><th>Days</th><th>Status</th><th>Reason</th><th>Applied on</th></tr></thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.s}>
                    <td className="cell-main">{l.s === l.e ? long(l.s) : `${long(l.s)} – ${long(l.e)}`}</td>
                    <td data-label="Type"><TypeBadge type={l.type} /></td>
                    <td data-label="Days" className="nowrap">{daysWord(l.days)}</td>
                    <td data-label="Status"><Status s={l.s} e={l.e} now={now} /></td>
                    <td data-label="Reason" className="muted">{l.reason || '—'}</td>
                    <td data-label="Applied on" className="muted nowrap">{long(l.applied)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="No leaves yet" />}
      </section>
    </Shell>
  )
}
