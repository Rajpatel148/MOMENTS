import { apiClient } from './apiClient'
import type { EventRecord } from './eventService'

export interface AdminEventInput {
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  city: string
  state: string
  country: string
  ticketPrice: number
  totalSeats: number
}

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

function unwrapResponse<T>(response: ApiResponse<T>, fallback: string): T {
  if (
    !response.success ||
    response.data === null ||
    response.data === undefined
  ) {
    throw new Error(response.message || fallback)
  }

  return response.data
}

export async function createAdminEvent(input: AdminEventInput) {
  const { data } = await apiClient.post<ApiResponse<EventRecord>>(
    '/events',
    input,
  )

  return unwrapResponse(data, 'The event could not be created.')
}

export async function updateAdminEvent(
  id: string,
  input: AdminEventInput,
) {
  const { data } = await apiClient.put<ApiResponse<EventRecord>>(
    `/events/${encodeURIComponent(id)}`,
    input,
  )

  return unwrapResponse(data, 'The event could not be updated.')
}

export async function deleteAdminEvent(id: string) {
  const { data } = await apiClient.delete<ApiResponse<boolean>>(
    `/events/${encodeURIComponent(id)}`,
  )

  unwrapResponse(data, 'The event could not be deleted.')
}

export async function addEventSeats(id: string, seats: number) {
  const { data } = await apiClient.post<ApiResponse<EventRecord>>(
    `/events/${encodeURIComponent(id)}/add-seats`,
    { seats },
  )

  return unwrapResponse(data, 'Seats could not be added.')
}

export async function uploadAdminEventPhoto(id: string, photo: File) {
  const { data } = await apiClient.put<
    ApiResponse<{ eventId: string; photoUpdatedAt: string }>
  >(`/events/${encodeURIComponent(id)}/photo`, photo, {
    headers: { 'Content-Type': photo.type },
  })

  return unwrapResponse(data, 'The event photo could not be uploaded.')
}

export async function removeAdminEventPhoto(id: string) {
  const { data } = await apiClient.delete<ApiResponse<boolean>>(
    `/events/${encodeURIComponent(id)}/photo`,
  )

  return unwrapResponse(data, 'The event photo could not be removed.')
}
