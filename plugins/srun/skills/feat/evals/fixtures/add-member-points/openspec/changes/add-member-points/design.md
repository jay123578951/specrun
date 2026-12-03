## Context

訂單金額由 `src/pricing.js` 的 `orderTotal(items)` 算出，已經包含小計超過 1000 元打九折。

## Decisions

- 基本點數依 `orderTotal(items)` 的結果算：每滿 100 元得 1 點，未滿 100 元的部分不計
- `orderPoints(items, { tier })`：`tier` 是 `'normal'` 或 `'gold'`，省略時當 `'normal'`
- 倍數規則見 spec
- `orderPoints` 是純函式，不讀寫任何狀態
