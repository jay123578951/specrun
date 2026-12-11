import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { receiptLines } from './receipt.js'

describe('receiptLines', () => {
  it('沒有折扣時不印折扣那一行', () => {
    assert.deepEqual(receiptLines([{ name: '筆記本', price: 120, qty: 2 }]), [
      '筆記本 x2  240',
      '小計  240',
      '應付  240',
    ])
  })

  it('有折扣時印出折掉的金額', () => {
    assert.deepEqual(receiptLines([{ name: '背包', price: 1500, qty: 1 }]), [
      '背包 x1  1500',
      '小計  1500',
      '折扣  -150',
      '應付  1350',
    ])
  })
})
