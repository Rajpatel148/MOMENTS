import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AppLoader from '../../components/common/AppLoader'
import Button from '../../components/ui/Button'
import { MetricCard } from '../../components/ui/metric-card'
import TextInput from '../../components/ui/TextInput'
import {
  addEventSeats,
  deleteAdminEvent,
} from '../../services/adminEventService'
import { getApiErrorMessage } from '../../services/apiClient'
import {
  listEvents,
  searchEvents,
  type EventPage,
  type EventRecord,
} from '../../services/eventService'
import {
  formatAmount,
  formatCount,
  formatDateTime,
} from '../../utils/formatters'
import { useAdminApiError } from './useAdminApiError'
import './adminPages.css'

const EVENTS_PER_PAGE = 20
const MAX_EVENT_SEATS = 2_147_483_647

type EventStatus = 'Past' | 'Sold out' | 'Upcoming'
type DialogType = 'delete' | 'seats'
type Feedback = { type: 'success' | 'error'; message: string }

function getEventStatus(event: EventRecord, now = Date.now()): EventStatus {
  if (new Date(event.dateTime).getTime() <= now) {
    return 'Past'
  }

  if (event.availableSeats === 0) {
    return 'Sold out'
  }

  return 'Upcoming'
}

function statusClass(status: EventStatus) {
  if (status === 'Past') {
    return 'badge admin-status--past'
  }

  return `badge badge--${status === 'Sold out' ? 'sold-out' : 'upcoming'}`
}

function readNotice(state: unknown) {
  if (typeof state !== 'object' || state === null) {
    return null
  }

  const notice = (state as Record<string, unknown>).adminNotice
  return typeof notice === 'string' ? notice : null
}

function EventActions({
  event,
  onDelete,
  onAddSeats,
}: {
  event: EventRecord
  onDelete: (event: EventRecord) => void
  onAddSeats: (event: EventRecord) => void
}) {
  return (
    <div className="admin-event-actions">
      <Link
        aria-label={`View and edit ${event.name}`}
        className="secondary-button"
        to={`/admin/events/${encodeURIComponent(event.id)}/edit`}
      >
        View / edit
      </Link>
      <Button
        onClick={() => onAddSeats(event)}
        variant="secondary"
      >
        Add seats
      </Button>
      <Button
        aria-label={`Delete ${event.name}`}
        onClick={() => onDelete(event)}
        variant="danger"
      >
        Delete
      </Button>
    </div>
  )
}

function AdminDialog({
  title,
  onCancel,
  children,
}: {
  title: string
  onCancel: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = `admin-dialog-${title.toLowerCase().replace(/\s+/g, '-')}`

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    dialog.showModal()
    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  return (
    <dialog
      aria-labelledby={titleId}
      className="admin-dialog"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      ref={dialogRef}
    >
      <div className="admin-dialog__content">
        <h2 className="section-heading" id={titleId}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  )
}

function AdminDashboardPage() {
  const location = useLocation()
  const handleAdminApiError = useAdminApiError()
  const [eventPage, setEventPage] = useState<EventPage | null>(null)
  const [page, setPage] = useState(1)
  const [retryCount, setRetryCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [upcomingEventsCount, setUpcomingEventsCount] = useState<number | null>(
    null,
  )
  const [upcomingEventsLoading, setUpcomingEventsLoading] = useState(true)
  const [upcomingEventsError, setUpcomingEventsError] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(() => {
    const notice = readNotice(location.state)
    return notice ? { type: 'success', message: notice } : null
  })
  const [dialogType, setDialogType] = useState<DialogType | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null)
  const [seatCount, setSeatCount] = useState('')
  const [actionError, setActionError] = useState('')
  const [pendingAction, setPendingAction] = useState<DialogType | null>(null)
  const mutationInProgress = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')

    async function loadEvents() {
      try {
        const result = await listEvents(
          { page, limit: EVENTS_PER_PAGE },
          controller.signal,
        )
        if (!controller.signal.aborted) {
          setEventPage(result)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setEventPage(null)
          if (!handleAdminApiError(error)) {
            setLoadError(
              getApiErrorMessage(
                error,
                'Events could not be loaded. Please try again.',
              ),
            )
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [handleAdminApiError, page, retryCount])

  useEffect(() => {
    const controller = new AbortController()
    setUpcomingEventsLoading(true)
    setUpcomingEventsError('')

    async function loadUpcomingEvents() {
      try {
        const result = await searchEvents(
          {
            dateFrom: new Date().toISOString(),
            page: 1,
            limit: 1,
          },
          controller.signal,
        )
        if (!controller.signal.aborted) {
          setUpcomingEventsCount(result.pagination.total)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setUpcomingEventsCount(null)
          if (!handleAdminApiError(error)) {
            setUpcomingEventsError(
              getApiErrorMessage(
                error,
                'Upcoming events could not be counted. Please try again.',
              ),
            )
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setUpcomingEventsLoading(false)
        }
      }
    }

    void loadUpcomingEvents()
    return () => controller.abort()
  }, [handleAdminApiError, retryCount])

  function openDialog(type: DialogType, event: EventRecord) {
    setSelectedEvent(event)
    setDialogType(type)
    setActionError('')
    setSeatCount('')
  }

  function closeDialog() {
    if (mutationInProgress.current) {
      return
    }

    setDialogType(null)
    setSelectedEvent(null)
    setActionError('')
    setSeatCount('')
  }

  async function handleDelete() {
    if (!selectedEvent || mutationInProgress.current) {
      return
    }

    mutationInProgress.current = true
    setPendingAction('delete')
    setActionError('')

    try {
      await deleteAdminEvent(selectedEvent.id)
      setFeedback({
        type: 'success',
        message: `${selectedEvent.name} was deleted.`,
      })
      setDialogType(null)
      setSelectedEvent(null)
      if (page > 1 && (eventPage?.events.length ?? 0) === 1) {
        setPage((currentPage) => currentPage - 1)
      } else {
        setRetryCount((count) => count + 1)
      }
    } catch (error) {
      if (!handleAdminApiError(error)) {
        setActionError(
          getApiErrorMessage(
            error,
            'The event could not be deleted. Existing bookings may prevent deletion.',
          ),
        )
      }
    } finally {
      mutationInProgress.current = false
      setPendingAction(null)
    }
  }

  async function handleAddSeats(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()

    if (!selectedEvent || mutationInProgress.current) {
      return
    }

    const formData = new FormData(formEvent.currentTarget)
    const seatsValue = String(formData.get('seats') ?? '').trim()
    const seats = Number(seatsValue)
    const maximumAddableSeats = MAX_EVENT_SEATS - selectedEvent.totalSeats
    if (!Number.isSafeInteger(seats) || seats < 1) {
      setActionError('Enter a positive whole number of seats.')
      return
    }

    if (seats > maximumAddableSeats) {
      setActionError(
        `No more than ${maximumAddableSeats} seats can be added to this event.`,
      )
      return
    }

    mutationInProgress.current = true
    setPendingAction('seats')
    setActionError('')

    try {
      await addEventSeats(selectedEvent.id, seats)
      setFeedback({
        type: 'success',
        message: `${seats} seats were added to ${selectedEvent.name}.`,
      })
      setDialogType(null)
      setSelectedEvent(null)
      setSeatCount('')
      setRetryCount((count) => count + 1)
    } catch (error) {
      if (!handleAdminApiError(error)) {
        setActionError(
          getApiErrorMessage(error, 'Seats could not be added. Please try again.'),
        )
      }
    } finally {
      mutationInProgress.current = false
      setPendingAction(null)
    }
  }

  const events = eventPage?.events ?? []
  const pagination = eventPage?.pagination
  const totalPages = pagination?.totalPages ?? 0

  return (
    <section className="page-container section-spacing admin-page">
      <header className="admin-page__top">
        <div className="admin-page__heading">
          <h1 className="page-heading">Admin dashboard</h1>
          <p className="body-small">
            Manage the event catalogue, seating, and event details.
          </p>
        </div>
        <Link className="primary-button" to="/admin/events/new">
          Add event
        </Link>
      </header>

      <div
        aria-busy={loading || upcomingEventsLoading}
        className="admin-metric-grid"
      >
        {loading ? (
          Array.from({ length: 2 }, (_, index) => (
            <div
              aria-hidden="true"
              className="admin-metric-skeleton surface-card"
              key={index}
            >
              <div className="skeleton admin-metric-skeleton__label" />
              <div className="skeleton admin-metric-skeleton__value" />
            </div>
          ))
        ) : (
          <MetricCard
            className="admin-metric-card"
            sparklineData={[]}
            stylePreset="minimal"
            timeframe=""
            title="Events in catalogue"
            value={loadError || !pagination ? '—' : formatCount(pagination.total)}
          />
        )}
        {!loading && (
          <MetricCard
            className="admin-metric-card"
            sparklineData={[]}
            stylePreset="minimal"
            timeframe=""
            title="Upcoming events"
            value={
              upcomingEventsLoading || upcomingEventsError
                ? '—'
                : upcomingEventsCount === null
                  ? '—'
                  : formatCount(upcomingEventsCount)
            }
          />
        )}
      </div>

      {upcomingEventsError && (
        <div className="admin-feedback admin-feedback--error" role="alert">
          <p>{upcomingEventsError}</p>
          <Button
            onClick={() => setRetryCount((count) => count + 1)}
            variant="secondary"
          >
            Retry metrics
          </Button>
        </div>
      )}

      {feedback && (
        <p
          className={`admin-feedback admin-feedback--${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      )}

      {loading && (
        <div className="admin-load-state" aria-busy="true">
          <AppLoader label="Loading events" size="section" />
          <div className="admin-event-skeleton-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <article
                className="admin-event-skeleton surface-card"
                key={index}
              >
                <div className="skeleton admin-event-skeleton__title" />
                <div className="skeleton admin-event-skeleton__line" />
                <div className="skeleton admin-event-skeleton__line admin-event-skeleton__line--short" />
              </article>
            ))}
          </div>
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

      {!loading && !loadError && events.length === 0 && (
        <div className="admin-empty-state surface-card">
          <h2 className="section-heading">
            {pagination?.total ? 'No events on this page' : 'No events yet'}
          </h2>
          <p className="body-small">
            {pagination?.total
              ? 'Return to the previous page to continue managing events.'
              : 'Create the first event to start building the catalogue.'}
          </p>
          {pagination?.total ? (
            <Button onClick={() => setPage((currentPage) => currentPage - 1)}>
              Previous page
            </Button>
          ) : (
            <Link className="primary-button" to="/admin/events/new">
              Add event
            </Link>
          )}
        </div>
      )}

      {!loading && !loadError && events.length > 0 && (
        <>
          <div className="admin-event-table-wrap">
            <table className="admin-event-table">
              <caption className="sr-only">Event inventory</caption>
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Event code</th>
                  <th scope="col">Date</th>
                  <th scope="col">Ticket price</th>
                  <th scope="col">Seats</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => {
                  const status = getEventStatus(event)
                  return (
                    <tr key={event.id}>
                      <td>
                        <strong>{event.name}</strong>
                        <span className="admin-table__secondary">
                          {event.venue}, {event.city}
                        </span>
                      </td>
                      <td className="admin-event-code">{event.eventCode}</td>
                      <td>
                        <time dateTime={event.dateTime}>
                          {formatDateTime(event.dateTime)}
                        </time>
                      </td>
                      <td>{formatAmount(event.ticketPrice)}</td>
                      <td>
                        {event.availableSeats} / {event.totalSeats}
                        <span className="admin-table__secondary">
                          available / total
                        </span>
                      </td>
                      <td>
                        <span className={statusClass(status)}>{status}</span>
                      </td>
                      <td>
                        <EventActions
                          event={event}
                          onAddSeats={(selected) =>
                            openDialog('seats', selected)
                          }
                          onDelete={(selected) =>
                            openDialog('delete', selected)
                          }
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="admin-event-cards">
            {events.map((event) => {
              const status = getEventStatus(event)
              return (
                <article className="admin-event-card surface-card" key={event.id}>
                  <header className="admin-event-card__heading">
                    <div>
                      <p className="admin-event-code">{event.eventCode}</p>
                      <h2 className="card-heading">{event.name}</h2>
                      <p className="body-small">
                        {event.venue}, {event.city}
                      </p>
                    </div>
                    <span className={statusClass(status)}>{status}</span>
                  </header>
                  <dl className="admin-event-card__facts">
                    <div>
                      <dt>Date</dt>
                      <dd>
                        <time dateTime={event.dateTime}>
                          {formatDateTime(event.dateTime)}
                        </time>
                      </dd>
                    </div>
                    <div>
                      <dt>Ticket price</dt>
                      <dd>{formatAmount(event.ticketPrice)}</dd>
                    </div>
                    <div>
                      <dt>Total seats</dt>
                      <dd>{event.totalSeats}</dd>
                    </div>
                    <div>
                      <dt>Available seats</dt>
                      <dd>{event.availableSeats}</dd>
                    </div>
                  </dl>
                  <EventActions
                    event={event}
                    onAddSeats={(selected) => openDialog('seats', selected)}
                    onDelete={(selected) => openDialog('delete', selected)}
                  />
                </article>
              )
            })}
          </div>
        </>
      )}

      {!loading && !loadError && totalPages > 1 && (
        <nav className="admin-pagination" aria-label="Event pages">
          <Button
            disabled={page <= 1}
            onClick={() => setPage((currentPage) => currentPage - 1)}
            variant="secondary"
          >
            Previous
          </Button>
          <span className="body-small" aria-live="polite">
            Page {page} of {totalPages}
          </span>
          <Button
            disabled={page >= totalPages}
            onClick={() => setPage((currentPage) => currentPage + 1)}
            variant="secondary"
          >
            Next
          </Button>
        </nav>
      )}

      {dialogType && selectedEvent && (
        <AdminDialog
          onCancel={closeDialog}
          title={dialogType === 'delete' ? 'Delete event' : 'Add seats'}
        >
          <div className="admin-dialog__event">
            <strong>{selectedEvent.name}</strong>
            <span className="body-small">
              {selectedEvent.eventCode} · {selectedEvent.venue},{' '}
              {selectedEvent.city}
            </span>
          </div>

          {dialogType === 'delete' ? (
            <>
              <p className="body-small">
                Delete this event from the catalogue? Events with existing
                bookings cannot be deleted.
              </p>
              {actionError && (
                <p className="field-message field-message--error" role="alert">
                  {actionError}
                </p>
              )}
              <div className="admin-dialog__actions">
                <Button
                  disabled={pendingAction !== null}
                  onClick={closeDialog}
                  variant="secondary"
                >
                  Keep event
                </Button>
                <Button
                  loading={pendingAction === 'delete'}
                  loadingLabel="Deleting event"
                  onClick={() => void handleDelete()}
                  variant="danger"
                >
                  Delete event
                </Button>
              </div>
            </>
          ) : (
            <form className="admin-seats-form" onSubmit={handleAddSeats}>
              <p className="body-small">
                Add seats to the event capacity. This increases both total and
                currently available seats.
              </p>
              <TextInput
                autoFocus
                disabled={MAX_EVENT_SEATS - selectedEvent.totalSeats < 1}
                helperText={
                  MAX_EVENT_SEATS - selectedEvent.totalSeats > 0
                    ? `Up to ${MAX_EVENT_SEATS - selectedEvent.totalSeats} seats can be added.`
                    : 'This event has reached the maximum supported capacity.'
                }
                label="Seats to add"
                min="1"
                max={String(
                  Math.max(0, MAX_EVENT_SEATS - selectedEvent.totalSeats),
                )}
                name="seats"
                onChange={(event) => {
                  setSeatCount(event.target.value)
                  setActionError('')
                }}
                required
                step="1"
                type="number"
                value={seatCount}
              />
              {actionError && (
                <p className="field-message field-message--error" role="alert">
                  {actionError}
                </p>
              )}
              <div className="admin-dialog__actions">
                <Button
                  disabled={
                    pendingAction !== null ||
                    MAX_EVENT_SEATS - selectedEvent.totalSeats < 1
                  }
                  onClick={closeDialog}
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button
                  loading={pendingAction === 'seats'}
                  loadingLabel="Adding seats"
                  type="submit"
                >
                  Add seats
                </Button>
              </div>
            </form>
          )}
        </AdminDialog>
      )}
    </section>
  )
}

export default AdminDashboardPage
