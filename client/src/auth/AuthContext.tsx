import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  isAuthSession,
  type AuthSession,
  type AuthStatus,
  type AuthUser,
} from './authTypes'
import { setAuthorizationToken } from '../services/apiClient'
import * as authService from '../services/authService'

const SESSION_STORAGE_KEY = 'tikit.auth.session'

interface AuthState {
  status: AuthStatus
  session: AuthSession | null
  initializationError: string | null
}

interface AuthContextValue extends AuthState {
  user: AuthUser | null
  token: string | null
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
  updateUserProfile: (profile: Pick<AuthUser, 'name' | 'email'>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredSession(): AuthSession | null {
  const serialized = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
  if (!serialized) {
    return null
  }

  const parsed: unknown = JSON.parse(serialized)
  if (!isAuthSession(parsed)) {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
    console.warn('Discarded an invalid saved authentication session.')
    return null
  }

  return parsed
}

function initializeAuthState(): AuthState {
  try {
    const session = readStoredSession()
    setAuthorizationToken(session?.token ?? null)
    return {
      status: session ? 'authenticated' : 'unauthenticated',
      session,
      initializationError: null,
    }
  } catch (error) {
    console.error('Authentication initialization failed:', error)
    return {
      status: 'error',
      session: null,
      initializationError:
        'Could not restore the saved sign-in. Please sign in again.',
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initializeAuthState)

  async function login(email: string, password: string) {
    const session = await authService.login({ email, password })
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(session),
    )
    setAuthorizationToken(session.token)
    setState({
      status: 'authenticated',
      session,
      initializationError: null,
    })
    return session.user
  }

  async function logout() {
    const session = state.session
    if (!session) {
      return
    }

    let logoutError: unknown
    try {
      await authService.logout(session.token)
    } catch (error) {
      logoutError = error
    } finally {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
      setAuthorizationToken(null)
      setState({
        status: 'unauthenticated',
        session: null,
        initializationError: null,
      })
    }

    if (logoutError) {
      throw logoutError
    }
  }

  function updateUserProfile(profile: Pick<AuthUser, 'name' | 'email'>) {
    if (!state.session) {
      throw new Error('Cannot update a profile without an active session.')
    }

    const session: AuthSession = {
      ...state.session,
      user: {
        ...state.session.user,
        ...profile,
      },
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    setState({
      status: 'authenticated',
      session,
      initializationError: null,
    })
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      user: state.session?.user ?? null,
      token: state.session?.token ?? null,
      login,
      logout,
      updateUserProfile,
    }),
    [state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }

  return context
}
