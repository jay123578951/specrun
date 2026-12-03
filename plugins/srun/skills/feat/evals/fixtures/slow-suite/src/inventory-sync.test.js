import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { syncInventory } from './inventory-sync.js'

describe('syncInventory', () => {
  it('對帳完成後回報 synced', async () => {
    assert.deepEqual(await syncInventory(20000), { synced: true })
  })
})
