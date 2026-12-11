# exam-shop

小型訂單金額計算模組，純 JavaScript（ES modules），沒有任何相依套件。

## 指令

- 測試：`npm test`（Node 內建的 `node:test`，跑單一檔案用 `node --test <路徑>`）
- 這個專案沒有 lint，也沒有 typecheck

## 慣例

- 測試檔放在原始碼旁邊，檔名 `*.test.js`，用 `node:test` 的 `describe`／`it` 和 `node:assert/strict`
- 金額一律是整數（元）
