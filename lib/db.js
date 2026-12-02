import postgres from 'postgres'

// globalThis cache avoids a new pool on every dev hot-reload; prepare:false for Supabase pooler.
// numeric (OID 1700) comes back as a JS number so half-day leave (0.5) adds up normally.
const sql = (globalThis.sql ??= postgres(process.env.DATABASE_URL, {
  prepare: false,
  types: { numeric: { to: 1700, from: [1700], serialize: String, parse: Number } },
}))
export default sql

export const getBalance = async (email, year) => (await getBalances(year, email))[0]

// All employees with this year's usage; pass email to get just one.
export async function getBalances(year, email) {
  const rows = await sql`
    select e.email, e.name, e.cl_quota, e.pl_quota,
      coalesce(sum(l.days) filter (where l.type = 'CL'), 0)::numeric as cl_used,
      coalesce(sum(l.days) filter (where l.type = 'PL'), 0)::numeric as pl_used
    from employees e
    left join leaves l on l.email = e.email and extract(year from l.start_date) = ${year}
    ${email ? sql`where e.email = ${email}` : sql``}
    group by e.email
    order by e.name`
  // Number() as well: a pool created before the numeric parser was added still returns strings, and "0" + "0" = "00".
  return rows.map((r) => ({ ...r, cl_quota: Number(r.cl_quota), pl_quota: Number(r.pl_quota), cl_used: Number(r.cl_used), pl_used: Number(r.pl_used) }))
}
