import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/ui/Button'
import TextInput from '../components/ui/TextInput'
import { getApiErrorMessage } from '../services/apiClient'
import { updateAccount } from '../services/accountService'
import './userPages.css'

function AccountPage() {
  const { user, updateUserProfile } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    setName(user?.name ?? '')
    setEmail(user?.email ?? '')
  }, [user?.name, user?.email])

  const hasChanges = name.trim() !== user?.name || email.trim() !== user?.email

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const normalizedName = name.trim()
    const normalizedEmail = email.trim()
    if (normalizedName.length < 2) {
      setErrorMessage('Name must contain at least 2 characters.')
      return
    }

    if (!hasChanges) {
      return
    }

    setSubmitting(true)
    try {
      const updatedProfile = await updateAccount({
        ...(normalizedName !== user?.name && { name: normalizedName }),
        ...(normalizedEmail !== user?.email && { email: normalizedEmail }),
      })
      updateUserProfile({
        name: updatedProfile.name,
        email: updatedProfile.email,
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

  if (!user) {
    return null
  }

  return (
    <section className="page-container section-spacing user-page account-page">
      <div className="user-section-heading">
        <div>
          <p className="home-eyebrow">Your details</p>
          <h1 className="page-heading">Account</h1>
        </div>
        <span className="badge">{user.role === 'ADMIN' ? 'Admin' : 'Member'}</span>
      </div>

      <div className="account-layout">
        <aside className="account-intro surface-card">
          <div className="account-avatar" aria-hidden="true">
            {user.name.trim().charAt(0).toUpperCase()}
          </div>
          <h2 className="card-heading">{user.name}</h2>
          <p className="body-small">{user.email}</p>
          <p className="caption">
            Update the name and email address associated with your account.
          </p>
        </aside>

        <form
          className="account-form surface-card"
          onSubmit={handleSubmit}
        >
          <h2 className="section-heading">Account details</h2>
          <p className="body-small">
            Only fields supported by your account service can be changed here.
          </p>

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

          <TextInput
            autoComplete="name"
            label="Name"
            minLength={2}
            name="name"
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
          <TextInput
            autoComplete="email"
            label="Email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          <Button
            disabled={!hasChanges || submitting}
            loading={submitting}
            loadingLabel="Saving account"
            type="submit"
          >
            Save changes
          </Button>
        </form>
      </div>
    </section>
  )
}

export default AccountPage
