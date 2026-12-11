import { refreshSession, revokeSession } from './session.js'

const sessions = new Map()

export function putSession(token, session) {
  sessions.set(token, session)
}

export function getSession(token) {
  return sessions.get(token)
}

export function handleLogout(token) {
  const session = sessions.get(token)
  if (session)
    sessions.set(token, revokeSession(session))
  return { status: 204 }
}

export function handleRefresh(token, now) {
  const session = sessions.get(token)
  if (!session)
    return { status: 401 }
  const refreshed = refreshSession(session, now)
  sessions.set(token, refreshed)
  return { status: 200, expiresAt: refreshed.expiresAt }
}
