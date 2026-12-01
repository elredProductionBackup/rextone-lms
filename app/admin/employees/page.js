import { requireAdmin } from '../../../auth.js'
import sql, { getBalances } from '../../../lib/db.js'
import { today } from '../../../lib/leave.js'
import { Shell, Flash, Empty, Avatar, Progress } from '../../ui.js'
import { setQuota, setDates } from '../actions.js'
import { DateField } from '../../pickers.js'

// Birthday / joining date pickers: month + year dropdowns so old dates are quick to reach.
const yearPicker = {
  dateFormat: 'd MMM yyyy',
  showMonthDropdown: true,
  showYearDropdown: true,
  dropdownMode: 'select',
  minDate: new Date(1950, 0, 1),
  maxDate: new Date(),
}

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
  const year = Number(today().slice(0, 4))
  const [employees, dates] = await Promise.all([
    getBalances(year),
    sql`select email, birthday::text, joined_on::text from employees`,
  ])
  const datesOf = Object.fromEntries(dates.map((r) => [r.email, r]))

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
                        <input id={`cl-${e.email}`} className="input-sm" type="number" name="cl" min="0" max="365" defaultValue={e.cl_quota} />
                        <label htmlFor={`pl-${e.email}`}>PL</label>
                        <input id={`pl-${e.email}`} className="input-sm" type="number" name="pl" min="0" max="365" defaultValue={e.pl_quota} />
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

      <section className="card">
        <div className="card-header"><div><h2>Birthdays & work anniversaries</h2></div></div>
        {employees.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Employee</th><th>Birthday</th><th>Joining date</th><th></th></tr></thead>
              <tbody>
                {employees.map((e) => {
                  const formId = `dates-${e.email}`
                  const d = datesOf[e.email] || {}
                  return (
                    <tr key={e.email}>
                      <td className="cell-main">
                        <div className="who">
                          <Avatar name={e.name} email={e.email} />
                          <div><div className="who-name">{e.name || e.email}</div><div className="who-mail">{e.email}</div></div>
                        </div>
                      </td>
                      <td data-label="Birthday">
                        <DateField form={formId} name="birthday" defaultValue={d.birthday || ''} placeholder="Add birthday"
                          label={`Birthday of ${e.email}`} {...yearPicker} openToDate={d.birthday ? undefined : new Date(1995, 0, 1)} />
                      </td>
                      <td data-label="Joined">
                        <DateField form={formId} name="joined" defaultValue={d.joined_on || ''} placeholder="Add joining date"
                          label={`Joining date of ${e.email}`} {...yearPicker} />
                      </td>
                      <td className="right cell-full">
                        <form id={formId} action={setDates}>
                          <input type="hidden" name="email" value={e.email} />
                          <button className="btn secondary sm">Save</button>
                        </form>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty title="No employees yet" />}
      </section>
    </Shell>
  )
}
