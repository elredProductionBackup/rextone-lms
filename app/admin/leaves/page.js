import { requireAdmin } from '../../../auth.js'
import sql from '../../../lib/db.js'
import { today, long } from '../../../lib/leave.js'
import { Shell, Flash, Empty, Avatar, TypeBadge, Status, daysWord } from '../../ui.js'
import { deleteLeave } from '../actions.js'
import { ConfirmButton } from '../../confirm.js'

export default async function AdminLeaves({ searchParams }) {
  const session = await requireAdmin()
  const { error, ok } = await searchParams
  const now = today()
  const year = Number(now.slice(0, 4))
  const leaves = await sql`
    select l.id, l.email, e.name, l.type, l.start_date::text as s, l.end_date::text as e, l.days, l.half, l.reason
    from leaves l join employees e using (email)
    where extract(year from l.start_date) = ${year} order by l.start_date desc`

  return (
    <Shell session={session} area="admin" active="/admin/leaves" title="Leave records">
      <Flash error={error} ok={ok} />
      <section className="card">
        {leaves.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Employee</th><th>Dates</th><th>Type</th><th>Days</th><th>Status</th><th>Reason</th><th className="right">Action</th></tr></thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="cell-main"><div className="who"><Avatar name={l.name} email={l.email} /><span className="who-name">{l.name || l.email}</span></div></td>
                    <td data-label="Dates" className="nowrap">{l.s === l.e ? long(l.s) : `${long(l.s)} – ${long(l.e)}`}</td>
                    <td data-label="Type"><TypeBadge type={l.type} /></td>
                    <td data-label="Days" className="nowrap">{daysWord(l.days, l.half)}</td>
                    <td data-label="Status"><Status s={l.s} e={l.e} now={now} /></td>
                    <td data-label="Reason" className="muted">{l.reason || '—'}</td>
                    <td className="right cell-full">
                      <form action={deleteLeave}>
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmButton className="btn danger sm" title="Revoke leave?" confirmLabel="Revoke"
                          message={`${l.name || l.email}'s ${daysWord(l.days, l.half).toLowerCase()} ${l.type} (${l.s === l.e ? long(l.s) : `${long(l.s)} – ${long(l.e)}`}) will be deleted and the days go back to their balance.`}>Revoke</ConfirmButton>
                      </form>
                    </td>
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
