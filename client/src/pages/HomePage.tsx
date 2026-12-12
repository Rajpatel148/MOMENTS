import { Link } from 'react-router-dom'
import EventCard from '../components/events/EventCard'
import InfiniteMovingCards from '../components/ui/InfiniteMovingCards'
import demoEventsData from '../data/demo-events.json'
import type { EventRecord } from '../services/eventService'
import './publicPages.css'

const demoEvents = demoEventsData satisfies (EventRecord & {
  image: string
  currency: string
  timeZone: string
})[]

const benefits = [
  {
    image: '/images/benefits/easy-ticketing.png',
    description: 'Get tickets in less time than it took to read this',
  },
  {
    image: '/images/benefits/upfront-pricing.png',
    description: 'See the full price upfront, with no surprises at checkout',
  },
  {
    image: '/images/benefits/personalised-recommendations.png',
    description: 'Personalised recommendations on your unique Home feed',
  },
]

function HomePage() {
  return (
    <div className="home-page">
      <section className="home-hero page-container">
        <div className="home-hero__copy">
          <p className="home-eyebrow">Good events start here</p>
          <h1 className="home-hero__title">
            FIND YOUR
            <br />
          NEXT JOYFUL 
            <br />
            MOMENTS
          </h1>
          <p className="home-hero__description">
            Live music, late nights, and the people you want to be there with.
            Find what is happening after hours.
          </p>
          <div className="home-hero__actions">
            <Link className="primary-button" to="/signup">
              Join MOMENTS
            </Link>
            <a className="secondary-button" href="#events">
              Explore events
            </a>
          </div>
        </div>

        <aside className="home-hero__visual" aria-label="Featured video">
          <video
            aria-hidden="true"
            autoPlay
            className="home-hero__video"
            loop
            muted
            playsInline
            preload="metadata"
            src="/videos/capped-1080p.mp4"
          />
        </aside>
      </section>

      <section className="section-spacing" id="events">
        <div className="page-container">
          <div className="home-section-heading">
            <div>
              <h2 className="section-heading">Trending events</h2>
              <p className="body-small mt-sm">
                Good things happening soon, all in one place.
              </p>
            </div>
            <a className="primary-button" href="#events">
              Browse events
            </a>
          </div>

          <InfiniteMovingCards
            items={demoEvents}
            renderItem={(event, index, isDuplicate) => (
              <EventCard
                event={event}
                index={index}
                showBookAction
                tabIndex={isDuplicate ? -1 : undefined}
              />
            )}
          />
        </div>
      </section>

      <section className="home-benefits" id="about">
        <div className="page-container">
          <div className="home-benefits__heading">
            <h2>Weirdly easy ticketing</h2>
          </div>
          <div className="home-benefits__grid">
            {benefits.map(({ image, description }) => (
              <article className="home-benefit" key={description}>
                <img
                  alt=""
                  className="home-benefit__image"
                  loading="lazy"
                  src={image}
                />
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
