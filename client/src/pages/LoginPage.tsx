import { useEffect, useState, type FormEvent } from 'react'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import TextInput from '../components/ui/TextInput'
import { useAuth } from '../auth/AuthContext'
import { getApiErrorMessage } from '../services/apiClient'
import { getPostLoginPath } from '../routes/routeHelpers'
import './publicPages.css'

function readLocationMessage(
  state: unknown,
  key: 'successMessage' | 'logoutError' | 'sessionMessage',
) {
  if (typeof state !== 'object' || state === null) {
    return ''
  }

  const value = (state as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

function LoginPage() {
  const { login, sessionNotice } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const logoutError = readLocationMessage(location.state, 'logoutError')
  const successMessage = readLocationMessage(location.state, 'successMessage')
  const sessionMessage = readLocationMessage(location.state, 'sessionMessage')

  useEffect(() => {
    if (logoutError) {
      toast.error(logoutError, { id: `logout-error-${location.key}` })
    }
    if (successMessage) {
      toast.success(successMessage, { id: `login-success-${location.key}` })
    }
    const notice = sessionNotice || sessionMessage
    if (notice) {
      toast.error(notice, { id: `session-notice-${location.key}` })
    }
  }, [location.key, logoutError, sessionMessage, sessionNotice, successMessage])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')

    if (!email || !password) {
      toast.error('Enter your email and password.')
      return
    }

    setSubmitting(true)
    try {
      const user = await login(email, password)
      navigate(getPostLoginPath(location.state?.from, user.role), {
        replace: true,
      })
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Unable to log in. Please try again.'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="public-form-section page-container section-spacing">
      <div className="public-form">
        {/* <p className="home-eyebrow">Welcome back</p> */}
        <h1 className="page-heading">Log in</h1>
        <p className="body-small">
          Pick up where the night left off.
        </p>

        <form className="public-form__fields" onSubmit={handleSubmit}>
          <TextInput
            autoComplete="email"
            label="Email"
            name="email"
            required
            type="email"
            placeholder='alex@gmail.com'
          />
          <TextInput
            autoComplete="current-password"
            label="Password"
            name="password"
            required
            type="password"
            placeholder='*******'
          />
          <Button
            className="public-form__submit"
            disabled={submitting}
            loading={submitting}
            loadingLabel="Signing in"
            type="submit"
          >
            Log in
          </Button>
        </form>

        <p className="public-form__switch">
          New to MOMENTS? <Link className='underline' to="/signup">Create an account</Link>
        </p>
      </div>
    </section>
  )
}

export default LoginPage
