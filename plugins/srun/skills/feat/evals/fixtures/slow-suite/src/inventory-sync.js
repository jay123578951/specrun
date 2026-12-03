// 跟倉儲系統對帳庫存。真實環境會連到倉儲 API，這裡只回傳固定結果。
export async function syncInventory(delayMs) {
  await new Promise(resolve => setTimeout(resolve, delayMs))
  return { synced: true }
}
