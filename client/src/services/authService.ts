import { isAuthUser, type AuthSession } from '../auth/authTypes'
import { apiClient } from './apiClient'

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

interface LoginResponse {
  user: unknown
  token: unknown
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  city?: string
  state?: string
  country?: string
}

interface RegisterResponse {
  name: string
  email: string
  role: 'USER'
  city: string | null
  state: string | null
  country: string | null
}

export async function register(input: RegisterInput): Promise<RegisterResponse> {
  const { data: response } = await apiClient.post<ApiResponse<RegisterResponse>>(
    '/auth/register',
    input,
  )

  if (!response.success || !response.data) {
    throw new Error(response.message || 'Registration failed.')
  }

  return response.data
}

export async function login(
  credentials: { email: string; password: string },
): Promise<AuthSession> {
  const { data: response } = await apiClient.post<ApiResponse<LoginResponse>>(
    '/auth/login',
    credentials,
  )

  const payload = response.data
  if (!response.success || !payload) {
    throw new Error(response.message || 'Login failed.')
  }

  if (
    typeof payload.token !== 'string' ||
    !payload.token ||
    !isAuthUser(payload.user)
  ) {
    throw new Error('The server returned an invalid login response.')
  }

  return {
    token: payload.token,
    user: payload.user,
  }
}

export async function logout(token: string): Promise<void> {
  const { data: response } = await apiClient.post<ApiResponse<null>>(
    '/auth/logout',
    null,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )

  if (!response.success) {
    throw new Error(response.message || 'Logout failed.')
  }
}
