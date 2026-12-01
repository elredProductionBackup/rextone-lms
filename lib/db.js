import postgres from 'postgres'

// globalThis cache avoids a new pool on every dev hot-reload; prepare:false for Supabase pooler.
const sql = (globalThis.sql ??= postgres(process.env.DATABASE_URL, { prepare: false }))
export default sql

export const getBalance = async (email, year) => (await getBalances(year, email))[0]

// All employees with this year's usage; pass email to get just one.
export function getBalances(year, email) {
  return sql`
    select e.email, e.name, e.cl_quota, e.pl_quota,
      coalesce(sum(l.days) filter (where l.type = 'CL'), 0)::int as cl_used,
      coalesce(sum(l.days) filter (where l.type = 'PL'), 0)::int as pl_used
    from employees e
    left join leaves l on l.email = e.email and extract(year from l.start_date) = ${year}
    ${email ? sql`where e.email = ${email}` : sql``}
    group by e.email
    order by e.name`
}
