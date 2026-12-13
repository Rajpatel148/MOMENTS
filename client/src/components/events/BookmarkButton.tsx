
import type { MouseEvent } from 'react'
import { Heart, LoaderCircle } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { useBookmarks } from '../../bookmarks/BookmarkContext'
import type { EventRecord } from '../../services/eventService'

interface BookmarkButtonProps {
  event: EventRecord
  variant?: 'icon' | 'action'
  className?: string
}

function BookmarkButton({
  event,
  variant = 'icon',
  className = '',
}: BookmarkButtonProps) {
  const { user } = useAuth()

  const {
    bookmarkIds,
    checkingStatusIds,
    loading,
    pendingIds,
    toggleBookmark,
  } = useBookmarks()

  const navigate = useNavigate()
  const location = useLocation()

  const isBookmarked = bookmarkIds.has(event.id)
  const isPending = pendingIds.has(event.id)
  const isCheckingStatus = checkingStatusIds.has(event.id)

  const isBusy = isPending || isCheckingStatus

  const label = isBookmarked ? 'Saved' : 'Save Event'

  async function handleClick(
    clickEvent: MouseEvent<HTMLButtonElement>
  ) {
    clickEvent.preventDefault()
    clickEvent.stopPropagation()

    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }

    await toggleBookmark(event)
  }

  return (
    <button
      type="button"
      aria-busy={isBusy}
      aria-label={
        variant === 'icon'
          ? isBookmarked
            ? `Remove ${event.name} from bookmarks`
            : `Save ${event.name} to bookmarks`
          : undefined
      }
      aria-pressed={isBookmarked}
      disabled={
        isBusy || (Boolean(user) && loading)
      }
      onClick={handleClick}
      className={`
        inline-flex shrink-0 items-center justify-center
        transition-all duration-200 ease-in-out
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-indigo-500
        focus-visible:ring-offset-2
        disabled:cursor-not-allowed
        disabled:opacity-60

        ${
          variant === 'icon'
            ? `
              h-10 w-10
              rounded-full
              bg-white
              text-gray-700
              shadow-md
              hover:scale-110
              hover:bg-gray-50
              active:scale-95
            `
            : `
              gap-2
              rounded-lg
              px-4 py-2
              text-sm font-semibold
              ${
                isBookmarked
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }
            `
        }

        ${className}
      `}
    >
      {isBusy ? (
        <LoaderCircle
          aria-hidden="true"
          size={variant === 'action' ? 18 : 21}
          className="animate-spin"
        />
      ) : (
        <Heart
          aria-hidden="true"
          size={variant === 'action' ? 18 : 21}
          strokeWidth={2.5}
          className={`
            transition-all duration-200
            ${
              isBookmarked
                ? 'fill-red-500 text-red-500'
                : 'fill-transparent text-gray-700'
            }
          `}
        />
      )}

      {variant === 'action' && (
        <span>
          {isPending ? 'Saving…' : label}
        </span>
      )}
    </button>
  )
}

export default BookmarkButton
