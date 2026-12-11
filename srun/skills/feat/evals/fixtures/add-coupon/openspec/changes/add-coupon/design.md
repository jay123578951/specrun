## Context

`orderTotal(items)` 已經有小計超過 1000 元打九折。收據由 `receiptLines(items)` 產生，依序是品項、小計、折扣（有折扣才印）、應付。

## Decisions

- 折價券目前只有一張：代碼 `SAVE100`，折 100 元，門檻 500 元。寫成 `src/coupon.js` 裡的一張對照表，之後加券只改表
- `couponDiscount(code, amount)`：`amount` 達到門檻（大於或等於）回傳折抵金額，沒達到回傳 0。代碼不在表裡也回傳 0，不丟錯
- 套用順序：先算超過 1000 元的九折，再拿九折後的金額判斷折價券門檻並扣掉折抵金額。應付金額最低是 0
- `orderTotal` 與 `receiptLines` 都呼叫 `couponDiscount`，不各自重算
- 收據：折價券有折到錢時，在「折扣」那一行之後、「應付」之前多印一行 `折價券  -{折抵金額}`；沒折到就不印
