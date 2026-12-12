import { apiClient } from './apiClient'

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface BookingEvent {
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
}

export interface BookingRecord {
  id: string
  userId: string
  eventId: string
  tickets: number
  unitPrice: string
  totalPrice: string
  bookedAt: string
  status: BookingStatus
  event?: BookingEvent
}

export interface BookingPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface BookingPage {
  bookings: BookingRecord[]
  pagination: BookingPagination
}

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

interface CreateBookingResult {
  booking: BookingRecord
  availableSeats: number
}

interface CancelBookingResult {
  type: 'SUCCESS'
  booking: BookingRecord
  availableSeats: number
}

function unwrap<T>(response: ApiResponse<T>, fallback: string): T {
  if (!response.success || !response.data) {
    throw new Error(response.message || fallback)
  }

  return response.data
}

export async function createBooking(eventId: string, tickets: number) {
  const { data } = await apiClient.post<ApiResponse<CreateBookingResult>>(
    `/events/${encodeURIComponent(eventId)}/book`,
    { tickets },
  )

  const result = unwrap(data, 'Unable to create the booking.')
  if (!result.booking || typeof result.availableSeats !== 'number') {
    throw new Error('The server returned an invalid booking response.')
  }

  return result
}

export async function getMyBookings(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ApiResponse<BookingPage>>(
    '/bookings/me',
    { params, signal },
  )

  const result = unwrap(data, 'Unable to load your tickets.')
  if (
    !Array.isArray(result.bookings) ||
    !result.pagination ||
    !Number.isInteger(result.pagination.page) ||
    !Number.isInteger(result.pagination.limit) ||
    !Number.isInteger(result.pagination.total) ||
    !Number.isInteger(result.pagination.totalPages) ||
    result.pagination.totalPages < 0
  ) {
    throw new Error('The server returned an invalid bookings response.')
  }

  return result
}

export async function getAllMyBookings(signal?: AbortSignal) {
  const limit = 100
  const firstPage = await getMyBookings({ page: 1, limit }, signal)
  const bookings = [...firstPage.bookings]

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await getMyBookings({ page, limit }, signal)
    bookings.push(...result.bookings)
  }

  return bookings
}

export async function cancelBooking(bookingId: string) {
  const { data } = await apiClient.post<ApiResponse<CancelBookingResult>>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
  )

  return unwrap(data, 'Unable to cancel this booking.')
}
