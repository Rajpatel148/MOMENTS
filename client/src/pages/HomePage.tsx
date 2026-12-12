import { Link } from 'react-router-dom'
import { CircleDollarSign, Sparkles, TicketCheck } from 'lucide-react'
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
            <p className="home-eyebrow">Less planning. More going out.</p>
            <h2 className="section-heading">Make room for a good event.</h2>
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
