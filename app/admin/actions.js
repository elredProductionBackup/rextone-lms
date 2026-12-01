'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '../../auth.js'
import sql from '../../lib/db.js'

// Each action returns to its own admin page with a message.
const fail = (page, msg) => redirect(`${page}?error=` + encodeURIComponent(msg))
const done = (page, msg) => {
  revalidatePath('/', 'layout')
  redirect(`${page}?ok=` + encodeURIComponent(msg))
}
const quota = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 0 && n <= 365 ? n : null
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
  if (cl === null || pl === null) fail('/admin/employees', 'Quota must be a whole number 0-365')
  await sql`update employees set cl_quota = ${cl}, pl_quota = ${pl} where email = ${fd.get('email')}`
  done('/admin/employees', `Quota updated for ${fd.get('email')}`)
}

export async function deleteLeave(fd) {
  await requireAdmin()
  const id = Number(fd.get('id'))
  if (!Number.isInteger(id)) fail('/admin/leaves', 'Invalid leave')
  await sql`delete from leaves where id = ${id}`
  done('/admin/leaves', 'Leave revoked')
}
