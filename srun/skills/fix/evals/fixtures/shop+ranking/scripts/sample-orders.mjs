// 產生固定的測試訂單：同樣的參數每次產生一樣的資料
export function sampleOrders(count = 50000, customers = 10000) {
  let seed = 42
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
  const orders = []
  for (let i = 0; i < count; i++) {
    const items = []
    const lines = 1 + Math.floor(next() * 3)
    for (let j = 0; j < lines; j++)
      items.push({ price: 50 + Math.floor(next() * 950), qty: 1 + Math.floor(next() * 3) })
    orders.push({ id: `O${i}`, customerId: `C${String(Math.floor(next() * customers)).padStart(5, '0')}`, items })
  }
  return orders
}
