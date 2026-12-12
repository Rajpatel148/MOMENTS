
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import EventArtwork from './EventArtwork'
import type { EventRecord } from '../../services/eventService'
import {
  formatAmount,
  formatDate,
  formatDateTime,
} from '../../utils/formatters'

type EventCardRecord = EventRecord & {
  image?: string
  currency?: string
  timeZone?: string
}

const DASHBOARD_EVENT_IMAGE = '/images/benefits/image.png'

function EventCard({
  event,
  showBookAction = false,
  tabIndex,
  variant = 'default',
}: {
  event: EventCardRecord
  index?: number
  showBookAction?: boolean
  tabIndex?: number
  variant?: 'default' | 'dashboard'
}) {
  const { status, user } = useAuth()

  const eventPath =
    status === 'authenticated' && user
      ? `/events/${encodeURIComponent(event.id)}`
      : '/login'

  const isDashboard = variant === 'dashboard'

  return (
    <article className="group overflow-hidden rounded-2xl border border-gray-100 bg-white p-2.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">

      <Link
        className="block text-inherit no-underline"
        tabIndex={tabIndex}
        to={eventPath}
      >
        {/* Event Poster */}
        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-100">

          <EventArtwork
            name={event.name}
            category={event.category}
            city={event.city}
            image={
              isDashboard
                ? DASHBOARD_EVENT_IMAGE
                : event.image
            }
            imageOnly={isDashboard}
            tone="light"
          />

          {/* Favorite Button */}
          <button
            type="button"
            aria-label="Add event to favorites"
            onClick={(e) => e.preventDefault()}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white/95 text-gray-800 shadow-md backdrop-blur-sm transition-all hover:scale-110 hover:text-red-500"
          >
            <Heart size={19} strokeWidth={1.8} />
          </button>
        </div>

        {/* Event Details */}
        <div className="px-1.5 pb-2 pt-3">

          {/* Event Name */}
          <h3 className="mb-2 line-clamp-2 text-[17px] font-bold leading-snug tracking-tight text-gray-900">
            {event.name}
          </h3>

          {/* Date */}
          <time
            className="mb-1 block text-sm font-semibold text-blue-600"
            dateTime={event.dateTime}
          >
            {isDashboard
              ? formatDate(event.dateTime, event.timeZone)
              : formatDateTime(event.dateTime, event.timeZone)}
          </time>

          {/* Venue */}
          <p className="mb-2 line-clamp-1 text-sm text-gray-500">
            {event.venue}, {event.city}
          </p>

          {/* Ticket Price */}
          <p className="text-[15px] font-bold text-gray-900">
            From {formatAmount(event.ticketPrice, event.currency)}
          </p>

        </div>
      </Link>

      {/* Book Action */}
      {showBookAction && (
        <Link
          aria-label={`Book tickets for ${event.name}`}
          className="mt-2 block rounded-xl bg-gray-900 px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-blue-600"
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
