export type UserRole = 'USER' | 'ADMIN'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  city?: string | null
  state?: string | null
  country?: string | null
}

export interface AuthSession {
  token: string
  user: AuthUser
}

export type AuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'error'

export function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const user = value as Record<string, unknown>

  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'USER' || user.role === 'ADMIN') &&
    (user.city === undefined || user.city === null || typeof user.city === 'string') &&
    (user.state === undefined || user.state === null || typeof user.state === 'string') &&
    (user.country === undefined || user.country === null || typeof user.country === 'string')
  )
}

export function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const session = value as Record<string, unknown>

  return (
    typeof session.token === 'string' &&
    session.token.length > 0 &&
    isAuthUser(session.user)
  )
}
