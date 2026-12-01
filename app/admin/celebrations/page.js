import { requireAdmin } from '../../../auth.js'
import sql from '../../../lib/db.js'
import { Shell, Flash, Empty, Avatar } from '../../ui.js'
import { setDates } from '../actions.js'
import { DateField } from '../../pickers.js'

// Month + year dropdowns so old dates are quick to reach.
const yearPicker = {
  dateFormat: 'd MMM yyyy',
  showMonthDropdown: true,
  showYearDropdown: true,
  dropdownMode: 'select',
  minDate: new Date(1950, 0, 1),
  maxDate: new Date(),
}

export default async function Celebrations({ searchParams }) {
  const session = await requireAdmin()
  const { error, ok } = await searchParams
  const employees = await sql`select email, name, birthday::text, joined_on::text from employees order by coalesce(name, email)`

  return (
    <Shell session={session} area="admin" active="/admin/celebrations" title="Birthdays & anniversaries">
      <Flash error={error} ok={ok} />
      <section className="card">
        {employees.length ? (
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th>Employee</th><th>Birthday</th><th>Joining date</th><th></th></tr></thead>
              <tbody>
                {employees.map((e) => {
                  const formId = `dates-${e.email}`
                  return (
                    <tr key={e.email}>
                      <td className="cell-main">
                        <div className="who">
                          <Avatar name={e.name} email={e.email} />
                          <div><div className="who-name">{e.name || e.email}</div><div className="who-mail">{e.email}</div></div>
                        </div>
                      </td>
                      <td data-label="Birthday">
                        <DateField form={formId} name="birthday" defaultValue={e.birthday || ''} placeholder="Add birthday"
                          label={`Birthday of ${e.email}`} {...yearPicker} openToDate={e.birthday ? undefined : new Date(1995, 0, 1)} />
                      </td>
                      <td data-label="Joined">
                        <DateField form={formId} name="joined" defaultValue={e.joined_on || ''} placeholder="Add joining date"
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
