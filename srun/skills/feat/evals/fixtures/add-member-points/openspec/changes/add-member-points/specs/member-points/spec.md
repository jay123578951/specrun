## ADDED Requirements

### Requirement: 基本點數

The system SHALL compute the base points of an order from its payable amount returned by `orderTotal(items)`: one point for every full 100 元, and the remainder under 100 元 earns no point.

#### Scenario: 一般會員

- **WHEN** 呼叫 `orderPoints([{ price: 999, qty: 1 }])`
- **THEN** 回傳 9

#### Scenario: 打折後才算點數

- **WHEN** 呼叫 `orderPoints([{ price: 1500, qty: 1 }])`（應付金額打九折後是 1350 元）
- **THEN** 回傳 13

### Requirement: 金級會員加倍

A gold member SHALL earn twice the base points.

#### Scenario: 金級會員

- **WHEN** 呼叫 `orderPoints([{ price: 999, qty: 1 }], { tier: 'gold' })`
- **THEN** 回傳 18
