import assert from 'node:assert/strict'
import { celebrationsOn, celebrationMessage, ordinal } from './celebrations.js'

const team = [
  { email: 'a@x.io', name: 'Asha', birthday: '1995-12-01', joined_on: '2023-12-01' },
  { email: 'b@x.io', name: 'Bilal', birthday: '1990-02-29', joined_on: '2026-12-01' }, // joined today: not an anniversary yet
  { email: 'c@x.io', name: 'Chen', birthday: null, joined_on: null },
]

assert.deepEqual(celebrationsOn('2026-12-01', team), [
  { kind: 'birthday', email: 'a@x.io', name: 'Asha' },
  { kind: 'anniversary', email: 'a@x.io', name: 'Asha', years: 3 },
])
assert.deepEqual(celebrationsOn('2027-02-28', team).map((c) => c.name), ['Bilal']) // Feb 29 birthday on Feb 28, non-leap year
assert.deepEqual(celebrationsOn('2028-02-28', team), []) // leap year: wait for Feb 29
assert.deepEqual(celebrationsOn('2028-02-29', team).map((c) => c.name), ['Bilal'])
assert.deepEqual(celebrationsOn('2026-06-15', team), [])

assert.equal(ordinal(1), '1st')
assert.equal(ordinal(2), '2nd')
assert.equal(ordinal(3), '3rd')
assert.equal(ordinal(11), '11th')
assert.equal(ordinal(22), '22nd')
assert.match(celebrationMessage({ kind: 'birthday' }, '*Asha*'), /Today is \*Asha\*'s birthday!/)
assert.match(celebrationMessage({ kind: 'anniversary', years: 1 }, '*Asha*'), /1st work anniversary, \*Asha\*! Thank you for 1 year /)
console.log('ok')
