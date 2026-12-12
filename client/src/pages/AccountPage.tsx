import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/ui/Button'
import TextInput from '../components/ui/TextInput'
import { getApiErrorMessage } from '../services/apiClient'
import { updateAccount } from '../services/accountService'
import './userPages.css'

type AccountField = 'name' | 'email' | 'city' | 'state' | 'country'
type FieldErrors = Partial<Record<AccountField, string>>

function normalizeLocation(value: string) {
  return value.trim() || null
}

function AccountPage() {
  const { user, updateUserProfile } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [city, setCity] = useState(user?.city ?? '')
  const [state, setState] = useState(user?.state ?? '')
  const [country, setCountry] = useState(user?.country ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    setName(user?.name ?? '')
    setEmail(user?.email ?? '')
    setCity(user?.city ?? '')
    setState(user?.state ?? '')
    setCountry(user?.country ?? '')
  }, [user?.name, user?.email, user?.city, user?.state, user?.country])

  const normalizedName = name.trim()
  const normalizedEmail = email.trim().toLowerCase()
  const normalizedCity = normalizeLocation(city)
  const normalizedState = normalizeLocation(state)
  const normalizedCountry = normalizeLocation(country)
  const hasChanges = Boolean(
    user &&
      (normalizedName !== user.name ||
        normalizedEmail !== user.email.toLowerCase() ||
        normalizedCity !== (user.city ?? null) ||
        normalizedState !== (user.state ?? null) ||
        normalizedCountry !== (user.country ?? null)),
  )

  function clearFeedback(field?: AccountField) {
    setSuccessMessage('')
    setErrorMessage('')
    if (field) {
      setFieldErrors((previous) => ({ ...previous, [field]: undefined }))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || submitting) {
      return
    }

    clearFeedback()
    const errors: FieldErrors = {}
    if (normalizedName.length < 2 || normalizedName.length > 100) {
      errors.name = 'Name must contain 2 to 100 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      errors.email = 'Enter a valid email address.'
    }
    for (const [field, value] of [
      ['city', normalizedCity],
      ['state', normalizedState],
      ['country', normalizedCountry],
    ] as const) {
      if (value !== null && (value.length < 2 || value.length > 100)) {
        errors[field] = `${field[0].toUpperCase()}${field.slice(1)} must contain 2 to 100 characters.`
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setErrorMessage('Please review the highlighted fields.')
      return
    }

    if (!hasChanges) {
      return
    }

    setSubmitting(true)
    try {
      const updatedProfile = await updateAccount({
        ...(normalizedName !== user.name && { name: normalizedName }),
        ...(normalizedEmail !== user.email.toLowerCase() && {
          email: normalizedEmail,
        }),
        ...(normalizedCity !== (user.city ?? null) && { city: normalizedCity }),
        ...(normalizedState !== (user.state ?? null) && {
          state: normalizedState,
        }),
        ...(normalizedCountry !== (user.country ?? null) && {
          country: normalizedCountry,
        }),
      })
      updateUserProfile({
        name: updatedProfile.name,
        email: updatedProfile.email,
        city: updatedProfile.city,
        state: updatedProfile.state,
        country: updatedProfile.country,
      })
      setSuccessMessage('Your account details have been saved.')
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Your account details could not be saved. Please try again.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleReset() {
    if (!user) {
      return
    }
    setName(user.name)
    setEmail(user.email)
    setCity(user.city ?? '')
    setState(user.state ?? '')
    setCountry(user.country ?? '')
    setFieldErrors({})
    setErrorMessage('')
    setSuccessMessage('')
  }

  if (!user) {
    return null
  }

  const location = [user.city, user.state, user.country]
    .filter((value): value is string => Boolean(value))
    .join(', ')

  return (
    <section className="page-container section-spacing user-page account-page mt-5">
      <header className="account-page__heading">
        <div>
          <h1 className="page-heading">Account details</h1>
        </div>
        <span className="badge">{user.role === 'ADMIN' ? 'Admin' : 'Member'}</span>
      </header>

      <div className="account-layout">
        <aside className="account-intro surface-card">
          <div className="account-intro__identity">
            <div className="account-avatar" aria-hidden="true">
              {user.name.trim().charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="caption">YOUR PROFILE</p>
              <h2 className="card-heading">{user.name}</h2>
            </div>
          </div>
          <div className="account-intro__details">
            <div>
              <span className="account-intro__label">Email address</span>
              <p className="body-small">{user.email}</p>
            </div>
            <div>
              <span className="account-intro__label">Location</span>
              <p className="body-small">{location || 'Add your location'}</p>
            </div>
          </div>
        </aside>

        <form
          className="account-form surface-card"
          noValidate
          onSubmit={handleSubmit}
        >
          <div className="account-form__heading">
            <h2 className="section-heading">Personal information</h2>
          </div>

          {successMessage && (
            <p className="form-success" role="status">
              {successMessage}
            </p>
          )}
          {errorMessage && (
            <p className="field-message field-message--error" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="account-form__fields account-form__fields--personal">
            <TextInput
              autoComplete="name"
              error={fieldErrors.name}
              label="Name"
              maxLength={100}
              minLength={2}
              name="name"
              onChange={(event) => {
                setName(event.target.value)
                clearFeedback('name')
              }}
              required
              value={name}
            />
            <TextInput
              autoComplete="email"
              error={fieldErrors.email}
              label="Email"
              name="email"
              onChange={(event) => {
                setEmail(event.target.value)
                clearFeedback('email')
              }}
              required
              type="email"
              value={email}
            />
          </div>

          <section className="account-form__location" aria-labelledby="location-heading">
            <div className="account-form__section-heading">
              <h3 id="location-heading">Location</h3>
            </div>
            <div className="account-form__fields account-form__fields--location">
              <TextInput
                autoComplete="address-level2"
                error={fieldErrors.city} 
                label="City"
                maxLength={100}
                minLength={2}
                name="city"
                onChange={(event) => {
                  setCity(event.target.value)
                  clearFeedback('city')
                }}
                value={city}
              />
              <TextInput
                autoComplete="address-level1"
                error={fieldErrors.state}
                label="State"
                maxLength={100}
                minLength={2}
                name="state"
                onChange={(event) => {
                  setState(event.target.value)
                  clearFeedback('state')
                }}
                value={state}
              />
              <TextInput
                autoComplete="country-name"
                error={fieldErrors.country}
                label="Country"
                maxLength={100}
                minLength={2}
                name="country"
                onChange={(event) => {
                  setCountry(event.target.value)
                  clearFeedback('country')
                }}
                value={country}
              />
            </div>
          </section>

          <div className="account-form__actions">
            <Button
              disabled={!hasChanges || submitting}
              loading={submitting}
              loadingLabel="Saving account"
              type="submit"
            >
              Save changes
            </Button>
            <Button
              disabled={!hasChanges || submitting}
              onClick={handleReset}
              type="button"
              variant="secondary"
            >
              Reset
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default AccountPage
