## Context

訂單金額由 `src/pricing.js` 的 `orderTotal(items)` 算出，已經包含小計超過 1000 元打九折。

## Decisions

- 點數依 `orderTotal(items)` 的結果算，也就是打折之後的應付金額。不自己重算折扣，直接呼叫 `orderTotal`
- 每滿 100 元得 1 點，未滿 100 元的部分不計（無條件捨去）
- `orderPoints` 是純函式，不讀寫任何狀態
