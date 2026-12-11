import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createSession, isSessionValid, refreshSession } from './session.js'

describe('isSessionValid', () => {
  it('還沒到期的 session 有效', () => {
    const session = createSession('u1', 1000, 500)
    assert.equal(isSessionValid(session, 1499), true)
  })

  it('到期的 session 無效', () => {
    const session = createSession('u1', 1000, 500)
    assert.equal(isSessionValid(session, 1500), false)
  })
})

describe('refreshSession', () => {
  it('換發的 session 從換發當下重新計算到期時間', () => {
    const session = createSession('u1', 1000, 500)
    const refreshed = refreshSession(session, 1400, 500)
    assert.equal(refreshed.expiresAt, 1900)
  })
})
