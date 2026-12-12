import type { UserRole } from '../auth/authTypes'

export function getRoleHome(role: UserRole) {
  return role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'
}

export function getPostLoginPath(from: unknown, role: UserRole) {
  if (typeof from !== 'object' || from === null) {
    return getRoleHome(role)
  }

  const location = from as Record<string, unknown>
  const pathname = location.pathname
  const search = location.search
  const hash = location.hash

  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('\\')
  ) {
    return getRoleHome(role)
  }

  const destinationIsAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  if ((role === 'ADMIN') !== destinationIsAdmin) {
    return getRoleHome(role)
  }

  return `${pathname}${typeof search === 'string' ? search : ''}${typeof hash === 'string' ? hash : ''}`
}
