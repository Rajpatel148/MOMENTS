import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getRoleHome } from '../routes/routeHelpers'

function PagePlaceholder({
  title,
  description = 'Route foundation only; page design will be implemented in a later phase.',
}: {
  title: string
  description?: string
}) {
  return (
    <section className="page-container section-spacing">
      <h1 className="page-heading">{title}</h1>
      <p className="body-small mt-base">{description}</p>
    </section>
  )
}

export function AdminDashboardPage() {
  return <PagePlaceholder title="Admin dashboard" />
}

export function AddEventPage() {
  return <PagePlaceholder title="Add event" />
}

export function EditEventPage() {
  return <PagePlaceholder title="Update event" />
}

export function UnauthorizedPage() {
  const { user } = useAuth()
  const destination = user ? getRoleHome(user.role) : '/'

  return (
    <section className="page-container section-spacing">
      <h1 className="page-heading">Unauthorized</h1>
      <p className="body-small mt-base">
        Your account does not have access to this area.
      </p>
      <Link className="nav-link mt-base" to={destination}>
        Continue
      </Link>
    </section>
  )
}

export function NotFoundPage() {
  return (
    <section className="page-container section-spacing">
      <h1 className="page-heading">Page not found</h1>
      <p className="body-small mt-base">
        The requested page does not exist.
      </p>
      <Link className="nav-link mt-base" to="/">
        Return home
      </Link>
    </section>
  )
}
