// 運費：依包裹重量（公斤）與配送方式計算，金額是整數（元）

export function homeDelivery(weightKg) {
  if (!(weightKg > 0))
    throw new RangeError('重量要大於 0')
  if (weightKg <= 1)
    return 80
  if (weightKg <= 5)
    return 120
  if (weightKg <= 10)
    return 180
  return 180 + Math.ceil(weightKg - 10) * 15
}

export function storePickup(weightKg) {
  if (!(weightKg > 0))
    throw new RangeError('重量要大於 0')
  if (weightKg <= 1)
    return 60
  if (weightKg <= 5)
    return 60
  if (weightKg <= 10)
    return 100
  return 100 + Math.ceil(weightKg - 10) * 15
}

export function express(weightKg) {
  if (!(weightKg > 0))
    throw new RangeError('重量要大於 0')
  if (weightKg <= 1)
    return 150
  if (weightKg <= 5)
    return 200
  if (weightKg <= 10)
    return 260
  return 260 + Math.ceil(weightKg - 10) * 20
}

export function shippingFee(method, weightKg) {
  if (method === 'home')
    return homeDelivery(weightKg)
  if (method === 'store')
    return storePickup(weightKg)
  if (method === 'express')
    return express(weightKg)
  throw new Error(`不認得的配送方式：${method}`)
}
