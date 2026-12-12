export type ArtworkTone = 'dark' | 'light' | 'accent'

function EventArtwork({
  name,
  category,
  city,
  image,
  tone = 'dark',
}: {
  name: string
  category: string
  city: string
  image?: string
  tone?: ArtworkTone
}) {
  return (
    <div
      className={`event-poster event-poster--${tone}${image ? ' event-poster--with-image' : ''}`}
      role="img"
      aria-label={`Event poster for ${name} in ${city}`}
    >
      {image && (
        <img
          alt=""
          className="event-poster__image"
          loading="eager"
          src={image}
        />
      )}
      <span className="event-poster__eyebrow">
        AFTERHOURS / {category}
      </span>
      <span className="event-poster__title">{name}</span>
      <span className="event-poster__city">{city}</span>
    </div>
  )
}

export default EventArtwork
