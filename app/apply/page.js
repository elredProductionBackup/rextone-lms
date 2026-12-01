import { requireUser } from '../../auth.js'
import sql, { getBalance } from '../../lib/db.js'
import { today } from '../../lib/leave.js'
import { Shell, Flash, Progress } from '../ui.js'
import { applyLeave } from '../actions.js'
import ApplyForm from './ApplyForm.js'

export default async function Apply({ searchParams }) {
  const session = await requireUser()
  const { error } = await searchParams
  const now = today()
  const year = Number(now.slice(0, 4))
  const [b, holidays] = await Promise.all([
    getBalance(session.user.email, year),
    sql`select date::text as d, name from holidays where extract(year from date) = ${year}`,
  ])

  return (
    <Shell session={session} area="employee" active="/apply" title="Apply leave">
      <Flash error={error} />
      <div className="grid-main">
        <section className="card">
          <div className="card-header"><div><h2>Leave details</h2></div></div>
          <ApplyForm action={applyLeave} clLeft={b.cl_quota - b.cl_used} plLeft={b.pl_quota - b.pl_used}
            holidays={holidays.map(({ d, name }) => ({ d, name }))} year={year} today={now} />
        </section>

        <section className="card">
          <div className="card-header"><h2>Your balance</h2><span className="muted">{year}</span></div>
          <div className="card-body">
            {[['Casual leave', b.cl_quota, b.cl_used, false], ['Privilege leave', b.pl_quota, b.pl_used, true]].map(([label, q, u, v]) => (
              <div className="balance-row" key={label}>
                <div className="meter-top"><span className="strong">{label}</span><span><b>{q - u}</b> <span className="muted">/ {q} left</span></span></div>
                <Progress used={u} quota={q} violet={v} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </Shell>
  )
}
