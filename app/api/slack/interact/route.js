import sql from '../../../../lib/db.js'
import { isValidSlackSignature, slackApi } from '../../../../lib/slack.js'
import { today, TZ } from '../../../../lib/leave.js'

const time = (ts) => new Date(ts).toLocaleTimeString('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })

// Slack calls this when someone taps Check in / Check out on the daily attendance message.
export async function POST(req) {
  const body = await req.text()
  const valid = isValidSlackSignature({
    secret: process.env.SLACK_SIGNING_SECRET,
    timestamp: req.headers.get('x-slack-request-timestamp'),
    signature: req.headers.get('x-slack-signature'),
    body,
  })
  if (!valid) return new Response('Invalid signature', { status: 401 })

  const payload = JSON.parse(new URLSearchParams(body).get('payload') || '{}')
  const action = payload.actions?.[0]?.action_id
  if (action !== 'checkin' && action !== 'checkout') return new Response('')

  let text
  try {
    text = await record(payload.user.id, action)
  } catch (err) {
    console.error(err)
    text = 'Something went wrong. Please try again.'
  }
  // Private reply only the person who tapped can see.
  await fetch(payload.response_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ response_type: 'ephemeral', replace_original: false, text }),
  })
  return new Response('')
}

async function record(slackUserId, action) {
  const { user } = await slackApi('users.info', { user: slackUserId })
  const email = user.profile?.email?.toLowerCase()
  const domain = process.env.ALLOWED_DOMAIN
  if (!email?.endsWith('@' + domain)) return `Attendance is only for @${domain} accounts.`

  await sql`insert into employees (email, name) values (${email}, ${user.real_name || user.name}) on conflict (email) do nothing`
  const date = today()

  if (action === 'checkin') {
    const [added] = await sql`insert into attendance (email, date) values (${email}, ${date})
                              on conflict (email, date) do nothing returning check_in`
    if (added) return `:white_check_mark: Checked in at *${time(added.check_in)}*. Have a great day!`
    const [row] = await sql`select check_in from attendance where email = ${email} and date = ${date}`
    return `You already checked in today at *${time(row.check_in)}*.`
  }

  const [row] = await sql`select check_in, check_out from attendance where email = ${email} and date = ${date}`
  if (!row) return 'You have not checked in today. Tap *Check in* first.'
  if (row.check_out) return `You already checked out at *${time(row.check_out)}*.`
  // "check_out is null" makes a double tap record only the first check-out.
  const [done] = await sql`update attendance set check_out = now()
                           where email = ${email} and date = ${date} and check_out is null returning check_out`
  if (!done) return 'You already checked out today.'
  return `:checkered_flag: Checked out at *${time(done.check_out)}*. See you tomorrow!`
}
