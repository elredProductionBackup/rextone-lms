'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser } from '../auth.js'
import sql, { getBalance } from '../lib/db.js'
import { countLeaveDays, today } from '../lib/leave.js'
import { punch, clock } from '../lib/attendance.js'

const fail = (msg) => redirect('/apply?error=' + encodeURIComponent(msg))
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

export async function applyLeave(formData) {
  const email = (await requireUser()).user.email

  const type = formData.get('type')
  const start = formData.get('start')
  const end = formData.get('end')
  const half = ['first', 'second'].includes(formData.get('half')) ? formData.get('half') : null
  const reason = String(formData.get('reason') || '').slice(0, 500)
  const year = today().slice(0, 4)

  if (type !== 'CL' && type !== 'PL') fail('Invalid leave type')
  if (!isDate(start) || !isDate(end)) fail('Please pick both dates')
  if (end < start) fail("Start date can't be after end date")
  if (!start.startsWith(year) || !end.startsWith(year)) fail(`Leave must be within ${year}`)
  if (half && start !== end) fail('Half day leave must be a single date (From and To the same)')

  const [overlap] = await sql`select 1 from leaves where email = ${email} and start_date <= ${end} and end_date >= ${start}`
  if (overlap) fail('You already have leave in that range')

  const holidays = await sql`select date::text as d from holidays where date between ${start} and ${end}`
  const working = countLeaveDays(start, end, new Set(holidays.map((h) => h.d)))
  if (!working) fail('No working days in that range')
  const days = half ? 0.5 : working

  const b = await getBalance(email, Number(year))
  const left = type === 'CL' ? b.cl_quota - b.cl_used : b.pl_quota - b.pl_used
  if (days > left) fail(`Only ${left} ${type} left, requested ${days}`)

  await sql`insert into leaves (email, type, start_date, end_date, days, half, reason)
            values (${email}, ${type}, ${start}, ${end}, ${days}, ${half}, ${reason})`
  revalidatePath('/', 'layout')
  const what = half ? `${half} half` : `${days} working day${days === 1 ? '' : 's'}`
  redirect(`/my-leaves?ok=` + encodeURIComponent(`Leave added (${what}).`))
}

// Web Check in / Check out (same rules as the Slack buttons). Returns to the page it came from.
export async function punchToday(formData) {
  const email = (await requireUser()).user.email
  const action = formData.get('action')
  const back = ['/attendance', '/'].includes(formData.get('back')) ? formData.get('back') : '/attendance'
  const go = (key, msg) => redirect(`${back}?${key}=` + encodeURIComponent(msg))
  if (action !== 'checkin' && action !== 'checkout') go('error', 'Invalid action')

  const { result, at } = await punch(email, today(), action)
  revalidatePath('/', 'layout')
  if (result === 'not-checked-in') go('error', 'Check in first')
  if (action === 'checkin') go(result === 'done' ? 'ok' : 'error', result === 'done' ? `Checked in at ${clock(at)}` : `Already checked in today at ${clock(at)}`)
  go(result === 'done' ? 'ok' : 'error', result === 'done' ? `Checked out at ${clock(at)}` : `Already checked out today at ${clock(at)}`)
}
