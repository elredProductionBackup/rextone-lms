import sql from '../../../../lib/db.js'
import { isValidSlackSignature, slackApi } from '../../../../lib/slack.js'
import { today, addDays, fmt } from '../../../../lib/leave.js'
import { clock as time, punch } from '../../../../lib/attendance.js'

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
  const { result, at } = await punch(email, today(), action)

  if (action === 'checkin') {
    return result === 'done'
      ? `:white_check_mark: Checked in at *${time(at)}*. Have a great day!`
      : `You already checked in today at *${time(at)}*.`
  }
  if (result === 'not-checked-in') return 'You have not checked in today. Tap *Check in* first.'
  if (result === 'already') return `You already checked out at *${time(at)}*.`
  return `:checkered_flag: Checked out at *${time(at)}*. See you ${await nextWorkday(today())}!`
}

// 'tomorrow', or 'on Monday' when the days in between are Sundays or holidays (e.g. checking out on Saturday).
async function nextWorkday(t) {
  const off = new Set((await sql`select date::text as d from holidays where date > ${t} and date <= ${addDays(t, 14)}`).map((h) => h.d))
  let d = addDays(t, 1)
  while (new Date(d + 'T00:00:00Z').getUTCDay() === 0 || off.has(d)) d = addDays(d, 1)
  return d === addDays(t, 1) ? 'tomorrow' : `on ${fmt(d, { weekday: 'long' })}`
}
