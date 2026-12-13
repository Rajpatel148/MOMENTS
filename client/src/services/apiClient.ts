import axios from 'axios'
import useLoader from '../hooks/useLoader'

const baseURL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
).replace(/\/+$/, '')

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

const requestLoaders = new WeakMap<object, () => void>()

apiClient.interceptors.request.use((config) => {
  requestLoaders.set(config, useLoader.getState().beginLoading())
  return config
})

function finishRequest(config?: object) {
  if (!config) {
    return
  }

  const finishLoading = requestLoaders.get(config)
  if (finishLoading) {
    requestLoaders.delete(config)
    finishLoading()
  }
}

apiClient.interceptors.response.use(
  (response) => {
    finishRequest(response.config)
    return response
  },
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      finishRequest(error.config)
    }
    return Promise.reject(error)
  },
)

export function setAuthorizationToken(token: string | null) {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`
    return
  }

  delete apiClient.defaults.headers.common.Authorization
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Unable to reach the server. Check your connection and try again.'
    }

    if (error.response.status >= 500) {
      return fallback
    }

    const data: unknown = error.response?.data
    if (
      typeof data === 'object' &&
      data !== null &&
      'message' in data &&
      typeof data.message === 'string'
    ) {
      return data.message
    }
  }

  return error instanceof Error ? error.message : fallback
}
