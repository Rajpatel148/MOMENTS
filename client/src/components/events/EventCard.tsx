import { Link } from 'react-router-dom'
import EventArtwork from './EventArtwork'
import type { EventRecord } from '../../services/eventService'
import { formatAmount, formatDateTime } from '../../utils/formatters'

function EventCard({
  event,
  index = 0,
}: {
  event: EventRecord
  index?: number
}) {
  const posterTone = index % 2 === 1 ? 'light' : 'dark'

  return (
    <article className="event-card">
      <Link
        className="event-card__link"
        to={`/events/${encodeURIComponent(event.id)}`}
      >
        <EventArtwork
          name={event.name}
          category={event.category}
          city={event.city}
          tone={posterTone}
        />
        <div className="event-card__details">
          <h3 className="card-heading">{event.name}</h3>
          <time className="body-small" dateTime={event.dateTime}>
            {formatDateTime(event.dateTime)}
          </time>
          <p className="body-small">
            {event.venue}, {event.city}
          </p>
          <p className="event-card__price">
            From {formatAmount(event.ticketPrice)}
          </p>
        </div>
      </Link>
    </article>
  )
}

export default EventCard
