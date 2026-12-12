import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleDollarSign, Sparkles, TicketCheck } from 'lucide-react'
import AppLoader from '../components/common/AppLoader'
import EventArtwork from '../components/events/EventArtwork'
import EventCard from '../components/events/EventCard'
import { getApiErrorMessage } from '../services/apiClient'
import { listEvents, type EventRecord } from '../services/eventService'
import './publicPages.css'

const benefits = [
  {
    icon: TicketCheck,
    title: 'Plans, not paperwork',
    description: 'Find a show and make a night of it in just a few steps.',
  },
  {
    icon: CircleDollarSign,
    title: 'Know the price',
    description: 'See ticket prices up front before you decide.',
  },
  {
    icon: Sparkles,
    title: 'Something new, always',
    description: 'Discover artists, venues, and nights worth remembering.',
  },
]

function HomePage() {
  const [events, setEvents] = useState<EventRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvents() {
      setLoading(true)
      setErrorMessage('')

      try {
        const page = await listEvents(
          { page: 1, limit: 8 },
          controller.signal,
        )
        setEvents(page.events)
      } catch (error) {
        if (!controller.signal.aborted) {
          setEvents([])
          setErrorMessage(
            getApiErrorMessage(
              error,
              'Upcoming events could not be loaded. Please try again.',
            ),
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [retryCount])

  const featuredEvent = events[0]

  return (
    <div className="home-page">
      <section className="home-hero page-container">
        <div className="home-hero__copy">
          <p className="home-eyebrow">Good nights start here</p>
          <h1 className="home-hero__title">
            FIND YOUR
            <br />
            NEXT NIGHT
            <br />
            OUT
          </h1>
          <p className="home-hero__description">
            Live music, late nights, and the people you want to be there with.
            Find what is happening after hours.
          </p>
          <div className="home-hero__actions">
            <Link className="primary-button" to="/signup">
              Join AfterHours
            </Link>
            <a className="secondary-button" href="#events">
              Explore events
            </a>
          </div>
        </div>

        <aside className="home-hero__visual" aria-label="Featured event">
          <div className="home-hero__visual-top">
            <span>AFTERHOURS / LIVE</span>
            <span>01 — FEATURED</span>
          </div>
          {featuredEvent ? (
            <EventArtwork
              name={featuredEvent.name}
              category={featuredEvent.category}
              city={featuredEvent.city}
              tone="dark"
            />
          ) : (
            <EventArtwork
              name="Your next night out"
              category="LIVE"
              city="YOUR CITY"
              tone="dark"
            />
          )}
          <p className="home-hero__visual-bottom">
            {featuredEvent
              ? `${featuredEvent.venue} / ${featuredEvent.city}`
              : 'Find a show worth staying out for.'}
          </p>
        </aside>
      </section>

      <section className="home-events section-spacing" id="events">
        <div className="page-container">
          <div className="home-section-heading">
            <div>
              <p className="home-eyebrow">The city is calling</p>
              <h2 className="section-heading">Upcoming events</h2>
              <p className="body-small mt-sm">
                Good things happening soon, all in one place.
              </p>
            </div>
            <a className="primary-button" href="#events">
              Browse events
            </a>
          </div>

          {loading && (
            <div className="home-events__status" aria-busy="true">
              <AppLoader label="Loading upcoming events" size="section" />
            </div>
          )}

          {!loading && errorMessage && (
            <div className="home-events__status error-state" role="alert">
              <p>{errorMessage}</p>
              <button
                className="secondary-button mt-base"
                onClick={() => setRetryCount((count) => count + 1)}
                type="button"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !errorMessage && events.length === 0 && (
            <div className="home-events__status empty-state">
              <h3 className="card-heading">Nothing on the calendar just yet</h3>
              <p className="body-small mt-sm">
                Check back soon to find your next night out.
              </p>
            </div>
          )}

          {!loading && !errorMessage && events.length > 0 && (
            <div className="event-grid home-event-grid">
              {events.map((event, index) => (
                <EventCard event={event} index={index} key={event.id} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="home-benefits">
        <div className="page-container">
          <div className="home-benefits__heading">
            <p className="home-eyebrow">Less planning. More going out.</p>
            <h2 className="section-heading">Make room for a good night.</h2>
          </div>
          <div className="home-benefits__grid">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article className="home-benefit" key={title}>
                <Icon aria-hidden="true" className="home-benefit__icon" />
                <h3 className="card-heading">{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage
