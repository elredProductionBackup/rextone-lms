// Birthdays and work anniversaries falling on a given day. All dates are 'YYYY-MM-DD'.

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

// True if an annual date (birthday / joining day) lands on `today`. Feb 29 is celebrated on Feb 28 in non-leap years.
function sameDay(date, today) {
  const md = date.slice(5)
  const tmd = today.slice(5)
  if (md === tmd) return true
  return md === '02-29' && tmd === '02-28' && !isLeap(Number(today.slice(0, 4)))
}

export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

// employees: [{ email, name, birthday, joined_on }] -> [{ kind: 'birthday' | 'anniversary', email, name, years? }]
export function celebrationsOn(today, employees) {
  const year = Number(today.slice(0, 4))
  const out = []
  for (const e of employees) {
    if (e.birthday && sameDay(e.birthday, today)) out.push({ kind: 'birthday', email: e.email, name: e.name })
    if (e.joined_on && sameDay(e.joined_on, today)) {
      const years = year - Number(e.joined_on.slice(0, 4))
      if (years > 0) out.push({ kind: 'anniversary', email: e.email, name: e.name, years })
    }
  }
  return out
}

const BIRTHDAY_WISHES = [
  'Wishing you a fantastic year ahead! :tada:',
  'Have an amazing day and a wonderful year! :birthday:',
  'Hope your day is as awesome as you are! :confetti_ball:',
  'Cheers to another great year! :partying_face:',
]

// who: Slack mention (<@U123>) or bold name. pick: index for the greeting (passed in so it's testable).
export function celebrationMessage(c, who, pick = 0) {
  if (c.kind === 'birthday') {
    return `:birthday: Today is ${who}'s birthday! ${BIRTHDAY_WISHES[pick % BIRTHDAY_WISHES.length]}`
  }
  const yrs = `${c.years} year${c.years === 1 ? '' : 's'}`
  return `:tada: Happy ${ordinal(c.years)} work anniversary, ${who}! Thank you for ${yrs} with the team. :raised_hands:`
}
