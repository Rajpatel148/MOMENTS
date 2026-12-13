
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import BookmarkButton from './BookmarkButton'
import { getEventPhotoUrl, type EventRecord } from '../../services/eventService'
import {
  formatAmount,
  formatDateTime,
} from '../../utils/formatters'

type EventCardRecord = EventRecord & {
  image?: string
  currency?: string
  timeZone?: string
}

function EventCard({
  event,
  showBookAction = false,
  tabIndex,
}: {
  event: EventCardRecord
  showBookAction?: boolean
  tabIndex?: number
}) {
  const { status, user } = useAuth()

  const fallbackImage = '/images/benefits/image.png'
  const image = event.image || getEventPhotoUrl(event) || fallbackImage

  const eventPath =
    status === 'authenticated' && user
      ? `/events/${encodeURIComponent(event.id)}`
      : '/login'

  return (
    <article className="group relative flex w-full min-w-0 flex-col">

      {/* Event Poster */}
      <div
        className="
          relative aspect-square w-full
          overflow-hidden rounded-xl
          bg-gray-100
          shadow-md shadow-gray-200/70
          ring-1 ring-black/5
          transition-all duration-300
          group-hover:shadow-xl
          group-hover:shadow-gray-300/60
        "
      >
        {/* Poster Image */}
        <Link
          to={eventPath}
          tabIndex={tabIndex}
          aria-label={`View ${event.name}`}
          className="absolute inset-0 block"
        >
          <img
            src={image}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.onerror = null
              e.currentTarget.src = fallbackImage
            }}
            className="
              h-full w-full
              object-cover
              transition-transform duration-500 ease-out
              group-hover:scale-105
            "
          />
        </Link>

        {/* Heart Bookmark - Top Right */}
        <div className="absolute right-3 top-3 z-20">
          <BookmarkButton
            event={event}
            className="bookmark-button--card"
          />
        </div>
      </div>

      {/* Event Details */}
      <div className="flex min-w-0 flex-col gap-1 pt-3 pl-3">

        <Link
          to={eventPath}
          tabIndex={tabIndex}
          className="text-inherit no-underline"
        >
          {/* Event Name */}
          <h3
            className="
              line-clamp-2
              text-2xl font-semibold
              leading-snug tracking-tight
              text-gray-900
              transition-colors duration-200
              group-hover:text-indigo-600
            "
          >
            {event.name}
          </h3>

          {/* Event Date */}
          <time
            dateTime={event.dateTime}
            className="
              mt-1 block
              text-sm font-semibold
              leading-5 text-orange-600
            "
          >
            {formatDateTime(event.dateTime, event.timeZone)}
          </time>

          {/* Venue */}
          <p
            className="
              truncate
              text-sm leading-5
              text-gray-500
            "
          >
            {event.venue}, {event.city}
          </p>

          {/* Ticket Price */}
          <p
            className="
              text-sm font-semibold
              leading-5 text-gray-900
            "
          >
            From {formatAmount(event.ticketPrice, event.currency)}
          </p>
        </Link>

        {/* Book Tickets */}
        {showBookAction && (
          <Link
            to={eventPath}
            aria-label={`Book tickets for ${event.name}`}
            tabIndex={tabIndex}
            className="
              mt-2 flex w-full
              items-center justify-center
              rounded-lg
              bg-gray-900
              px-4 py-2.5
              text-sm font-semibold text-white
              transition-all duration-200
              hover:bg-indigo-700
              active:scale-[0.98]
            "
          >
            Book tickets
          </Link>
        )}
      </div>
    </article>
  )
}

export default EventCard
