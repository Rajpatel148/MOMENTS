import { useState, type FormEvent } from 'react'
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
  const [errorMessage, setErrorMessage] = useState(() =>
    readLocationMessage(location.state, 'logoutError'),
  )
  const [successMessage] = useState(() =>
    readLocationMessage(location.state, 'successMessage'),
  )
  const [sessionMessage] = useState(() =>
    readLocationMessage(location.state, 'sessionMessage'),
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')

    if (!email || !password) {
      setErrorMessage('Enter your email and password.')
      return
    }

    setSubmitting(true)
    try {
      const user = await login(email, password)
      navigate(getPostLoginPath(location.state?.from, user.role), {
        replace: true,
      })
    } catch (error) {
      setErrorMessage(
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

        {successMessage && (
          <p className="form-success" role="status">
            {successMessage}
          </p>
        )}
        {(sessionNotice || sessionMessage) && (
          <p className="text-warning" role="status">
            {sessionNotice || sessionMessage}
          </p>
        )}
        {errorMessage && (
          <p className="field-message field-message--error" role="alert">
            {errorMessage}
          </p>
        )}

        <form className="public-form__fields" onSubmit={handleSubmit}>
          <TextInput
            autoComplete="email"
            label="Email"
            name="email"
            required
            type="email"
          />
          <TextInput
            autoComplete="current-password"
            label="Password"
            name="password"
            required
            type="password"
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
