export type ArtworkTone = 'dark' | 'light' | 'accent'

function EventArtwork({
  name,
  category,
  city,
  tone = 'dark',
}: {
  name: string
  category: string
  city: string
  tone?: ArtworkTone
}) {
  return (
    <div
      className={`event-poster event-poster--${tone}`}
      role="img"
      aria-label={`Poster placeholder for ${name} in ${city}`}
    >
      <span className="event-poster__eyebrow">
        AFTERHOURS / {category}
      </span>
      <span className="event-poster__title">{name}</span>
      <span className="event-poster__city">{city}</span>
    </div>
  )
}

export default EventArtwork
