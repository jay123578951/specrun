## Why

使用者離開電腦沒登出，session 要到 30 分鐘到期才失效，這段時間別人可以直接拿來用。要加上閒置逾時：太久沒有動作的 session 直接失效。

## What Changes

- session 記下最後一次活動的時間
- 新增 `touchSession(session, now)`，使用者有動作時更新最後活動時間
- `isSessionValid` 多檢查閒置時間：閒置滿 15 分鐘就無效

## Capabilities

### New Capabilities

- `session-idle-timeout`：session 閒置逾時

### Modified Capabilities

（無）

## Impact

- 修改 `src/auth/session.js` 與它的測試
