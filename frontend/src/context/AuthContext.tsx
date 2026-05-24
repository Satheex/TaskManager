import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { PropsWithChildren } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { authApi, profileApi } from '../services/api'
import type { AuthResponse, ProfilePayload, User } from '../types'

interface AuthContextValue {
  user: User | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean
  login: (credentials: { email: string; password: string }) => Promise<AuthResponse['user']>
  register: (payload: { name: string; email: string; password: string }) => Promise<
    AuthResponse['user']
  >
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
  updateProfile: (payload: ProfilePayload) => Promise<User>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  const bootstrap = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const response = await profileApi.getProfile(token)
      setUser(response.user)
    } catch (error) {
      console.error('Failed to bootstrap session', error)
      localStorage.removeItem('token')
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  const handleAuthSuccess = (payload: AuthResponse) => {
    localStorage.setItem('token', payload.token)
    setToken(payload.token)
    setUser(payload.user)
  }

  const login = useCallback(
    async (credentials: { email: string; password: string }) => {
      const response = await authApi.login(credentials)
      handleAuthSuccess(response)
      const redirectTo =
        (location.state as Record<string, string> | undefined)?.from || '/dashboard'
      navigate(redirectTo, { replace: true })
      return response.user
    },
    [location.state, navigate],
  )

  const register = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const response = await authApi.register(payload)
      handleAuthSuccess(response)
      navigate('/dashboard', { replace: true })
      return response.user
    },
    [navigate],
  )

  const logout = useCallback(async () => {
    if (token) {
      try {
        await authApi.logout(token)
      } catch (error) {
        console.warn('Logout request failed', error)
      }
    }
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate, token])

  const refreshProfile = useCallback(async () => {
    if (!token) return
    const response = await profileApi.getProfile(token)
    setUser(response.user)
  }, [token])

  const updateProfile = useCallback(
    async (payload: ProfilePayload) => {
      if (!token) throw new Error('Not authenticated')
      const response = await profileApi.updateProfile(token, payload)
      setUser(response.user)
      return response.user
    },
    [token],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
    }),
    [user, token, loading, login, register, logout, refreshProfile, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

