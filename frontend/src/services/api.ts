import type {
  ApiError,
  AuthResponse,
  ProfilePayload,
  Task,
  TaskPayload,
  ApiErrorDetails,
} from '../types'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:5000/api'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
  params?: Record<string, string | number | undefined>
}

const buildQuery = (params?: Record<string, string | number | undefined>) => {
  if (!params) return ''
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.append(key, String(value))
    }
  })

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, params } = options
  const url = `${API_BASE_URL}${path}${buildQuery(params)}`

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error: ApiError = {
      message: data?.message ?? 'Something went wrong',
      status: response.status,
      details: data?.errors as ApiErrorDetails | undefined,
    }
    throw error
  }

  return data as T
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: payload }),
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: payload }),
  logout: (token: string | null) =>
    request<{ success: boolean }>('/auth/logout', { method: 'POST', token }),
}

export const profileApi = {
  getProfile: (token: string) => request<{ user: AuthResponse['user'] }>('/profile', { token }),
  updateProfile: (token: string, payload: ProfilePayload) =>
    request<{ user: AuthResponse['user'] }>('/profile', {
      method: 'PATCH',
      token,
      body: payload,
    }),
}

export const taskApi = {
  list: (
    token: string,
    params?: { search?: string; status?: string; page?: number; limit?: number },
  ) => request<{ tasks: Task[] }>('/tasks', { token, params }),
  create: (token: string, payload: TaskPayload) =>
    request<{ task: Task }>('/tasks', { method: 'POST', token, body: payload }),
  update: (token: string, id: string, payload: TaskPayload) =>
    request<{ task: Task }>(`/tasks/${id}`, { method: 'PUT', token, body: payload }),
  remove: (token: string, id: string) =>
    request<{ success: boolean }>(`/tasks/${id}`, { method: 'DELETE', token }),
}

