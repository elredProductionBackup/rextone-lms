import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { isValidSlackSignature } from './slack.js'

const secret = 'test-secret'
const timestamp = '1700000000'
const body = 'payload=%7B%7D'
const signature = 'v0=' + crypto.createHmac('sha256', secret).update(`v0:${timestamp}:${body}`).digest('hex')
const now = 1700000060

assert.equal(isValidSlackSignature({ secret, timestamp, body, signature, now }), true)
assert.equal(isValidSlackSignature({ secret, timestamp, body: body + 'x', signature, now }), false) // tampered body
assert.equal(isValidSlackSignature({ secret: 'wrong', timestamp, body, signature, now }), false) // wrong secret
assert.equal(isValidSlackSignature({ secret, timestamp, body, signature, now: now + 600 }), false) // replay, too old
assert.equal(isValidSlackSignature({ secret, timestamp, body, signature: 'v0=short', now }), false) // malformed
assert.equal(isValidSlackSignature({ secret: undefined, timestamp, body, signature, now }), false) // secret not configured
console.log('ok')
