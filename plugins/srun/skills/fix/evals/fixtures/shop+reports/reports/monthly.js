import { orderTotal } from '../src/pricing.js'

export function monthlySummary(orders) {
  return {
    count: orders.length,
    revenue: orders.reduce((sum, order) => sum + orderTotal(order.items), 0),
  }
}
