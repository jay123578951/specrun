import { orderTotal, subtotal } from './pricing.js'

export function receiptLines(items) {
  const sum = subtotal(items)
  const total = orderTotal(items)
  const lines = items.map(item => `${item.name} x${item.qty}  ${item.price * item.qty}`)
  lines.push(`小計  ${sum}`)
  if (total !== sum)
    lines.push(`折扣  -${sum - total}`)
  lines.push(`應付  ${total}`)
  return lines
}
