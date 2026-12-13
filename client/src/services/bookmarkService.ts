import { apiClient } from './apiClient'
import type { EventRecord } from './eventService'

export interface BookmarkRecord {
  id: string
  userId: string
  eventId: string
  createdAt: string
  event: EventRecord
}

interface BookmarkPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface BookmarkPage {
  bookmarks: BookmarkRecord[]
  pagination: BookmarkPagination
}

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

function unwrap<T>(response: ApiResponse<T>, fallback: string): T {
  if (!response.success || response.data === null) {
    throw new Error(response.message || fallback)
  }
  return response.data
}

function validateBookmarkPage(page: BookmarkPage): BookmarkPage {
  if (!Array.isArray(page.bookmarks) || !page.pagination) {
    throw new Error('The server returned an invalid bookmarks response.')
  }

  const { page: currentPage, limit, total, totalPages } = page.pagination
  if (
    !Number.isInteger(currentPage) ||
    !Number.isInteger(limit) ||
    !Number.isInteger(total) ||
    !Number.isInteger(totalPages) ||
    totalPages < 0
  ) {
    throw new Error('The server returned invalid bookmark pagination details.')
  }

  return page
}

export async function getMyBookmarks(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ApiResponse<BookmarkPage>>(
    '/bookmarks/me',
    { params, signal },
  )

  return validateBookmarkPage(
    unwrap(data, 'Unable to load your bookmarks.'),
  )
}

export async function getAllMyBookmarks(signal?: AbortSignal) {
  const limit = 100
  const firstPage = await getMyBookmarks({ page: 1, limit }, signal)
  const bookmarks = [...firstPage.bookmarks]

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await getMyBookmarks({ page, limit }, signal)
    bookmarks.push(...result.bookmarks)
  }

  return bookmarks
}

export async function addBookmark(eventId: string) {
  const { data } = await apiClient.post<
    ApiResponse<{ bookmark: Omit<BookmarkRecord, 'event'> }>
  >(`/bookmarks/${encodeURIComponent(eventId)}`)

  return unwrap(data, 'Unable to save this event.').bookmark
}

export async function removeBookmark(eventId: string) {
  const { data } = await apiClient.delete<ApiResponse<{ eventId: string }>>(
    `/bookmarks/${encodeURIComponent(eventId)}`,
  )

  return unwrap(data, 'Unable to remove this bookmark.')
}

export async function getBookmarkStatus(
  eventId: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<
    ApiResponse<{ isBookmarked: boolean }>
  >(`/bookmarks/${encodeURIComponent(eventId)}/status`, { signal })

  const result = unwrap(data, 'Unable to check bookmark status.')
  if (typeof result.isBookmarked !== 'boolean') {
    throw new Error('The server returned an invalid bookmark status.')
  }
  return result.isBookmarked
}