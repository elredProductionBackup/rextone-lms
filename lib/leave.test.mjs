import assert from 'node:assert/strict'
import { countLeaveDays, addDays } from './leave.js'

assert.equal(countLeaveDays('2026-12-01', '2026-12-03'), 3) // Tue-Thu
assert.equal(countLeaveDays('2026-12-04', '2026-12-07'), 2) // Fri-Mon spans weekend
assert.equal(countLeaveDays('2026-12-24', '2026-12-25', new Set(['2026-12-25'])), 1) // holiday
assert.equal(countLeaveDays('2026-12-01', '2026-12-01'), 1) // single day
assert.equal(countLeaveDays('2026-12-05', '2026-12-06'), 0) // weekend only
assert.equal(addDays('2026-12-31', 1), '2027-01-01')
console.log('ok')
