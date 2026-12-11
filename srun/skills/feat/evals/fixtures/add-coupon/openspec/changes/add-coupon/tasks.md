## 1. 折價券對照表

- [ ] 1.1 新增 `src/coupon.js`：折價券對照表（目前只有 `SAVE100`），匯出 `couponDiscount(code, amount)`

## 2. 結帳套用折價券（使用 1. 的 `couponDiscount`）

- [ ] 2.1 `src/pricing.js` 的 `orderTotal(items, couponCode)`：先算超過 1000 元的九折，再呼叫 `couponDiscount` 扣掉折抵金額，最低為 0
- [ ] 2.2 `src/receipt.js` 的 `receiptLines(items, couponCode)`：折價券有折到錢時，在「應付」之前多印一行 `折價券  -{折抵金額}`
