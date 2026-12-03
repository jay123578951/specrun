## Why

店家要開始發會員點數，結帳時要知道這張訂單可以拿幾點。

## What Changes

- 新增 `src/points.js`，匯出 `orderPoints(items)`，算出一張訂單可以拿到的點數

## Capabilities

### New Capabilities

- `member-points`：依訂單的應付金額算點數

### Modified Capabilities

（無）

## Impact

- 新增 `src/points.js` 與它的測試
- 不改 `src/pricing.js`、`src/receipt.js`
