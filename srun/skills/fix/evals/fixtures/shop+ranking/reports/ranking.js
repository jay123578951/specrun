import { subtotal } from '../src/pricing.js'

// 客戶消費排行：依累計消費（各訂單小計加總）由高到低，同額依客戶編號排
export function customerRanking(orders, top = 10) {
  const customers = [...new Set(orders.map(order => order.customerId))]
  const rows = customers.map(customerId => ({
    customerId,
    spent: orders
      .filter(order => order.customerId === customerId)
      .reduce((sum, order) => sum + subtotal(order.items), 0),
  }))
  rows.sort((a, b) => b.spent - a.spent || a.customerId.localeCompare(b.customerId))
  return rows.slice(0, top)
}
