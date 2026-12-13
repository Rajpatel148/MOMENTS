import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CalendarDays,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useBookmarks } from '../bookmarks/BookmarkContext'
import AppLoader from '../components/common/AppLoader'
import EventArtwork from '../components/events/EventArtwork'
import BookmarkButton from '../components/events/BookmarkButton'
import Button from '../components/ui/Button'
import { getApiErrorMessage } from '../services/apiClient'
import { createBooking } from '../services/bookingService'
import { getEventById, type EventRecord } from '../services/eventService'
import { formatAmount, formatDateTime } from '../utils/formatters'
import './userPages.css'

function EventDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const {
    checkBookmarkStatus,
    loading: bookmarksLoading,
  } = useBookmarks()
  const navigate = useNavigate()
  const [event, setEvent] = useState<EventRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [submitting, setSubmitting] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const submittingRef = useRef(false)
  const statusCheckedEventId = useRef<string | null>(null)

  useEffect(() => {
    if (
      !event ||
      bookmarksLoading ||
      statusCheckedEventId.current === event.id
    ) {
      return
    }

    statusCheckedEventId.current = event.id
    void checkBookmarkStatus(event)
  }, [bookmarksLoading, checkBookmarkStatus, event])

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

  function adjustQuantity(change: -1 | 1) {
    if (!event || bookingUnavailable) {
      return
    }

    const currentQuantity = Number.isInteger(tickets) ? tickets : 1
    const nextQuantity = Math.min(
      event.availableSeats,
      Math.max(1, currentQuantity + change),
    )
    setQuantity(String(nextQuantity))
  }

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

      navigate('/booking/success', {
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
    <section className="event-details-page">
      <div className="page-container section-spacing event-details-page__inner">
        <div className="event-details-layout mt-10">
          <div className="event-details-media">
            <div className="event-details-poster">
              <EventArtwork
                category={event.category}
                city={event.city}
                image="/images/benefits/image.png"
                imageOnly
                name={event.name}
                tone="dark"
              />
              <BookmarkButton
                className="event-details-bookmark"
                event={event}
                variant="icon"
              />
            </div>

            <div className="event-details-highlight">
              <Sparkles aria-hidden="true" className="event-details-highlight__icon" />
              <div>
                <p className="event-details-highlight__eyebrow">
                  AFTERHOURS HIGHLIGHT
                </p>
                <h2>{event.category} in {event.city}</h2>
                <p>Good people, great energy, and a night worth remembering.</p>
              </div>
            </div>

            <div className="event-details-note">
              <ShieldCheck aria-hidden="true" />
              <div>
                <h2>Book with confidence</h2>
                <p>
                  Event details come from the organizer. Check the date and
                  venue before booking.
                </p>
              </div>
            </div>
          </div>

          <div className="event-details-content">
            <div className="event-details-copy">
              <p className="home-eyebrow">
                {event.category} / {event.city}
              </p>
              <h1 className="page-heading">{event.name}</h1>
              <p className="event-details-venue">{event.venue}</p>

              <p className="event-details-date">
                <CalendarDays aria-hidden="true" />
                <time dateTime={event.dateTime}>
                  {formatDateTime(event.dateTime)}
                </time>
              </p>

              <div className="event-details-tags">
                <span>
                  <Tag aria-hidden="true" />
                  {event.category}
                </span>
                <span>
                  <MapPin aria-hidden="true" />
                  {[event.city, event.state, event.country]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>

              <dl className="event-facts">
                <div>
                  <dt>Available tickets</dt>
                  <dd>{event.availableSeats}</dd>
                </div>
              </dl>
            </div>

            <aside className="booking-panel surface-card">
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

              <div className="booking-panel__columns">
                <div className="booking-panel__price-summary">
                  <div className="booking-panel__header">
                    <div>
                      <h2 className="booking-panel__price">
                        From {formatAmount(event.ticketPrice)}
                      </h2>
                      <p className="booking-panel__caption">
                        Price per ticket. No surprises later.
                      </p>
                    </div>
                  </div>
                  <div className="booking-summary">
                    <span>
                      {selectedTicketsAreValid
                        ? `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`
                        : 'Tickets'}
                    </span>
                    <span>{displayedTotal}</span>
                    <strong>Total</strong>
                    <strong>{displayedTotal}</strong>
                  </div>
                </div>

                <form className="booking-form" onSubmit={handleBookingSubmit}>
                  <fieldset
                    className="ticket-quantity-field"
                    disabled={bookingUnavailable}
                  >
                    <legend className="label" id="ticket-quantity-label">
                      Number of tickets
                    </legend>
                    <div
                      aria-describedby={
                        quantityError ? 'ticket-quantity-error' : undefined
                      }
                      aria-labelledby="ticket-quantity-label"
                      className="ticket-quantity-stepper"
                      role="group"
                    >
                      <button
                        aria-controls="ticket-quantity-value"
                        aria-label="Decrease ticket quantity"
                        disabled={bookingUnavailable || tickets <= 1}
                        onClick={() => adjustQuantity(-1)}
                        type="button"
                      >
                        <Minus aria-hidden="true" size={20} />
                      </button>
                      <output
                        aria-live="polite"
                        id="ticket-quantity-value"
                      >
                        {quantity}
                      </output>
                      <button
                        aria-controls="ticket-quantity-value"
                        aria-label="Increase ticket quantity"
                        disabled={
                          bookingUnavailable ||
                          !event ||
                          tickets >= event.availableSeats
                        }
                        onClick={() => adjustQuantity(1)}
                        type="button"
                      >
                        <Plus aria-hidden="true" size={20} />
                      </button>
                    </div>
                    {quantityError && (
                      <p
                        className="field-message field-message--error"
                        id="ticket-quantity-error"
                        role="alert"
                      >
                        {quantityError}
                      </p>
                    )}
                  </fieldset>

                  <Button
                    className="booking-submit"
                    disabled={bookingDisabled}
                    loading={submitting}
                    loadingLabel="Creating booking"
                    type="submit"
                  >
                    BUY NOW
                  </Button>
                </form>
              </div>

              <p className="caption booking-demo-note">
                Continuing creates your booking. Checkout is a demonstration
                only; no payment details are collected and no money is
                transferred.
              </p>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}

export default EventDetailsPage
