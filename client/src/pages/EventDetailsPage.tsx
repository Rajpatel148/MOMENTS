import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AppLoader from '../components/common/AppLoader'
import EventArtwork from '../components/events/EventArtwork'
import Button from '../components/ui/Button'
import TextInput from '../components/ui/TextInput'
import { getApiErrorMessage } from '../services/apiClient'
import { createBooking } from '../services/bookingService'
import { getEventById, type EventRecord } from '../services/eventService'
import { formatAmount, formatDateTime } from '../utils/formatters'
import './userPages.css'

function EventDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [event, setEvent] = useState<EventRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [submitting, setSubmitting] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const submittingRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvent() {
      if (!id) {
        setErrorMessage('This event could not be found.')
        setLoading(false)
        return
      }

      setLoading(true)
      setErrorMessage('')

      try {
        const result = await getEventById(id, controller.signal)
        if (!controller.signal.aborted) {
          if (result) {
            setEvent(result)
          } else {
            setEvent(null)
            setErrorMessage('This event could not be found.')
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setEvent(null)
          setErrorMessage(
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
  }, [id, retryCount])

  const tickets = Number(quantity)
  const selectedTicketsAreValid =
    Number.isInteger(tickets) &&
    tickets >= 1 &&
    Boolean(event && tickets <= event.availableSeats)
  const totalPrice =
    event && selectedTicketsAreValid
      ? Number(event.ticketPrice) * tickets
      : 0
  const eventTimestamp = event ? Date.parse(event.dateTime) : Number.NaN
  const eventHasStarted =
    !Number.isFinite(eventTimestamp) || eventTimestamp <= Date.now()
  const soldOut = Boolean(event && event.availableSeats <= 0)
  const bookingUnavailable =
    submitting ||
    !event ||
    !user ||
    soldOut ||
    eventHasStarted
  const bookingDisabled = bookingUnavailable || !selectedTicketsAreValid
  const quantityError =
    event && !bookingUnavailable && !selectedTicketsAreValid
      ? tickets < 1 || !Number.isInteger(tickets)
        ? 'Choose at least one whole ticket.'
        : `Only ${event.availableSeats} tickets are available.`
      : undefined
  const displayedTotal = selectedTicketsAreValid
    ? formatAmount(totalPrice)
    : '—'

  async function handleBookingSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (submittingRef.current || !event || !user) {
      return
    }

    if (!selectedTicketsAreValid) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setErrorMessage('')

    try {
      const result = await createBooking(event.id, tickets)
      const booking = result.booking
      const total = Number(booking.totalPrice)

      if (
        booking.userId !== user.id ||
        booking.eventId !== event.id ||
        booking.status !== 'CONFIRMED' ||
        !Number.isFinite(total)
      ) {
        throw new Error('The booking could not be verified. Check My Tickets.')
      }

      navigate('/payment/success', {
        state: {
          confirmation: {
            userId: booking.userId,
            eventName: event.name,
            venue: event.venue,
            dateTime: event.dateTime,
            tickets: booking.tickets,
            totalPrice: booking.totalPrice,
            bookedAt: booking.bookedAt,
          },
        },
      })
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Your booking could not be completed. Please try again.',
        ),
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <section className="page-container section-spacing user-status" aria-busy="true">
        <AppLoader label="Loading event details" size="section" />
      </section>
    )
  }

  if (errorMessage && !event) {
    return (
      <section className="page-container section-spacing user-status error-state">
        <h1 className="page-heading">Event unavailable</h1>
        <p className="mt-base" role="alert">
          {errorMessage}
        </p>
        <button
          className="secondary-button mt-base"
          onClick={() => setRetryCount((count) => count + 1)}
          type="button"
        >
          Try again
        </button>
        <Link className="nav-link mt-base" to="/dashboard">
          Browse events
        </Link>
      </section>
    )
  }

  if (!event) {
    return null
  }

  return (
    <section className="page-container section-spacing event-details-page">
      <Link className="nav-link event-back-link" to="/dashboard">
        Back to events
      </Link>

      <div className="event-details-layout">
        <div className="event-details-main">
          <EventArtwork
            category={event.category}
            city={event.city}
            name={event.name}
            tone="dark"
          />
          <div className="event-details-copy">
            <p className="home-eyebrow">{event.category}</p>
            <h1 className="page-heading">{event.name}</h1>
            <dl className="event-facts">
              <div>
                <dt>Date and time</dt>
                <dd>
                  <time dateTime={event.dateTime}>
                    {formatDateTime(event.dateTime)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>{event.venue}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>
                  {[event.city, event.state, event.country]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
              <div>
                <dt>Available tickets</dt>
                <dd>{event.availableSeats}</dd>
              </div>
            </dl>
            <p className="body-small event-details-note">
              Event information is provided by the organizer. Please check the
              date and venue before booking.
            </p>
          </div>
        </div>

        <aside className="booking-panel surface-card">
          <p className="home-eyebrow">Make it a night</p>
          <h2 className="section-heading">Book tickets</h2>
          <p className="booking-panel__price">
            {formatAmount(event.ticketPrice)}
            <span> per ticket</span>
          </p>

          {errorMessage && (
            <p className="field-message field-message--error" role="alert">
              {errorMessage}
            </p>
          )}
          {soldOut && (
            <p className="badge badge--sold-out">Sold out</p>
          )}
          {!soldOut && eventHasStarted && (
            <p className="field-message field-message--error">
              This event has already started and cannot be booked.
            </p>
          )}

          <form className="booking-form" onSubmit={handleBookingSubmit}>
            <TextInput
              disabled={bookingUnavailable}
              error={quantityError}
              id="ticket-quantity"
              label="Number of tickets"
              max={event.availableSeats}
              min="1"
              name="tickets"
              onChange={(formEvent) => setQuantity(formEvent.target.value)}
              required
              step="1"
              type="number"
              value={quantity}
            />

            <div className="booking-summary">
              <span>
                {selectedTicketsAreValid ? `${tickets} tickets` : 'Tickets'}
              </span>
              <span>{displayedTotal}</span>
              <strong>Total</strong>
              <strong>{displayedTotal}</strong>
            </div>

            <Button
              className="booking-submit"
              disabled={bookingDisabled}
              loading={submitting}
              loadingLabel="Creating booking"
              type="submit"
            >
              Continue to demo checkout
            </Button>
          </form>

          <p className="caption booking-demo-note">
            Continuing creates your booking. Checkout is a demonstration only;
            no payment details are collected and no money is transferred.
          </p>
        </aside>
      </div>
    </section>
  )
}

export default EventDetailsPage
