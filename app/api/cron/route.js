import sql from '../../../lib/db.js'
import { today, addDays, fmt } from '../../../lib/leave.js'
import { slackApi } from '../../../lib/slack.js'

async function post(text) {
  const res = await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error(`Slack ${res.status}: ${await res.text()}`)
}

function attendanceMessage(t) {
  const day = fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })
  return {
    channel: process.env.SLACK_ATTENDANCE_CHANNEL,
    text: `Attendance for ${day}`,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: `:sunny: *Good morning! Attendance for ${day}*\nTap a button to mark your attendance.` } },
      {
        type: 'actions',
        elements: [
          { type: 'button', style: 'primary', action_id: 'checkin', text: { type: 'plain_text', text: ':white_check_mark: Check in', emoji: true } },
          { type: 'button', action_id: 'checkout', text: { type: 'plain_text', text: ':checkered_flag: Check out', emoji: true } },
        ],
      },
    ],
  }
}

// Runs daily at 08:00 IST (vercel.json; Hobby plan fires 07:30-08:29 IST): attendance buttons, day-before holiday reminder, Monday digest.
export async function GET(req) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const t = today()
  const weekday = new Date(t + 'T00:00:00Z').getUTCDay()
  const sent = []

  const [holidayToday] = await sql`select 1 from holidays where date = ${t}`
  if (weekday !== 0 && weekday !== 6 && !holidayToday && process.env.SLACK_ATTENDANCE_CHANNEL) {
    await slackApi('chat.postMessage', attendanceMessage(t))
    sent.push('attendance')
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
