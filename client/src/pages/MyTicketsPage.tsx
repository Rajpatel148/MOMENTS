import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AppLoader from '../components/common/AppLoader'
import { EventTicketCard } from '../components/event/event-ticket-card'
import { getApiErrorMessage } from '../services/apiClient'
import {
  cancelBooking,
  getMyBookings,
  type BookingPage,
  type BookingRecord,
} from '../services/bookingService'
import { formatAmount } from '../utils/formatters'
import './userPages.css'

const PAGE_SIZE = 10
const EVENT_COVER_IMAGE = '/images/benefits/image.png'

function canCancelBooking(booking: BookingRecord) {
  return (
    booking.status === 'CONFIRMED' &&
    Boolean(booking.event) &&
    Date.parse(booking.event?.dateTime ?? '') > Date.now()
  )
}

function MyTicketsPage() {
  const { user } = useAuth()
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
    <section className="page-container section-spacing user-page my-tickets-page mt-5">
      <div className="user-section-heading">
        <div>
          <h1 className="text-page-heading">My Tickets</h1>
          <p className="body-small mt-sm">
            Your bookings and ticket status, all in one place.
          </p>
        </div>
        <div className="my-tickets-page__actions">
          <button
            className="secondary-button my-tickets-print"
            onClick={() => window.print()}
            type="button"
          >
            Print / Save as PDF
          </button>
        </div>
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
              Your active and past bookings will show up here.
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
              const location = event
                ? [event.city, event.state, event.country]
                    .filter(Boolean)
                    .join(', ')
                : 'Location unavailable'
              const canCancel = canCancelBooking(booking)

              return (
                <EventTicketCard
                  key={booking.id}
                  bookingDate={booking.bookedAt}
                  bookingId={booking.id}
                  category={event?.category}
                  eventDateTime={event?.dateTime ?? booking.bookedAt}
                  eventImageAlt={
                    event ? `Cover image for ${event.name}` : 'Event cover image'
                  }
                  eventImageSrc={EVENT_COVER_IMAGE}
                  eventName={event?.name ?? 'Event details unavailable'}
                  holderName={user?.name}
                  location={location || 'Location unavailable'}
                  quantity={booking.tickets}
                  status={booking.status}
                  totalPrice={formatAmount(booking.totalPrice)}
                  venue={event?.venue ?? 'Venue unavailable'}
                >
                  {canCancel && (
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
                </EventTicketCard>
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
