import crypto from 'node:crypto'

// Verifies a request really came from Slack (signing secret v0 scheme, 5 min replay window).
export function isValidSlackSignature({ secret, timestamp, body, signature, now = Date.now() / 1000 }) {
  if (!secret || !timestamp || !signature) return false
  if (Math.abs(now - Number(timestamp)) > 300) return false
  const expected = 'v0=' + crypto.createHmac('sha256', secret).update(`v0:${timestamp}:${body}`).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// Name shown on every bot message (needs the chat:write.customize scope), so it never depends on the Slack app settings.
export const BOT_NAME = 'Mark Attendance'

// Calls a Slack Web API method with the bot token. Objects (e.g. blocks) are sent as JSON strings.
export async function slackApi(method, params) {
  if (method === 'chat.postMessage') params = { username: BOT_NAME, ...params }
  const body = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
  const res = await fetch(`https://slack.com/api/${method}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}` },
    body,
  })
  const data = await res.json()
  if (!data.ok) throw new Error(`Slack ${method}: ${data.error}`)
  return data
}
