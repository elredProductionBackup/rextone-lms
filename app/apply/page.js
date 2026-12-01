import { requireUser } from '../../auth.js'
import { getBalance } from '../../lib/db.js'
import { today } from '../../lib/leave.js'
import { Icon, Shell, Flash, Progress } from '../ui.js'
import { applyLeave } from '../actions.js'

export default async function Apply({ searchParams }) {
  const session = await requireUser()
  const { error } = await searchParams
  const now = today()
  const year = Number(now.slice(0, 4))
  const b = await getBalance(session.user.email, year)
  const range = { min: `${year}-01-01`, max: `${year}-12-31`, defaultValue: now }

  return (
    <Shell session={session} area="employee" active="/apply" title="Apply leave">
      <Flash error={error} />
      <div className="grid-main">
        <section className="card">
          <div className="card-header"><div><h2>Leave details</h2></div></div>
          <form action={applyLeave} className="card-body form">
            <label className="field">
              <span>Leave type</span>
              <select name="type" required>
                <option value="CL">Casual leave (CL) · {b.cl_quota - b.cl_used} left</option>
                <option value="PL">Privilege leave (PL) · {b.pl_quota - b.pl_used} left</option>
              </select>
            </label>
            <div className="form-row">
              <label className="field"><span>From</span><input type="date" name="start" required {...range} /></label>
              <label className="field"><span>To</span><input type="date" name="end" required {...range} /></label>
            </div>
            <label className="check">
              <input type="checkbox" name="half" />
              <span>Half day <span className="muted">(single date only, uses 0.5 day)</span></span>
            </label>
            <label className="field">
              <span>Reason <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></span>
              <textarea name="reason" maxLength={500} placeholder="e.g. Family function" />
            </label>
            <div className="actions">
              <button className="btn">{Icon.send}Submit leave</button>
              <a href="/" className="btn secondary">Cancel</a>
            </div>
          </form>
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
