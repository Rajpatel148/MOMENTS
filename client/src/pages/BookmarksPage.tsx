import { Link } from 'react-router-dom'
import EventCard from '../components/events/EventCard'
import { useBookmarks } from '../bookmarks/BookmarkContext'
import './userPages.css'

function BookmarksPage() {
  const { bookmarks, loading, error, refresh } = useBookmarks()

  return (
    <section
      aria-busy={loading}
      className="page-container section-spacing my-10"
    >
      <header className="bookmarks-page__header mb-8">
        <div>
          <h1 className="page-heading">Your Bookmarks</h1>
          <p className="body-small mt-sm">
            Keep the events you love close by.
          </p>
        </div>
      </header>

      {loading && (
        <>
          <p className="sr-only" role="status">Loading your bookmarks</p>
          <div className="bookmarks-skeleton-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="bookmarks-skeleton-card" key={index}>
                <div className="skeleton bookmarks-skeleton-card__poster" />
                <div className="skeleton bookmarks-skeleton-card__line" />
                <div className="skeleton bookmarks-skeleton-card__line bookmarks-skeleton-card__line--short" />
              </div>
            ))}
          </div>
        </>
      )}

      {!loading && error && (
        <div className="user-status error-state" role="alert">
          <h2 className="card-heading">Bookmarks unavailable</h2>
          <p className="body-small mt-sm">{error}</p>
          <button
            className="secondary-button mt-base"
            onClick={() => void refresh()}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && bookmarks.length === 0 && (
        <div className="user-status empty-state">
          <h2 className="card-heading">No saved events yet</h2>
          <p className="body-small mt-sm">
            Save an event to keep it on your list.
          </p>
          <Link className="primary-button mt-base inline-flex" to="/dashboard">
            Explore events
          </Link>
        </div>
      )}

      {!loading && !error && bookmarks.length > 0 && (
         <div
              className="
      grid w-full
      grid-cols-2
      items-start
      gap-x-4 gap-y-7
      md:grid-cols-3
      lg:grid-cols-4
    "
            >
          {bookmarks.map((bookmark) => (
            <EventCard event={bookmark.event} key={bookmark.id} />
          ))}
        </div>
      )}

    </section>
  )
}

export default BookmarksPage