import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAdminApiError } from './useAdminApiError'
import AppLoader from '../../components/common/AppLoader'
import Button from '../../components/ui/Button'
import {
  createAdminEvent,
  updateAdminEvent,
  type AdminEventInput,
} from '../../services/adminEventService'
import { getApiErrorMessage } from '../../services/apiClient'
import { getEventById, type EventRecord } from '../../services/eventService'
import AdminEventForm from './AdminEventForm'
import './adminPages.css'

type EventFormMode = 'create' | 'edit'

function AdminEventFormPage({ mode }: { mode: EventFormMode }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const handleAdminApiError = useAdminApiError()
  const [event, setEvent] = useState<EventRecord | null>(null)
  const [loading, setLoading] = useState(mode === 'edit')
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const submittingRef = useRef(false)

  useEffect(() => {
    if (mode !== 'edit') {
      return
    }

    if (!id) {
      setNotFound(true)
      setLoading(false)
      return
    }

    const eventId = id
    const controller = new AbortController()
    setLoading(true)
    setNotFound(false)
    setLoadError('')

    async function loadEvent() {
      try {
        const foundEvent = await getEventById(eventId, controller.signal)
        if (!controller.signal.aborted) {
          setEvent(foundEvent)
          setNotFound(foundEvent === null)
        }
      } catch (error) {
        if (!controller.signal.aborted && !handleAdminApiError(error)) {
          setEvent(null)
          setLoadError(
            getApiErrorMessage(
              error,
              'Event details could not be loaded. Please try again.',
            ),
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadEvent()
    return () => controller.abort()
  }, [handleAdminApiError, id, mode, retryCount])

  async function handleSubmit(input: AdminEventInput) {
    if (submittingRef.current) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError('')

    try {
      let savedEvent: EventRecord
      if (mode === 'create') {
        savedEvent = await createAdminEvent(input)
      } else if (id) {
        savedEvent = await updateAdminEvent(id, input)
      } else {
        setSubmitError('This event cannot be updated without its database ID.')
        return
      }

      const action = mode === 'create' ? 'created' : 'updated'
      navigate('/admin/dashboard', {
        replace: true,
        state: {
          adminNotice: `${savedEvent.name} was ${action}.`,
        },
      })
    } catch (error) {
      if (!handleAdminApiError(error)) {
        setSubmitError(
          getApiErrorMessage(
            error,
            `The event could not be ${mode === 'create' ? 'created' : 'updated'}.`,
          ),
        )
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const isCreate = mode === 'create'

  return (
    <section className="page-container section-spacing admin-page">
      <Link className="nav-link" to="/admin/dashboard">
        Admin dashboard
      </Link>
      <header className="admin-page__heading">
        <p className="home-eyebrow">Event management</p>
        <h1 className="page-heading">{isCreate ? 'Add event' : 'Update event'}</h1>
        <p className="body-small">
          {isCreate
            ? 'Add an event to the AfterHours discovery catalogue.'
            : 'Update event details. Seat availability remains managed by bookings and the add-seats action.'}
        </p>
      </header>

      {loading && (
        <div className="admin-load-state">
          <AppLoader label="Loading event details" size="section" />
        </div>
      )}

      {!loading && loadError && (
        <div className="admin-feedback admin-feedback--error" role="alert">
          <p>{loadError}</p>
          <Button
            onClick={() => setRetryCount((count) => count + 1)}
            variant="secondary"
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && notFound && !loadError && (
        <div className="admin-empty-state surface-card">
          <h2 className="section-heading">Event not found</h2>
          <p className="body-small">
            This event ID does not match an event in the catalogue.
          </p>
          <Link className="primary-button" to="/admin/dashboard">
            Return to events
          </Link>
        </div>
      )}

      {!loading && !loadError && !notFound && (isCreate || event) && (
        <div className="admin-form-panel surface-card">
          <AdminEventForm
            errorMessage={submitError}
            event={event ?? undefined}
            onSubmit={handleSubmit}
            submitLabel={isCreate ? 'Create event' : 'Save event'}
            submitting={submitting}
          />
        </div>
      )}
    </section>
  )
}

export function AddEventPage() {
  return <AdminEventFormPage mode="create" />
}

export function EditEventPage() {
  return <AdminEventFormPage mode="edit" />
}
