import { apiClient } from './apiClient'

export interface EventRecord {
  id: string
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  city: string
  state: string
  country: string
  ticketPrice: string
  totalSeats: number
  availableSeats: number
  createdAt: string
  updatedAt: string
  photoUpdatedAt?: string | null
}

export function getEventPhotoUrl(
  event: Pick<EventRecord, 'id' | 'photoUpdatedAt'>,
) {
  if (!event.photoUpdatedAt) {
    return undefined
  }

  return apiClient.getUri({
    url: `/events/${encodeURIComponent(event.id)}/photo`,
    params: { v: new Date(event.photoUpdatedAt).getTime() },
  })
}

export interface EventPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface EventPage {
  events: EventRecord[]
  pagination: EventPagination
}

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

export interface EventSearchParams {
  name?: string
  venue?: string
  category?: string
  dateFrom?: string
  dateTo?: string
  minPrice?: number
  maxPrice?: number
  page?: number
  limit?: number
}

function unwrapEventPage(response: ApiResponse<EventPage>) {
  if (!response.success || !response.data) {
    throw new Error(response.message || 'Unable to load events.')
  }

  if (!Array.isArray(response.data.events)) {
    throw new Error('The server returned an invalid events response.')
  }

  const { pagination } = response.data
  if (
    !pagination ||
    !Number.isInteger(pagination.page) ||
    !Number.isInteger(pagination.limit) ||
    !Number.isInteger(pagination.total) ||
    !Number.isInteger(pagination.totalPages) ||
    pagination.totalPages < 0
  ) {
    throw new Error('The server returned invalid event pagination details.')
  }

  return response.data
}

export async function listEvents(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ApiResponse<EventPage>>('/events', {
    params,
    signal,
  })

  return unwrapEventPage(data)
}

export async function listAllEvents(signal?: AbortSignal) {
  const pageSize = 100
  const firstPage = await listEvents({ page: 1, limit: pageSize }, signal)
  const events = [...firstPage.events]

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await listEvents({ page, limit: pageSize }, signal)
    events.push(...result.events)
  }

  return events
}

export async function getEventById(id: string, signal?: AbortSignal) {
  const events = await listAllEvents(signal)
  return events.find((event) => event.id === id) ?? null
}

export async function searchEvents(
  params: EventSearchParams,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ApiResponse<EventPage>>(
    '/events/search',
    { params, signal },
  )

  return unwrapEventPage(data)
}
