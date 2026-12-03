import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { orderTotal, subtotal } from './pricing.js'

describe('subtotal', () => {
  it('把每個品項的單價乘數量後加總', () => {
    assert.equal(subtotal([{ price: 100, qty: 2 }, { price: 50, qty: 3 }]), 350)
  })

  it('沒有品項時是 0', () => {
    assert.equal(subtotal([]), 0)
  })
})

describe('orderTotal', () => {
  it('小計 999 不打折', () => {
    assert.equal(orderTotal([{ price: 999, qty: 1 }]), 999)
  })

  it('小計 2000 打九折', () => {
    assert.equal(orderTotal([{ price: 500, qty: 4 }]), 1800)
  })
})
