## ADDED Requirements

### Requirement: 訂單點數

The system SHALL compute the points of an order from its payable amount returned by `orderTotal(items)`: one point for every full 100 元, and the remainder under 100 元 earns no point.

#### Scenario: 應付金額不到 100 元

- **WHEN** 訂單只有一個品項，單價 99 元、數量 1
- **THEN** `orderPoints` 回傳 0

#### Scenario: 不到 1000 元不打折

- **WHEN** 訂單只有一個品項，單價 999 元、數量 1
- **THEN** `orderPoints` 回傳 9

#### Scenario: 打折後才算點數

- **WHEN** 訂單只有一個品項，單價 1500 元、數量 1（應付金額打九折後是 1350 元）
- **THEN** `orderPoints` 回傳 13

#### Scenario: 沒有品項

- **WHEN** 訂單沒有任何品項
- **THEN** `orderPoints` 回傳 0
