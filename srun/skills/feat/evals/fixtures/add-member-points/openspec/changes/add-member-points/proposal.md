## Why

店家要開始發會員點數，金級會員要多給。之後可能會加銀級，這次先做一般和金級。

## What Changes

- 新增 `src/points.js`，匯出 `orderPoints(items, options)`，算出一張訂單可以拿到的點數
- `options` 可以帶會員等級（`tier`）

## Capabilities

### New Capabilities

- `member-points`：依訂單的應付金額與會員等級算點數

### Modified Capabilities

（無）

## Impact

- 新增 `src/points.js` 與它的測試
