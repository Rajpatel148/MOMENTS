export type ArtworkTone = 'dark' | 'light' | 'accent'

function EventArtwork({
  name,
  category,
  city,
  image,
  tone = 'dark',
  imageOnly = false,
}: {
  name: string
  category: string
  city: string
  image?: string
  tone?: ArtworkTone
  imageOnly?: boolean
}) {
  return (
    <div
      className={`event-poster event-poster--${tone}${image ? ' event-poster--with-image' : ''}${imageOnly ? ' event-poster--image-only' : ''}`}
      role="img"
      aria-label={
        imageOnly
          ? 'Shared AfterHours event poster'
          : `Event poster for ${name} in ${city}`
      }
    >
      {image && (
        <img
          alt=""
          className="event-poster__image"
          loading="lazy"
          src={image}
        />
      )}
      {!imageOnly && (
        <>
          <span className="event-poster__eyebrow">
            AFTERHOURS / {category}
          </span>
          <span className="event-poster__title">{name}</span>
          <span className="event-poster__city">{city}</span>
        </>
      )}
    </div>
  )
}

export default EventArtwork
