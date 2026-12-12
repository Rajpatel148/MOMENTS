import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { getApiErrorMessage } from '../../services/apiClient'

type LayoutType = 'public' | 'user' | 'admin'

interface NavigationItem {
  label: string
  to: string
}

const navigation: Record<LayoutType, NavigationItem[]> = {
  public: [
    { label: 'Home', to: '/' },
    { label: 'Log in', to: '/login' },
    { label: 'Sign up', to: '/signup' },
  ],
  user: [
    { label: 'Home', to: '/' },
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'My tickets', to: '/my-tickets' },
    { label: 'Account', to: '/account' },
  ],
  admin: [
    { label: 'Home', to: '/' },
    { label: 'Admin dashboard', to: '/admin/dashboard' },
    { label: 'Add event', to: '/admin/events/new' },
  ],
}

function LogoutButton() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Logout request failed:', error)
      navigate('/login', {
        replace: true,
        state: { logoutError: getApiErrorMessage(error) },
      })
    }
  }

  return (
    <button className="secondary-button" type="button" onClick={handleLogout}>
      Log out
    </button>
  )
}

function LayoutShell({ type }: { type: LayoutType }) {
  const links = navigation[type]
  const isAuthenticatedLayout = type !== 'public'

  return (
    <>
      <header className="border-b border-border">
        <nav
          className="page-container flex flex-wrap items-center justify-between gap-base py-base"
          aria-label="Primary navigation"
          data-layout={type}
        >
          <Link
            className="font-display text-card-heading no-underline"
            to="/"
          >
            Tikit
          </Link>
          <div className="flex flex-wrap items-center gap-base">
            {links.map((item) => (
              <Link className="nav-link" key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
            {isAuthenticatedLayout && <LogoutButton />}
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}

export function PublicLayout() {
  return <LayoutShell type="public" />
}

export function UserLayout() {
  return <LayoutShell type="user" />
}

export function AdminLayout() {
  return <LayoutShell type="admin" />
}
