import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAdminApiError } from './useAdminApiError'
import AppLoader from '../../components/common/AppLoader'
import Button from '../../components/ui/Button'
import {
  createAdminEvent,
  removeAdminEventPhoto,
  updateAdminEvent,
  uploadAdminEventPhoto,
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
          const message = getApiErrorMessage(
            error,
            'Event details could not be loaded. Please try again.',
          )
          setLoadError(message)
          toast.error(message)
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

  async function handleSubmit(
    input: AdminEventInput,
    photo: File | null,
    removePhoto: boolean,
  ) {
    if (submittingRef.current) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)

    try {
      if (mode === 'edit' && id && (photo || removePhoto)) {
        if (photo) {
          await uploadAdminEventPhoto(id, photo)
        } else {
          await removeAdminEventPhoto(id)
        }
      }

      let savedEvent: EventRecord
      if (mode === 'create') {
        savedEvent = await createAdminEvent(input)
      } else if (id) {
        savedEvent = await updateAdminEvent(id, input)
      } else {
        toast.error('This event cannot be updated without its database ID.')
        return
      }

      if (mode === 'create' && photo) {
        try {
          await uploadAdminEventPhoto(savedEvent.id, photo)
        } catch (error) {
          if (!handleAdminApiError(error)) {
            const message = getApiErrorMessage(error, 'The event photo could not be uploaded.')
            toast.error(`Event created, but the photo was not saved: ${message}`)
            navigate(`/admin/events/${encodeURIComponent(savedEvent.id)}/edit`, {
              replace: true,
            })
          }
          return
        }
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
        toast.error(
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
      <header className="admin-page__heading">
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
        <div className="admin-feedback admin-feedback--error">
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
