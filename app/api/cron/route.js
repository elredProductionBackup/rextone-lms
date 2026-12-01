import sql from '../../../lib/db.js'
import { today, addDays, fmt } from '../../../lib/leave.js'
import { slackApi } from '../../../lib/slack.js'
import { celebrationsOn, celebrationMessage } from '../../../lib/celebrations.js'

async function post(text) {
  const res = await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error(`Slack ${res.status}: ${await res.text()}`)
}

const checkinButton = { type: 'button', style: 'primary', action_id: 'checkin', text: { type: 'plain_text', text: ':white_check_mark: Check in', emoji: true } }
const checkoutButton = { type: 'button', action_id: 'checkout', text: { type: 'plain_text', text: ':checkered_flag: Check out', emoji: true } }

// Morning: Check in + Check out. Evening: Check out only.
function attendanceMessage(t, evening) {
  const day = fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })
  const text = evening ? `Check out for ${day}` : `Attendance for ${day}`
  return {
    channel: process.env.SLACK_ATTENDANCE_CHANNEL,
    text,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: `*${text}*\n${evening ? 'Heading out? Tap to check out.' : 'Tap a button to mark your attendance.'}` } },
      { type: 'actions', elements: evening ? [checkoutButton] : [checkinButton, checkoutButton] },
    ],
  }
}

// Two daily runs (vercel.json; Hobby plan fires within the hour):
//   /api/cron              08:00 IST: attendance buttons, birthdays/anniversaries, day-before holiday reminder, Monday digest
//   /api/cron?run=evening  17:00 IST: check-out reminder
export async function GET(req) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const t = today()
  const weekday = new Date(t + 'T00:00:00Z').getUTCDay()
  const evening = new URL(req.url).searchParams.get('run') === 'evening'
  const sent = []

  const [holidayToday] = await sql`select 1 from holidays where date = ${t}`
  if (weekday !== 0 && weekday !== 6 && !holidayToday && process.env.SLACK_ATTENDANCE_CHANNEL) {
    await slackApi('chat.postMessage', attendanceMessage(t, evening))
    sent.push(evening ? 'checkout' : 'attendance')
  }
  if (evening) return Response.json({ sent })

  // Birthdays and work anniversaries, every day (weekends too), to #general. Mentions the person if Slack knows their email.
  if (process.env.SLACK_GENERAL_CHANNEL) {
    const team = await sql`select email, name, birthday::text, joined_on::text from employees
                           where birthday is not null or joined_on is not null`
    for (const [i, c] of celebrationsOn(t, team).entries()) {
      const who = await slackApi('users.lookupByEmail', { email: c.email }).then((r) => `<@${r.user.id}>`, () => `*${c.name || c.email}*`)
      const text = celebrationMessage(c, who, Number(t.slice(8)) + i)
      await slackApi('chat.postMessage', { channel: process.env.SLACK_GENERAL_CHANNEL, text })
      sent.push(text)
    }
  }

  // Day-before reminder, on working days only. Friday also covers Sat-Mon, so a Monday holiday isn't announced on Sunday.
  if (weekday !== 0 && weekday !== 6) {
    const soon = await sql`select date::text as d, name from holidays
                           where date between ${addDays(t, 1)} and ${addDays(t, weekday === 5 ? 3 : 1)} order by date`
    for (const h of soon) {
      const when = h.d === addDays(t, 1) ? `Tomorrow (${fmt(h.d)})` : fmt(h.d, { weekday: 'long', day: 'numeric', month: 'short' })
      const msg = `:palm_tree: *Reminder:* ${when} is a holiday for *${h.name}*. Enjoy the day off!`
      await post(msg)
      sent.push(msg)
    }
  }

  if (weekday === 1) {
    const week = await sql`select date::text as d, name from holidays where date between ${t} and ${addDays(t, 6)} order by date`
    if (week.length) {
      const msg = ':calendar: *Holidays this week*\n' + week.map((h) => `• ${fmt(h.d)}: ${h.name}`).join('\n')
      await post(msg)
      sent.push(msg)
    }
  }

  return Response.json({ sent })
}
