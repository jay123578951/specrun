import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { handleRefresh, putSession } from './routes.js'
import { createSession } from './session.js'

describe('handleRefresh', () => {
  it('沒有這個 token 時回 401', () => {
    assert.equal(handleRefresh('missing', 0).status, 401)
  })

  it('換發成功時回新的到期時間', () => {
    putSession('t1', createSession('u1', 0, 1000))
    const res = handleRefresh('t1', 500)
    assert.equal(res.status, 200)
    assert.ok(res.expiresAt > 500)
  })
})
