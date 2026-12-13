import { useState, type FormEvent } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import TextInput from '../components/ui/TextInput'
import { getApiErrorMessage } from '../services/apiClient'
import { register } from '../services/authService'
import './publicPages.css'

function SignupPage() {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const city = String(formData.get('city') ?? '').trim()
    const state = String(formData.get('state') ?? '').trim()
    const country = String(formData.get('country') ?? '').trim()

    if (!name || !email || !password) {
      toast.error('Name, email, and password are required.')
      return
    }

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters long.')
      return
    }

    setSubmitting(true)
    try {
      await register({
        name,
        email,
        password,
        ...(city && { city }),
        ...(state && { state }),
        ...(country && { country }),
      })
      navigate('/login', {
        replace: true,
        state: {
          successMessage: 'Account created. You can now log in.',
        },
      })
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Unable to create your account. Please try again.'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="public-form-section page-container section-spacing">
      <div className="public-form">
        {/* <p className="home-eyebrow">Make tonight yours</p> */}
        <h1 className="page-heading">Sign up</h1>
        <p className="body-small">
          Create an account to find and book your next event.
        </p>

        <form className="public-form__fields" onSubmit={handleSubmit}>
          <TextInput
            autoComplete="name"
            label="Name"
            name="name"
            required
            placeholder='alex'
          />
          <TextInput
            autoComplete="email"
            label="Email"
            name="email"
            required
            type="email"
            placeholder='alex@gmail.com'
          />
          <TextInput
            autoComplete="new-password"
            label="Password"
            minLength={8}
            name="password"
            required
            type="password"
            placeholder='******'
          />
          <div className="public-form__location">
            <TextInput autoComplete="address-level2" label="City" name="city"placeholder='Ahmedabad' />
            <TextInput
              autoComplete="address-level1"
              label="State"
              name="state"
              placeholder='Gujarat'
            />
            <TextInput
              autoComplete="country-name"
              label="Country"
              name="country"
              placeholder='India'
            />
          </div>
          <Button
            className="public-form__submit"
            disabled={submitting}
            loading={submitting}
            loadingLabel="Creating account"
            type="submit"
          >
            Create account
          </Button>
        </form>

        <p className="public-form__switch">
          Already have an account? <Link className='underline' to="/login">Log in</Link>
        </p>
      </div>
    </section>
  )
}

export default SignupPage
