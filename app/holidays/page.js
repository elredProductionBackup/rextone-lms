import { requireUser } from '../../auth.js'
import sql from '../../lib/db.js'
import { today, fmt } from '../../lib/leave.js'
import { Shell, Empty } from '../ui.js'

export default async function Holidays() {
  const session = await requireUser()
  const now = today()
  const year = Number(now.slice(0, 4))
  const holidays = await sql`select date::text as d, name from holidays where extract(year from date) = ${year} order by date`
  const byMonth = Object.groupBy(holidays, (h) => fmt(h.d, { month: 'long' }))
  const next = holidays.find((h) => h.d >= now)?.d

  return (
    <Shell session={session} area="employee" active="/holidays" title={`Holidays ${year}`}>
      {holidays.length ? (
        <div className="months">
          {Object.entries(byMonth).map(([month, list]) => (
            <section className="card" key={month}>
              <div className="month-title">{month}</div>
              {list.map((h) => (
                <div key={h.d} className={`list-item ${h.d < now ? 'is-past' : ''}`}>
                  <div className={`date-chip ${h.d === next ? 'accent' : ''}`}><b>{Number(h.d.slice(8))}</b><span>{fmt(h.d, { weekday: 'short' })}</span></div>
                  <div className="grow item-title">{h.name}</div>
                  {h.d === next && <span className="badge green"><span className="dot" />Next</span>}
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : <section className="card"><Empty title="No holidays yet" /></section>}
    </Shell>
  )
}
