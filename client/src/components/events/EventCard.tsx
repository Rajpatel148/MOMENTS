import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import EventArtwork from './EventArtwork'
import type { EventRecord } from '../../services/eventService'
import { formatAmount, formatDateTime } from '../../utils/formatters'

type EventCardRecord = EventRecord & {
  image?: string
  currency?: string
  timeZone?: string
}

function EventCard({
  event,
  index = 0,
  showBookAction = false,
  tabIndex,
}: {
  event: EventCardRecord
  index?: number
  showBookAction?: boolean
  tabIndex?: number
}) {
  const { status, user } = useAuth()
  const eventPath =
    status === 'authenticated' && user
      ? `/events/${encodeURIComponent(event.id)}`
      : '/login'
  const posterTone = event.image
    ? 'dark'
    : index % 2 === 1
      ? 'light'
      : 'dark'

  return (
    <article className="event-card">
      <Link className="event-card__link" tabIndex={tabIndex} to={eventPath}>
        <EventArtwork
          name={event.name}
          category={event.category}
          city={event.city}
          image={event.image}
          tone={posterTone}
        />
        <div className="event-card__details">
          <h3 className="card-heading">{event.name}</h3>
          <time className="body-small" dateTime={event.dateTime}>
            {formatDateTime(event.dateTime, event.timeZone)}
          </time>
          <p className="body-small">
            {event.venue}, {event.city}
          </p>
          <p className="event-card__price">
            From {formatAmount(event.ticketPrice, event.currency)}
          </p>
        </div>
      </Link>
      {showBookAction && (
        <Link
          aria-label={`Book tickets for ${event.name}`}
          className="primary-button event-card__book"
          tabIndex={tabIndex}
          to={eventPath}
        >
          Book tickets
        </Link>
      )}
    </article>
  )
}

export default EventCard
