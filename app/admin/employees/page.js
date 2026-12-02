import { requireAdmin } from '../../../auth.js'
import { getBalances } from '../../../lib/db.js'
import { today } from '../../../lib/leave.js'
import { Shell, Flash, Empty, Avatar, Progress } from '../../ui.js'
import { setQuota } from '../actions.js'

function Meter({ used, quota, violet }) {
  return (
    <div className="meter">
      <div className="meter-top"><span><b>{used}</b> <span className="muted">/ {quota}</span></span><span className="muted">{quota - used} left</span></div>
      <Progress used={used} quota={quota} violet={violet} />
    </div>
  )
}

export default async function Employees({ searchParams }) {
  const session = await requireAdmin()
  const { error, ok } = await searchParams
  const employees = await getBalances(Number(today().slice(0, 4)))

  return (
    <Shell session={session} area="admin" active="/admin/employees" title="Employees">
      <Flash error={error} ok={ok} />
      <section className="card">
        {employees.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Employee</th><th>Casual leave used</th><th>Privilege leave used</th><th className="right">Yearly quota</th></tr></thead>
              <tbody>
                {employees.map((e) => (
                  <tr key={e.email}>
                    <td className="cell-main">
                      <div className="who">
                        <Avatar name={e.name} email={e.email} />
                        <div><div className="who-name">{e.name || e.email}</div><div className="who-mail">{e.email}</div></div>
                      </div>
                    </td>
                    <td data-label="CL used"><Meter used={e.cl_used} quota={e.cl_quota} /></td>
                    <td data-label="PL used"><Meter used={e.pl_used} quota={e.pl_quota} violet /></td>
                    <td data-label="Quota" className="right">
                      <form action={setQuota} className="inline-form">
                        <input type="hidden" name="email" value={e.email} />
                        <label htmlFor={`cl-${e.email}`}>CL</label>
                        <input id={`cl-${e.email}`} className="input-sm" type="number" name="cl" min="0" max="365" step="0.5" defaultValue={e.cl_quota} />
                        <label htmlFor={`pl-${e.email}`}>PL</label>
                        <input id={`pl-${e.email}`} className="input-sm" type="number" name="pl" min="0" max="365" step="0.5" defaultValue={e.pl_quota} />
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
