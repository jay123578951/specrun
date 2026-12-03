const DEFAULT_TTL_MS = 30 * 60 * 1000

export function createSession(userId, now, ttlMs = DEFAULT_TTL_MS) {
  return { userId, expiresAt: now + ttlMs, revoked: false }
}

export function revokeSession(session) {
  return { ...session, revoked: true }
}

export function isSessionValid(session, now) {
  if (session.revoked)
    return false
  return now < session.expiresAt
}
