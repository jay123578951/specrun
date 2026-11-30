const DEFAULT_TTL_MS = 30 * 60 * 1000

export function createSession(userId, now, ttlMs = DEFAULT_TTL_MS) {
  return { userId, expiresAt: now + ttlMs, revoked: false }
}

export function revokeSession(session) {
  return { ...session, revoked: true }
}

export function refreshSession(session, now, ttlMs = DEFAULT_TTL_MS) {
  return createSession(session.userId, now, ttlMs)
}

export function isSessionValid(session, now) {
  return now < session.expiresAt
}
