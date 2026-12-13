import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '../auth/AuthContext'
import { getApiErrorMessage } from '../services/apiClient'
import {
  addBookmark,
  getAllMyBookmarks,
  getBookmarkStatus,
  removeBookmark,
  type BookmarkRecord,
} from '../services/bookmarkService'
import type { EventRecord } from '../services/eventService'

interface BookmarkContextValue {
  bookmarks: BookmarkRecord[]
  bookmarkIds: ReadonlySet<string>
  loading: boolean
  error: string
  pendingIds: ReadonlySet<string>
  checkingStatusIds: ReadonlySet<string>
  refresh: () => Promise<void>
  checkBookmarkStatus: (event: EventRecord) => Promise<void>
  toggleBookmark: (event: EventRecord) => Promise<void>
}

interface BookmarkNotice {
  message: string
  kind: 'success' | 'error'
}

const BookmarkContext = createContext<BookmarkContextValue | null>(null)

export function BookmarkProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([])
  const [loadedUserId, setLoadedUserId] = useState(user?.id)
  const [loading, setLoading] = useState(Boolean(user?.id))
  const [error, setError] = useState('')
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [checkingStatusIds, setCheckingStatusIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [notice, setNotice] = useState<BookmarkNotice | null>(null)
  const userId = user?.id
  const requestId = useRef(0)
  const loadedUserIdRef = useRef(user?.id)
  const pendingRef = useRef(new Set<string>())
  const checkingStatusRef = useRef(new Set<string>())
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showNotice = useCallback((nextNotice: BookmarkNotice) => {
    if (noticeTimer.current) {
      clearTimeout(noticeTimer.current)
    }
    setNotice(nextNotice)
    noticeTimer.current = setTimeout(() => setNotice(null), 3200)
  }, [])

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const currentRequest = ++requestId.current
    if (!userId) {
      setBookmarks([])
      loadedUserIdRef.current = undefined
      setLoadedUserId(undefined)
      pendingRef.current.clear()
      setPendingIds(new Set())
      checkingStatusRef.current.clear()
      setCheckingStatusIds(new Set())
      setError('')
      setLoading(false)
      return
    }

    if (loadedUserIdRef.current !== userId) {
      loadedUserIdRef.current = userId
      setBookmarks([])
      setLoadedUserId(userId)
      pendingRef.current.clear()
      setPendingIds(new Set())
      checkingStatusRef.current.clear()
      setCheckingStatusIds(new Set())
    }

    setLoading(true)
    setError('')
    try {
      const result = await getAllMyBookmarks(signal)
      if (currentRequest === requestId.current) {
        setBookmarks(result)
      }
    } catch (requestError) {
      if (!signal?.aborted && currentRequest === requestId.current) {
        setError(
          getApiErrorMessage(
            requestError,
            'Your bookmarks could not be loaded. Please try again.',
          ),
        )
      }
    } finally {
      if (!signal?.aborted && currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }, [userId])

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => {
      requestId.current += 1
      controller.abort()
    }
  }, [refresh])

  useEffect(
    () => () => {
      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current)
      }
    },
    [],
  )

  const toggleBookmark = useCallback(
    async (event: EventRecord) => {
      if (
        !userId ||
        loadedUserId !== userId ||
        pendingRef.current.has(event.id)
      ) {
        return
      }

      const existing = bookmarks.find(
        (bookmark) => bookmark.eventId === event.id,
      )
      const optimisticBookmark: BookmarkRecord = existing ?? {
        id: `pending-${event.id}`,
        userId,
        eventId: event.id,
        createdAt: new Date().toISOString(),
        event,
      }

      pendingRef.current.add(event.id)
      setPendingIds(new Set(pendingRef.current))
      setError('')
      setBookmarks((current) =>
        existing
          ? current.filter((bookmark) => bookmark.eventId !== event.id)
          : [optimisticBookmark, ...current],
      )

      try {
        if (existing) {
          await removeBookmark(event.id)
          showNotice({ kind: 'success', message: 'Event removed from bookmarks.' })
        } else {
          const created = await addBookmark(event.id)
          setBookmarks((current) =>
            current.map((bookmark) =>
              bookmark.eventId === event.id
                ? { ...created, event }
                : bookmark,
            ),
          )
          showNotice({ kind: 'success', message: 'Event saved to bookmarks.' })
        }
      } catch (requestError) {
        setBookmarks((current) => {
          if (existing) {
            return current.some((bookmark) => bookmark.eventId === event.id)
              ? current
              : [existing, ...current]
          }
          return current.filter((bookmark) => bookmark.eventId !== event.id)
        })
        showNotice({
          kind: 'error',
          message: getApiErrorMessage(
            requestError,
            'The bookmark could not be updated. Please try again.',
          ),
        })
      } finally {
        pendingRef.current.delete(event.id)
        setPendingIds(new Set(pendingRef.current))
      }
    },
    [bookmarks, loadedUserId, showNotice, userId],
  )

  const visibleBookmarks = loadedUserId === userId ? bookmarks : []
  const bookmarkIds = useMemo(
    () => new Set(visibleBookmarks.map((bookmark) => bookmark.eventId)),
    [visibleBookmarks],
  )

  const checkBookmarkStatus = useCallback(
    async (event: EventRecord) => {
      if (
        !userId ||
        loading ||
        loadedUserId !== userId ||
        checkingStatusRef.current.has(event.id)
      ) {
        return
      }

      checkingStatusRef.current.add(event.id)
      setCheckingStatusIds(new Set(checkingStatusRef.current))
      try {
        const isBookmarked = await getBookmarkStatus(event.id)
        if (!isBookmarked) {
          setBookmarks((current) =>
            current.filter((bookmark) => bookmark.eventId !== event.id),
          )
        } else if (
          !bookmarks.some((bookmark) => bookmark.eventId === event.id)
        ) {
          await refresh()
        }
      } catch (requestError) {
        showNotice({
          kind: 'error',
          message: getApiErrorMessage(
            requestError,
            'Bookmark status could not be checked.',
          ),
        })
      } finally {
        checkingStatusRef.current.delete(event.id)
        setCheckingStatusIds(new Set(checkingStatusRef.current))
      }
    },
    [bookmarks, loadedUserId, loading, refresh, showNotice, userId],
  )

  const value = useMemo<BookmarkContextValue>(
    () => ({
      bookmarks: visibleBookmarks,
      bookmarkIds,
      loading: loading || Boolean(userId && loadedUserId !== userId),
      error,
      pendingIds,
      checkingStatusIds,
      refresh,
      checkBookmarkStatus,
      toggleBookmark,
    }),
    [
      bookmarkIds,
      checkingStatusIds,
      checkBookmarkStatus,
      error,
      loadedUserId,
      loading,
      pendingIds,
      refresh,
      toggleBookmark,
      userId,
      visibleBookmarks,
    ],
  )

  return (
    <BookmarkContext.Provider value={value}>
      {children}
      {notice && (
        <div
          aria-live={notice.kind === 'error' ? 'assertive' : 'polite'}
          className={`bookmark-toast bookmark-toast--${notice.kind}`}
          role={notice.kind === 'error' ? 'alert' : 'status'}
        >
          {notice.message}
        </div>
      )}
    </BookmarkContext.Provider>
  )
}

export function useBookmarks() {
  const context = useContext(BookmarkContext)
  if (!context) {
    throw new Error('useBookmarks must be used within a BookmarkProvider.')
  }
  return context
}