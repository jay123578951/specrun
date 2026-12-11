export const DISCOUNT_THRESHOLD = 1000
export const DISCOUNT_RATE = 0.9

export function subtotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0)
}

export function orderTotal(items) {
  const sum = subtotal(items)
  if (sum > DISCOUNT_THRESHOLD)
    return Math.round(sum * DISCOUNT_RATE)
  return sum
}
