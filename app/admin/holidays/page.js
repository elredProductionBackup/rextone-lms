import { requireAdmin } from '../../../auth.js'
import sql from '../../../lib/db.js'
import { today, fmt } from '../../../lib/leave.js'
import { Icon, Shell, Flash, Empty } from '../../ui.js'
import { addHoliday, deleteHoliday } from '../actions.js'
import { DateField } from '../../pickers.js'
import { ConfirmButton } from '../../confirm.js'

export default async function AdminHolidays({ searchParams }) {
  const session = await requireAdmin()
  const { error, ok } = await searchParams
  const now = today()
  const year = Number(now.slice(0, 4))
  const holidays = await sql`select date::text as d, name from holidays where date >= ${`${year}-01-01`} order by date`

  return (
    <Shell session={session} area="admin" active="/admin/holidays" title="Holidays">
      <Flash error={error} ok={ok} />
      <div className="grid-main">
        <section className="card">
          <div className="card-header"><div><h2>Holiday calendar</h2></div></div>
          {holidays.length ? holidays.map((h) => (
            <div key={h.d} className={`list-item ${h.d < now ? 'is-past' : ''}`}>
              <div className={`date-chip ${h.d >= now ? 'accent' : ''}`}><b>{Number(h.d.slice(8))}</b><span>{fmt(h.d, { month: 'short' })}</span></div>
              <div className="grow">
                <div className="item-title">{h.name}</div>
                <div className="item-sub">{fmt(h.d, { weekday: 'long' })}, {h.d.slice(0, 4)}</div>
              </div>
              {h.d >= now && <span className="badge green hide-sm"><span className="dot" />Upcoming</span>}
              <form action={deleteHoliday}>
                <input type="hidden" name="date" value={h.d} />
                <ConfirmButton className="icon-btn" label={`Delete ${h.name}`} title="Delete holiday?"
                  message={`${h.name} on ${fmt(h.d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} will be removed from the calendar.`}>{Icon.trash}</ConfirmButton>
              </form>
            </div>
          )) : <Empty title="No holidays yet" />}
        </section>

        <section className="card">
          <div className="card-header"><div><h2>Add holiday</h2></div></div>
          <form action={addHoliday} className="card-body form">
            <div className="field"><span>Date</span><DateField name="date" holidays={holidays.map(({ d, name }) => ({ d, name }))} label="Holiday date" /></div>
            <label className="field"><span>Name</span><input name="name" placeholder="e.g. Diwali" required maxLength={100} /></label>
            <button className="btn block">{Icon.plus}Add holiday</button>
          </form>
        </section>
      </div>
    </Shell>
  )
}
