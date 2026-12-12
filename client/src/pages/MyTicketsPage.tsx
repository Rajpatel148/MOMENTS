import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppLoader from '../components/common/AppLoader'
import { getApiErrorMessage } from '../services/apiClient'
import {
  cancelBooking,
  getMyBookings,
  type BookingPage,
  type BookingRecord,
} from '../services/bookingService'
import { formatAmount, formatDateTime } from '../utils/formatters'
import './userPages.css'

const PAGE_SIZE = 10

function canCancelBooking(booking: BookingRecord) {
  return (
    booking.status === 'CONFIRMED' &&
    Boolean(booking.event) &&
    Date.parse(booking.event?.dateTime ?? '') > Date.now()
  )
}

function MyTicketsPage() {
  const [result, setResult] = useState<BookingPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [page, setPage] = useState(1)
  const [retryCount, setRetryCount] = useState(0)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      setLoading(true)
      setErrorMessage('')

      try {
        setResult(
          await getMyBookings(
            { page, limit: PAGE_SIZE },
            controller.signal,
          ),
        )
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'Your tickets could not be loaded. Please try again.',
            ),
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadBookings()
    return () => controller.abort()
  }, [page, retryCount])

  async function handleCancel(booking: BookingRecord) {
    if (cancellingId || !canCancelBooking(booking)) {
      return
    }

    const confirmed = window.confirm(
      `Cancel your booking for ${booking.event?.name ?? 'this event'}?`,
    )
    if (!confirmed) {
      return
    }

    setCancellingId(booking.id)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      await cancelBooking(booking.id)
      setSuccessMessage('Booking cancelled. Your ticket list is up to date.')
      setLoading(true)
      try {
        setResult(await getMyBookings({ page, limit: PAGE_SIZE }))
      } catch (refreshError) {
        setErrorMessage(
          `Booking cancelled, but ${getApiErrorMessage(
            refreshError,
            'your tickets could not be refreshed. Please try again.',
          )}`,
        )
      }
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'This booking could not be cancelled. Please try again.',
        ),
      )
    } finally {
      setLoading(false)
      setCancellingId(null)
    }
  }

  return (
    <section className="page-container section-spacing user-page my-tickets-page">
      <div className="user-section-heading">
        <div>
          <p className="home-eyebrow">Your plans</p>
          <h1 className="page-heading">My Tickets</h1>
          <p className="body-small mt-sm">
            Your bookings, all in one place.
          </p>
        </div>
        <Link className="secondary-button" to="/dashboard">
          Browse events
        </Link>
      </div>

      {successMessage && (
        <p className="form-success my-tickets-feedback" role="status">
          {successMessage}
        </p>
      )}
      {errorMessage && (
        <p className="field-message field-message--error my-tickets-feedback" role="alert">
          {errorMessage}
        </p>
      )}

      {loading && (
        <div className="user-status" aria-busy="true">
          <AppLoader label="Loading your tickets" size="section" />
        </div>
      )}

      {!loading && !errorMessage && result?.bookings.length === 0 && (
        <div className="tickets-empty surface-card">
          <div className="tickets-empty__mark" aria-hidden="true">
            <span>AH</span>
          </div>
          <div>
            <p className="home-eyebrow">No tickets yet?</p>
            <h2 className="section-heading">Let’s find you a good night.</h2>
            <p className="body-small mt-sm">
              Your confirmed bookings will show up here.
            </p>
            <Link className="primary-button mt-base" to="/dashboard">
              Browse events
            </Link>
          </div>
        </div>
      )}

      {!loading && !errorMessage && result && result.bookings.length > 0 && (
        <>
          <div className="ticket-list">
            {result.bookings.map((booking) => {
              const event = booking.event
              const cancelled = booking.status === 'CANCELLED'

              return (
                <article className="ticket-card surface-card" key={booking.id}>
                  {event && (
                    <div className="ticket-card__poster">
                      <div
                        className={`event-poster ${cancelled ? 'event-poster--light' : 'event-poster--dark'}`}
                        role="img"
                        aria-label={`Poster placeholder for ${event.name} in ${event.city}`}
                      >
                        <span className="event-poster__eyebrow">
                          AFTERHOURS / {event.category}
                        </span>
                        <span className="event-poster__title">{event.name}</span>
                        <span className="event-poster__city">{event.city}</span>
                      </div>
                    </div>
                  )}
                  <div className="ticket-card__content">
                    <div className="ticket-card__heading">
                      <div>
                        <p className="home-eyebrow">{event?.category}</p>
                        <h2 className="card-heading">
                          {event?.name ?? 'Event details unavailable'}
                        </h2>
                      </div>
                      <span
                        className={`badge ${cancelled ? 'badge--cancelled' : 'badge--confirmed'}`}
                      >
                        {cancelled ? 'Cancelled' : 'Confirmed'}
                      </span>
                    </div>

                    {event && (
                      <p className="body-small">
                        {event.venue}, {event.city}
                      </p>
                    )}
                    {event && (
                      <time className="body-small" dateTime={event.dateTime}>
                        {formatDateTime(event.dateTime)}
                      </time>
                    )}

                    <dl className="ticket-card__facts">
                      <div>
                        <dt>Tickets</dt>
                        <dd>{booking.tickets}</dd>
                      </div>
                      <div>
                        <dt>Booked</dt>
                        <dd>{formatDateTime(booking.bookedAt)}</dd>
                      </div>
                      <div>
                        <dt>Total</dt>
                        <dd>{formatAmount(booking.totalPrice)}</dd>
                      </div>
                    </dl>

                    {canCancelBooking(booking) && (
                      <button
                        className="danger-button ticket-cancel"
                        disabled={cancellingId !== null || loading}
                        onClick={() => void handleCancel(booking)}
                        type="button"
                      >
                        {cancellingId === booking.id
                          ? 'Cancelling…'
                          : 'Cancel booking'}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          {result.pagination.totalPages > 1 && (
            <nav className="ticket-pagination" aria-label="Ticket pages">
              <button
                className="secondary-button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                type="button"
              >
                Previous
              </button>
              <span className="body-small" aria-live="polite">
                Page {result.pagination.page} of {result.pagination.totalPages}
              </span>
              <button
                className="secondary-button"
                disabled={page >= result.pagination.totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                type="button"
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}

      {!loading && errorMessage && (
        <div className="user-status">
          <button
            className="secondary-button mt-base"
            onClick={() => setRetryCount((count) => count + 1)}
            type="button"
          >
            Try again
          </button>
        </div>
      )}
    </section>
  )
}

export default MyTicketsPage
