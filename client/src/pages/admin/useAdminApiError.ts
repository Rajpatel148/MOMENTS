import axios from 'axios'
import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'

export function useAdminApiError() {
  const { expireSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  return useCallback(
    (error: unknown) => {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined

      if (status !== 401 && status !== 403) {
        return false
      }

      const sessionMessage =
        status === 401
          ? 'Your session expired. Sign in again to continue.'
          : 'Administrator access changed. Sign in again to refresh your access.'
      expireSession(sessionMessage)
      navigate('/login', {
        replace: true,
        state: {
          from: location,
          sessionMessage,
        },
      })

      return true
    },
    [expireSession, location, navigate],
  )
}
