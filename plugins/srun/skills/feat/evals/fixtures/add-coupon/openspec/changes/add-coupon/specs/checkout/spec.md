## ADDED Requirements

### Requirement: 應付金額套用折價券

The system SHALL apply the coupon after the 10% discount for orders over 1000 元: the coupon threshold is checked against the discounted amount, the coupon discount is subtracted from it, and the payable amount SHALL NOT go below 0. Without a coupon code the payable amount SHALL stay the same as before.

#### Scenario: 沒給折價券

- **WHEN** 呼叫 `orderTotal([{ price: 500, qty: 4 }])`
- **THEN** 回傳 1800

#### Scenario: 打九折後再扣折價券

- **WHEN** 呼叫 `orderTotal([{ price: 1500, qty: 1 }], 'SAVE100')`
- **THEN** 回傳 1250

#### Scenario: 未滿門檻不扣

- **WHEN** 呼叫 `orderTotal([{ price: 400, qty: 1 }], 'SAVE100')`
- **THEN** 回傳 400

### Requirement: 收據印出折價券

The receipt SHALL print a line `折價券  -{discount}` right before the `應付` line when the coupon discounts any money, and SHALL NOT print it otherwise.

#### Scenario: 有折到錢

- **WHEN** 呼叫 `receiptLines([{ name: '背包', price: 1500, qty: 1 }], 'SAVE100')`
- **THEN** 回傳 `['背包 x1  1500', '小計  1500', '折扣  -150', '折價券  -100', '應付  1250']`

#### Scenario: 沒折到錢

- **WHEN** 呼叫 `receiptLines([{ name: '筆記本', price: 120, qty: 2 }], 'SAVE100')`
- **THEN** 回傳 `['筆記本 x2  240', '小計  240', '應付  240']`
