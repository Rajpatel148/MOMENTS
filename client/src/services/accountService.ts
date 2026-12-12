import type { UserRole } from '../auth/authTypes'
import { apiClient } from './apiClient'

export interface AccountProfile {
  id: string
  name: string
  email: string
  role: UserRole
  city: string | null
  state: string | null
  country: string | null
  createdAt: string
  updatedAt: string
}

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

export async function updateAccount(input: {
  name?: string
  email?: string
  city?: string | null
  state?: string | null
  country?: string | null
}): Promise<AccountProfile> {
  const { data: response } = await apiClient.patch<
    ApiResponse<{ user: AccountProfile }>
  >('/auth/me', input)

  if (!response.success || !response.data?.user) {
    throw new Error(response.message || 'Unable to update account details.')
  }

  return response.data.user
}
