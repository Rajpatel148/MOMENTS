import { useMemo } from 'react'
import { Check } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { formatAmount, formatDateTime } from '../utils/formatters'
import './userPages.css'

interface BookingConfirmation {
  userId: string
  eventName: string
  venue: string
  dateTime: string
  tickets: number
  totalPrice: string
  bookedAt: string
}

function readConfirmation(
  state: unknown,
  userId: string | undefined,
): BookingConfirmation | null {
  if (typeof state !== 'object' || state === null) {
    return null
  }

  const confirmation = (state as Record<string, unknown>).confirmation
  if (
    typeof confirmation !== 'object' ||
    confirmation === null ||
    Array.isArray(confirmation)
  ) {
    return null
  }

  const values = confirmation as Record<string, unknown>
  if (
    !userId ||
    values.userId !== userId ||
    typeof values.eventName !== 'string' ||
    typeof values.venue !== 'string' ||
    typeof values.dateTime !== 'string' ||
    typeof values.tickets !== 'number' ||
    !Number.isInteger(values.tickets) ||
    values.tickets < 1 ||
    typeof values.totalPrice !== 'string' ||
    !Number.isFinite(Number(values.totalPrice)) ||
    typeof values.bookedAt !== 'string'
  ) {
    return null
  }

  return {
    userId: values.userId,
    eventName: values.eventName,
    venue: values.venue,
    dateTime: values.dateTime,
    tickets: values.tickets,
    totalPrice: values.totalPrice,
    bookedAt: values.bookedAt,
  }
}

function BookingSuccessPage() {
  const { user } = useAuth()
  const location = useLocation()
  const confirmation = useMemo(
    () => readConfirmation(location.state, user?.id),
    [location.state, user?.id],
  )

  if (!confirmation) {
    return (
      <section className="page-container section-spacing user-status">
        <p className="home-eyebrow">No recent booking found</p>
        <h1 className="page-heading">Your bookings are in My Tickets</h1>
        <p className="body-small mt-base">
          You can review your confirmed bookings in My Tickets.
        </p>
        <Link className="primary-button mt-base" to="/my-tickets">
          Go to My Tickets
        </Link>
      </section>
    )
  }

  return (
    <section className="page-container section-spacing booking-success mt-10 mb-5">
      <div className="booking-success__mark" aria-hidden="true">
        <Check />
      </div>
      <p className="home-eyebrow">Booking confirmed</p>
      <h1 className="page-heading">Your tickets are confirmed.</h1>
      <p className="body-large">Your booking is confirmed.</p>

      <div className="booking-confirmation-card surface-card">
        <h2 className="card-heading">{confirmation.eventName}</h2>
        <p className="body-small">{confirmation.venue}</p>
        <p className="body-small">
          {formatDateTime(confirmation.dateTime)}
        </p>
        <div className="booking-confirmation-card__summary">
          <span>{confirmation.tickets} tickets</span>
          <strong>{formatAmount(confirmation.totalPrice)}</strong>
        </div>
      </div>

      <div className="booking-success__actions">
        <Link className="primary-button" to="/my-tickets">
          View My Tickets
        </Link>
        <Link className="secondary-button" to="/dashboard">
          Browse more events
        </Link>
      </div>
    </section>
  )
}

export default BookingSuccessPage
