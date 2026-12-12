import { useEffect, useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AppLoader from '../components/common/AppLoader'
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

function PaymentSuccessPage() {
  const { user } = useAuth()
  const location = useLocation()
  const confirmation = useMemo(
    () => readConfirmation(location.state, user?.id),
    [location.state, user?.id],
  )
  const [processing, setProcessing] = useState(Boolean(confirmation))

  useEffect(() => {
    if (!confirmation) {
      setProcessing(false)
      return
    }

    setProcessing(true)
    const timeout = window.setTimeout(() => setProcessing(false), 900)
    return () => window.clearTimeout(timeout)
  }, [confirmation])

  if (!confirmation) {
    return (
      <section className="page-container section-spacing user-status">
        <p className="home-eyebrow">No checkout to show</p>
        <h1 className="page-heading">Your bookings are in My Tickets</h1>
        <p className="body-small mt-base">
          This demo confirmation is only available immediately after a booking.
        </p>
        <Link className="primary-button mt-base" to="/my-tickets">
          Go to My Tickets
        </Link>
      </section>
    )
  }

  if (processing) {
    return (
      <section
        className="page-container section-spacing payment-demo"
        aria-busy="true"
      >
        <AppLoader label="Running the demo checkout animation" size="section" />
        <p className="home-eyebrow">Demonstration only</p>
        <h1 className="page-heading">Finishing your demo checkout</h1>
        <p className="body-small">
          Your booking has been created. This animation does not process a
          payment.
        </p>
      </section>
    )
  }

  return (
    <section className="page-container section-spacing payment-demo">
      <div className="payment-success-mark" aria-hidden="true">
        <Check />
      </div>
      <p className="home-eyebrow">Demonstration only</p>
      <h1 className="page-heading">Your tickets are confirmed.</h1>
      <p className="body-large">
        Your booking is confirmed. No payment was made.
      </p>

      <div className="confirmation-card surface-card">
        <h2 className="card-heading">{confirmation.eventName}</h2>
        <p className="body-small">{confirmation.venue}</p>
        <p className="body-small">
          {formatDateTime(confirmation.dateTime)}
        </p>
        <div className="confirmation-card__summary">
          <span>{confirmation.tickets} tickets</span>
          <strong>{formatAmount(confirmation.totalPrice)}</strong>
        </div>
      </div>

      <p className="caption payment-demo-disclaimer">
        This is a visual checkout simulation. No payment gateway was used and
        no card or banking information was collected.
      </p>

      <div className="payment-demo__actions">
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

export default PaymentSuccessPage
