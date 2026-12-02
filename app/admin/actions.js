'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '../../auth.js'
import sql from '../../lib/db.js'
import { TZ } from '../../lib/leave.js'

// Each action returns to its own admin page with a message.
const withParam = (page, key, msg) => `${page}${page.includes('?') ? '&' : '?'}${key}=` + encodeURIComponent(msg)
const fail = (page, msg) => redirect(withParam(page, 'error', msg))
const done = (page, msg) => {
  revalidatePath('/', 'layout')
  redirect(withParam(page, 'ok', msg))
}
const isTime = (s) => /^\d{2}:\d{2}$/.test(s)
const quota = (v) => {
  const n = Number(v)
  return Number.isInteger(n * 2) && n >= 0 && n <= 365 ? n : null
}

export async function addHoliday(fd) {
  await requireAdmin()
  const date = fd.get('date')
  const name = String(fd.get('name') || '').trim().slice(0, 100)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !name) fail('/admin/holidays', 'Date and name are required')
  await sql`insert into holidays (date, name) values (${date}, ${name})
            on conflict (date) do update set name = excluded.name`
  done('/admin/holidays', `Holiday "${name}" saved`)
}

export async function deleteHoliday(fd) {
  await requireAdmin()
  await sql`delete from holidays where date = ${fd.get('date')}`
  done('/admin/holidays', 'Holiday deleted')
}

export async function setQuota(fd) {
  await requireAdmin()
  const cl = quota(fd.get('cl')), pl = quota(fd.get('pl'))
  if (cl === null || pl === null) fail('/admin/employees', 'Quota must be 0-365, in steps of 0.5')
  await sql`update employees set cl_quota = ${cl}, pl_quota = ${pl} where email = ${fd.get('email')}`
  done('/admin/employees', `Quota updated for ${fd.get('email')}`)
}

// Birthday and joining date for one employee. Either can be left empty.
export async function setDates(fd) {
  await requireAdmin()
  const email = String(fd.get('email') || '')
  const birthday = String(fd.get('birthday') || '')
  const joined = String(fd.get('joined') || '')
  const page = '/admin/celebrations'
  const valid = (s) => !s || /^\d{4}-\d{2}-\d{2}$/.test(s)
  if (!valid(birthday) || !valid(joined)) fail(page, 'Invalid date')
  await sql`update employees set birthday = ${birthday || null}, joined_on = ${joined || null} where email = ${email}`
  done(page, `Dates saved for ${email}`)
}

// Admin correction of one person's day. Times are IST 'HH:MM'. Empty check-in removes the record.
export async function setAttendance(fd) {
  await requireAdmin()
  const email = String(fd.get('email') || '')
  const date = String(fd.get('date') || '')
  const checkIn = String(fd.get('in') || '')
  const checkOut = String(fd.get('out') || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('/admin/attendance', 'Invalid date')
  const page = `/admin/attendance?date=${date}`

  if (!checkIn) {
    if (checkOut) fail(page, 'Check-in time is needed when check-out is set')
    await sql`delete from attendance where email = ${email} and date = ${date}`
    done(page, `Attendance cleared for ${email}`)
  }
  if (!isTime(checkIn) || (checkOut && !isTime(checkOut))) fail(page, 'Invalid time')
  if (checkOut && checkOut < checkIn) fail(page, 'Check-out must be after check-in')

  const at = (time) => sql`(${date}::date + ${time}::time) at time zone ${TZ}`
  await sql`insert into attendance (email, date, check_in, check_out)
            values (${email}, ${date}, ${at(checkIn)}, ${checkOut ? at(checkOut) : null})
            on conflict (email, date) do update set check_in = excluded.check_in, check_out = excluded.check_out`
  done(page, `Attendance updated for ${email}`)
}

export async function deleteLeave(fd) {
  await requireAdmin()
  const id = Number(fd.get('id'))
  if (!Number.isInteger(id)) fail('/admin/leaves', 'Invalid leave')
  await sql`delete from leaves where id = ${id}`
  done('/admin/leaves', 'Leave revoked')
}
