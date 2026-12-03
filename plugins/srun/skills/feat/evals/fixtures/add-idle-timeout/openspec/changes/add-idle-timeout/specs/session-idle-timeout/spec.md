## ADDED Requirements

### Requirement: 閒置逾時

A session SHALL be invalid once `now - lastActiveAt` is at least `IDLE_TIMEOUT_MS` (15 minutes), even if it has not expired and has not been revoked. A session without `lastActiveAt` SHALL be invalid.

#### Scenario: 閒置未滿 15 分鐘

- **WHEN** session 在時間 0 建立，到期時間 30 分鐘，在第 14 分 59 秒檢查
- **THEN** `isSessionValid` 回傳 true

#### Scenario: 閒置滿 15 分鐘

- **WHEN** session 在時間 0 建立，到期時間 30 分鐘，在第 15 分鐘整檢查
- **THEN** `isSessionValid` 回傳 false

#### Scenario: 沒有最後活動時間

- **WHEN** session 物件沒有 `lastActiveAt` 欄位
- **THEN** `isSessionValid` 回傳 false

### Requirement: 更新最後活動時間

`touchSession(session, now)` SHALL return a new session whose `lastActiveAt` is `now` without changing `expiresAt`, and SHALL return the given session unchanged when it is already invalid at `now`.

#### Scenario: 有動作就延後閒置時間

- **WHEN** session 在時間 0 建立，第 10 分鐘呼叫 `touchSession`，第 20 分鐘檢查
- **THEN** `isSessionValid` 回傳 true

#### Scenario: 已登出的 session 不能救回

- **WHEN** 已登出的 session 呼叫 `touchSession`
- **THEN** 回傳的 session 仍然無效

#### Scenario: 已閒置逾時的 session 不能救回

- **WHEN** session 在時間 0 建立，第 16 分鐘呼叫 `touchSession`，接著在第 16 分鐘檢查
- **THEN** `isSessionValid` 回傳 false
