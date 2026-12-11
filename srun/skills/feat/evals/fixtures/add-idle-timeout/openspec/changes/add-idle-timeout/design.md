## Context

`src/auth/session.js` 的 session 是普通物件：`{ userId, expiresAt, revoked }`。所有函式都回傳新物件，不改傳進來的那一個。

## Decisions

- session 多一個欄位 `lastActiveAt`。`createSession` 建立時設成 `now`
- 閒置上限寫成常數 `IDLE_TIMEOUT_MS = 15 * 60 * 1000` 並匯出
- `touchSession(session, now)` 回傳 `lastActiveAt` 換成 `now` 的新 session，不改到期時間。已登出或已失效的 session 不能用 touch 救回來：傳進來的 session 已經無效時，原樣回傳
- `isSessionValid(session, now)`：已登出、已到期、或 `now - lastActiveAt` 大於或等於 `IDLE_TIMEOUT_MS`，三者任一成立就無效
- 舊的 session 物件沒有 `lastActiveAt`（升級前建立的）一律視為無效，要求重新登入
