import { useEffect, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import type { UserRole } from '../auth/authTypes'
import AppLoader from '../components/common/AppLoader'
import { getPostLoginPath } from './routeHelpers'

export function RouteLoading() {
  return (
    <main className="page-container section-spacing">
      <AppLoader label="Loading your session" size="section" />
    </main>
  )
}

export function PublicRoute({ children }: { children: ReactNode }) {
  const { status, user, sessionNotice } = useAuth()
  const location = useLocation()
  const isSessionNotice =
    Boolean(sessionNotice) ||
    typeof location.state?.sessionMessage === 'string'

  if (status === 'loading') {
    return <RouteLoading />
  }

  if (status === 'authenticated' && user && !isSessionNotice) {
    return (
      <Navigate
        to={getPostLoginPath(location.state?.from, user.role)}
        replace
      />
    )
  }

  return children
}

export function ProtectedRoute({
  requiredRole,
}: {
  requiredRole?: UserRole
}) {
  const { status, user, initializationError } = useAuth()
  const location = useLocation()

  useEffect(() => {
    if (status === 'error' && initializationError) {
      toast.error(initializationError, { id: 'auth-initialization-error' })
    }
  }, [initializationError, status])

  if (status === 'loading') {
    return <RouteLoading />
  }

  if (status === 'error') {
    return (
      <main className="page-container section-spacing">
        <h1 className="page-heading">Session unavailable</h1>
        <Link className="nav-link" to="/login">
          Continue to login
        </Link>
      </main>
    )
  }

  if (!user || status !== 'authenticated') {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    )
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <Navigate
        to="/unauthorized"
        state={{ from: location }}
        replace
      />
    )
  }

  return <Outlet />
}

export function AdminRoute() {
  return <ProtectedRoute requiredRole="ADMIN" />
}
