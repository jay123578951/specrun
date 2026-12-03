## Why

店家要發折價券。結帳金額和收據都要能套用折價券。

## What Changes

- 新增 `src/coupon.js`，匯出 `couponDiscount(code, amount)`，算出一張折價券可以折多少
- `orderTotal(items, couponCode)` 與 `receiptLines(items, couponCode)` 多一個可省略的折價券代碼參數。沒給代碼時行為和現在完全一樣

## Capabilities

### New Capabilities

- `coupon`：折價券代碼與折抵金額

### Modified Capabilities

- `checkout`：應付金額與收據套用折價券

## Impact

- 新增 `src/coupon.js` 與它的測試
- 修改 `src/pricing.js`、`src/receipt.js`，既有呼叫方式不受影響
