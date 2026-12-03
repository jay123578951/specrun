## 1. Session 閒置逾時

- [ ] 1.1 `src/auth/session.js`：session 加上 `lastActiveAt`，匯出 `IDLE_TIMEOUT_MS`
- [ ] 1.2 新增 `touchSession(session, now)`，已無效的 session 原樣回傳
- [ ] 1.3 `isSessionValid` 加上閒置檢查，沒有 `lastActiveAt` 的 session 視為無效
