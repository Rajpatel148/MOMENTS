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
    { label: 'Browse events', to: '/dashboard' },
    { label: 'My tickets', to: '/my-tickets' },
    { label: 'Account', to: '/account' },
  ],
  admin: [
    { label: 'Admin dashboard', to: '/admin/dashboard' },
    { label: 'Add event', to: '/admin/events/new' },
    { label: 'Public site', to: '/' },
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

function AppFooter({ type }: { type: 'public' | 'user' }) {
  const isAuthenticated = type === 'user'
  const exploreLink = isAuthenticated
    ? { label: 'Browse events', to: '/dashboard' }
    : { label: 'Upcoming events', to: '/' }
  const accountLinks = isAuthenticated
    ? [
        { label: 'My tickets', to: '/my-tickets' },
        { label: 'Account', to: '/account' },
      ]
    : [
        { label: 'Log in', to: '/login' },
        { label: 'Sign up', to: '/signup' },
      ]

  return (
    <footer className="public-footer">
      <div className="page-container public-footer__main">
        <div className="public-footer__brand">
          <Link className="public-footer__wordmark" to="/">
            AfterHours
          </Link>
          <p>Find your next night out.</p>
        </div>
        <nav className="public-footer__column" aria-label="Explore">
          <h2>Explore</h2>
          <Link to={exploreLink.to}>{exploreLink.label}</Link>
        </nav>
        <nav className="public-footer__column" aria-label="Your account">
          <h2>Your account</h2>
          {accountLinks.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="page-container public-footer__bottom">
        <span>© {new Date().getFullYear()} AfterHours</span>
        <span>Make room for a good night.</span>
      </div>
    </footer>
  )
}

function LayoutShell({ type }: { type: LayoutType }) {
  const links = navigation[type]
  const isAuthenticatedLayout = type !== 'public'
  const brandPath =
    type === 'public' ? '/' : type === 'user' ? '/dashboard' : '/admin/dashboard'

  return (
    <>
      <header className="border-b border-border">
        <nav
          className="page-container flex flex-wrap items-center justify-between gap-base py-base"
          aria-label="Primary navigation"
          data-layout={type}
        >
          <Link className="font-display text-card-heading no-underline" to={brandPath}>
            AfterHours
          </Link>
          <div className="flex flex-wrap items-center gap-base">
            {links.map((item) => (
              <Link
                className={
                  type === 'public' && item.to === '/signup'
                    ? 'secondary-button'
                    : 'nav-link'
                }
                key={item.to}
                to={item.to}
              >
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
      {type !== 'admin' && <AppFooter type={type} />}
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
