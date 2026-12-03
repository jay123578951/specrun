## ADDED Requirements

### Requirement: 折價券折抵金額

The system SHALL return the discount of a coupon code for a given amount: `SAVE100` gives 100 元 when the amount is at least 500 元, and 0 otherwise. An unknown code SHALL give 0 without throwing.

#### Scenario: 達到門檻

- **WHEN** 呼叫 `couponDiscount('SAVE100', 500)`
- **THEN** 回傳 100

#### Scenario: 沒達到門檻

- **WHEN** 呼叫 `couponDiscount('SAVE100', 499)`
- **THEN** 回傳 0

#### Scenario: 不認得的代碼

- **WHEN** 呼叫 `couponDiscount('NOPE', 5000)`
- **THEN** 回傳 0
