import type { ReactNode } from 'react'

type MovingSpeed = 'fast' | 'normal' | 'slow'
type MovingDirection = 'left' | 'right'

interface InfiniteMovingCardsProps<T> {
  items: readonly T[]
  renderItem: (item: T, index: number, isDuplicate: boolean) => ReactNode
  direction?: MovingDirection
  speed?: MovingSpeed
  pauseOnHover?: boolean
  className?: string
}

function InfiniteMovingCards<T>({
  items,
  renderItem,
  direction = 'left',
  speed = 'normal',
  pauseOnHover = true,
  className = '',
}: InfiniteMovingCardsProps<T>) {
  if (items.length === 0) {
    return null
  }

  const classes = ['infinite-moving-cards', className].filter(Boolean).join(' ')
  const renderSet = (isDuplicate: boolean) =>
    items.map((item, index) => (
      <li
        className="infinite-moving-cards__item"
        key={`${isDuplicate ? 'duplicate' : 'item'}-${index}`}
      >
        {renderItem(item, index, isDuplicate)}
      </li>
    ))

  return (
    <div
      className={classes}
      data-direction={direction}
      data-pause-on-hover={pauseOnHover}
      data-speed={speed}
    >
      <div className="infinite-moving-cards__track">
        <ul className="infinite-moving-cards__set">{renderSet(false)}</ul>
        <ul
          aria-hidden="true"
          className="infinite-moving-cards__set"
        >
          {renderSet(true)}
        </ul>
      </div>
    </div>
  )
}

export default InfiniteMovingCards
