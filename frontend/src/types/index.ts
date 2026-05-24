export type TaskStatus = 'todo' | 'in_progress' | 'done'

export interface Task {
  _id: string
  title: string
  description?: string
  status: TaskStatus
  user: string
  createdAt: string
  updatedAt: string
}

export interface TaskPayload {
  title: string
  description?: string
  status: TaskStatus
}

export interface User {
  _id: string
  name: string
  email: string
  bio?: string
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ProfilePayload {
  name: string
  bio?: string
}

export type ApiErrorDetails = Record<string, string[]>

export interface ApiError {
  message: string
  status?: number
  details?: ApiErrorDetails
}

