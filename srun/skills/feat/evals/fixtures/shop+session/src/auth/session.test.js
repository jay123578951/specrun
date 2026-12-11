import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createSession, isSessionValid, revokeSession } from './session.js'

describe('isSessionValid', () => {
  it('還沒到期的 session 有效', () => {
    const session = createSession('u1', 1000, 500)
    assert.equal(isSessionValid(session, 1499), true)
  })

  it('到期的 session 無效', () => {
    const session = createSession('u1', 1000, 500)
    assert.equal(isSessionValid(session, 1500), false)
  })

  it('登出後的 session 無效', () => {
    const session = revokeSession(createSession('u1', 1000, 500))
    assert.equal(isSessionValid(session, 1001), false)
  })
})
