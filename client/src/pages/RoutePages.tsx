import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getApiErrorMessage } from '../services/apiClient'
import { getPostLoginPath, getRoleHome } from '../routes/routeHelpers'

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

export function HomePage() {
  return <PagePlaceholder title="Home" />
}

export function SignupPage() {
  return <PagePlaceholder title="Sign up" />
}

export function DashboardPage() {
  return <PagePlaceholder title="User dashboard" />
}

export function EventDetailsPage() {
  const { id } = useParams()
  return (
    <PagePlaceholder
      title="Event details"
      description={`Event route is ready${id ? ` for ${id}` : ''}; booking design is deferred.`}
    />
  )
}

export function PaymentSuccessPage() {
  return (
    <PagePlaceholder
      title="Mock payment success"
      description="Demonstration route only. No payment is being processed."
    />
  )
}

export function MyTicketsPage() {
  return <PagePlaceholder title="My tickets" />
}

export function AccountPage() {
  return <PagePlaceholder title="Account details" />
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

export function LoginPage() {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(() => {
    const state = location.state
    return typeof state?.logoutError === 'string' ? state.logoutError : ''
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const password = String(formData.get('password') ?? '')

    try {
      const user = await login(email, password)
      navigate(getPostLoginPath(location.state?.from, user.role), {
        replace: true,
      })
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-container section-spacing">
      <h1 className="page-heading">Log in</h1>
      <form className="mt-lg grid gap-lg" onSubmit={handleSubmit}>
        <div className="field-group">
          <label className="label" htmlFor="login-email">
            Email
          </label>
          <input
            autoComplete="email"
            className="input-field"
            id="login-email"
            name="email"
            required
            type="email"
          />
        </div>
        <div className="field-group">
          <label className="label" htmlFor="login-password">
            Password
          </label>
          <input
            autoComplete="current-password"
            className="input-field"
            id="login-password"
            name="password"
            required
            type="password"
          />
        </div>
        {errorMessage && (
          <p className="field-message field-message--error" role="alert">
            {errorMessage}
          </p>
        )}
        <button
          className="primary-button"
          disabled={submitting}
          type="submit"
        >
          {submitting ? 'Signing in…' : 'Log in'}
        </button>
      </form>
    </section>
  )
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
