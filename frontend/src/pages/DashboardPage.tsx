import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { z } from 'zod'
import { useAuth } from '../context/AuthContext'
import { taskApi } from '../services/api'
import type { ApiError, Task, TaskPayload } from '../types'

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long'),
  bio: z.string().max(240, 'Bio must be under 240 characters').optional().or(z.literal('')),
})

const taskSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().max(500, 'Description is too long').optional(),
  status: z.enum(['todo', 'in_progress', 'done']),
})

const statusLabel: Record<Task['status'], string> = {
  todo: 'Backlog',
  in_progress: 'In Progress',
  done: 'Completed',
}

const statusBadgeColor: Record<Task['status'], string> = {
  todo: 'bg-slate-100 text-slate-600',
  in_progress: 'bg-amber-100 text-amber-700',
  done: 'bg-emerald-100 text-emerald-700',
}

const DashboardPage = () => {
  const { user, token, logout, updateProfile } = useAuth()
  const [profileForm, setProfileForm] = useState({ name: user?.name ?? '', bio: user?.bio ?? '' })
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const [tasks, setTasks] = useState<Task[]>([])
  const [taskForm, setTaskForm] = useState<TaskPayload>({ title: '', description: '', status: 'todo' })
  const [taskErrors, setTaskErrors] = useState<Record<string, string>>({})
  const [taskBanner, setTaskBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [taskLoading, setTaskLoading] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [filters, setFilters] = useState({ search: '', status: 'all' })

  useEffect(() => {
    setProfileForm({ name: user?.name ?? '', bio: user?.bio ?? '' })
  }, [user])

  const fetchTasks = useCallback(async () => {
    if (!token) return
    setTaskLoading(true)
    setTaskBanner(null)
    try {
      const response = await taskApi.list(token, {
        search: filters.search || undefined,
        status: filters.status === 'all' ? undefined : filters.status,
      })
      setTasks(response.tasks)
    } catch (error) {
      const apiError = error as ApiError
      setTaskBanner({
        type: 'error',
        message: apiError.message || 'Failed to load tasks. Please refresh.',
      })
    } finally {
      setTaskLoading(false)
    }
  }, [filters.search, filters.status, token])

  useEffect(() => {
    const timeout = setTimeout(() => {
      void fetchTasks()
    }, 300)
    return () => clearTimeout(timeout)
  }, [fetchTasks])

  const stats = useMemo(() => {
    const completed = tasks.filter((task) => task.status === 'done').length
    const inProgress = tasks.filter((task) => task.status === 'in_progress').length
    return {
      total: tasks.length,
      completed,
      inProgress,
      backlog: tasks.length - completed - inProgress,
    }
  }, [tasks])

  const resetTaskForm = () => {
    setTaskForm({ title: '', description: '', status: 'todo' })
    setTaskErrors({})
    setEditingTask(null)
  }

  const handleTaskFieldChange = (
    field: keyof TaskPayload,
    value: string | TaskPayload['status'],
  ) => {
    setTaskForm((prev) => ({ ...prev, [field]: value }))
    setTaskErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileFeedback(null)
    const validation = profileSchema.safeParse(profileForm)
    if (!validation.success) {
      setProfileFeedback({ type: 'error', message: validation.error.issues[0]?.message ?? 'Invalid data' })
      return
    }
    try {
      const sanitizedBio = validation.data.bio?.trim()
      await updateProfile({
        name: validation.data.name.trim(),
        bio: sanitizedBio ? sanitizedBio : undefined,
      })
      setProfileFeedback({ type: 'success', message: 'Profile updated successfully.' })
    } catch (error) {
      const apiError = error as ApiError
      setProfileFeedback({
        type: 'error',
        message: apiError.message || 'Unable to save profile right now.',
      })
    }
  }

  const handleTaskSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTaskBanner(null)
    const validation = taskSchema.safeParse(taskForm)
    if (!validation.success) {
      const nextErrors: Record<string, string> = {}
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0]
        if (typeof field === 'string' && !nextErrors[field]) {
          nextErrors[field] = issue.message
        }
      })
      setTaskErrors(nextErrors)
      return
    }
    if (!token) return
    try {
      const payload: TaskPayload = {
        title: validation.data.title.trim(),
        description: validation.data.description?.trim() ? validation.data.description.trim() : undefined,
        status: validation.data.status,
      }
      if (editingTask) {
        const response = await taskApi.update(token, editingTask._id, payload)
        setTasks((prev) =>
          prev.map((task) => (task._id === editingTask._id ? response.task : task)),
        )
        setTaskBanner({ type: 'success', message: 'Task updated successfully.' })
      } else {
        const response = await taskApi.create(token, payload)
        setTasks((prev) => [response.task, ...prev])
        setTaskBanner({ type: 'success', message: 'Task created successfully.' })
      }
      resetTaskForm()
    } catch (error) {
      const apiError = error as ApiError
      setTaskBanner({
        type: 'error',
        message: apiError.message || 'Unable to save the task right now.',
      })
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!token) return
    try {
      await taskApi.remove(token, taskId)
      setTasks((prev) => prev.filter((task) => task._id !== taskId))
      setTaskBanner({ type: 'success', message: 'Task deleted successfully.' })
    } catch (error) {
      const apiError = error as ApiError
      setTaskBanner({
        type: 'error',
        message: apiError.message || 'Unable to delete this task.',
      })
    }
  }

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    setTaskForm({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
    })
  }

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-10">
      <header className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white/70 p-6 shadow-sm backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-primary-600">
            Secure workspace
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Hi, {user?.name} 👋</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your profile and tasks from this unified dashboard.
          </p>
        </div>
        <button
          onClick={() => {
            void logout()
          }}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-primary-200 hover:bg-primary-50"
        >
          Logout
        </button>
      </header>

      <section className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Total tasks</p>
          <p className="mt-2 text-3xl font-semibold text-primary-600">{stats.total}</p>
          <p className="mt-1 text-xs text-slate-400">Across all statuses</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">In progress</p>
          <p className="mt-2 text-3xl font-semibold text-amber-500">{stats.inProgress}</p>
          <p className="mt-1 text-xs text-slate-400">Actively being worked on</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Completed</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-500">{stats.completed}</p>
          <p className="mt-1 text-xs text-slate-400">Marked as done</p>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Identity
            </span>
          </div>
          <form className="mt-6 space-y-5" onSubmit={handleProfileSubmit}>
            <div>
              <label className="text-sm font-medium text-slate-600" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                name="name"
                value={profileForm.name}
                onChange={(event) =>
                  setProfileForm((prev) => ({ ...prev, [event.target.name]: event.target.value }))
                }
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600" htmlFor="bio">
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                value={profileForm.bio ?? ''}
                onChange={(event) =>
                  setProfileForm((prev) => ({ ...prev, [event.target.name]: event.target.value }))
                }
                rows={3}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                placeholder="What are you focusing on this week?"
              />
            </div>
            {profileFeedback ? (
              <div
                className={`rounded-xl border px-4 py-2 text-sm ${
                  profileFeedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-600'
                }`}
              >
                {profileFeedback.message}
              </div>
            ) : null}
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Save profile
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {editingTask ? 'Update task' : 'Add a new task'}
              </h2>
              <p className="text-sm text-slate-500">
                Capture work and keep everyone aligned with status updates.
              </p>
            </div>
            {editingTask ? (
              <button
                type="button"
                className="text-sm font-semibold text-primary-600 hover:text-primary-700"
                onClick={resetTaskForm}
              >
                Cancel edit
              </button>
            ) : null}
          </div>

          <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={handleTaskSubmit}>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-slate-600" htmlFor="title">
                Title
              </label>
              <input
                id="title"
                name="title"
                value={taskForm.title}
                onChange={(event) => handleTaskFieldChange('title', event.target.value)}
                className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                  taskErrors.title ? 'border-red-400' : 'border-slate-200'
                }`}
                placeholder="Ship onboarding revamp"
              />
              {taskErrors.title ? (
                <p className="mt-1 text-sm text-red-500">{taskErrors.title}</p>
              ) : null}
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-slate-600" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                value={taskForm.description ?? ''}
                onChange={(event) => handleTaskFieldChange('description', event.target.value)}
                className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                  taskErrors.description ? 'border-red-400' : 'border-slate-200'
                }`}
                placeholder="Add context so teammates can jump in faster."
              />
              {taskErrors.description ? (
                <p className="mt-1 text-sm text-red-500">{taskErrors.description}</p>
              ) : null}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600" htmlFor="status">
                Status
              </label>
              <select
                id="status"
                name="status"
                value={taskForm.status}
                onChange={(event) =>
                  handleTaskFieldChange('status', event.target.value as TaskPayload['status'])
                }
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                <option value="todo">Backlog</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Completed</option>
              </select>
            </div>
            <div className="self-end">
              <button
                type="submit"
                className="w-full rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
              >
                {editingTask ? 'Update task' : 'Create task'}
              </button>
            </div>
          </form>

          {taskBanner ? (
            <div
              className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                taskBanner.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-red-200 bg-red-50 text-red-600'
              }`}
            >
              {taskBanner.message}
            </div>
          ) : null}
        </section>
      </div>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Activity</h2>
            <p className="text-sm text-slate-500">
              Review, search, and filter all the tasks in your workspace.
            </p>
          </div>
          <div className="flex flex-col gap-3 md:flex-row">
            <input
              type="search"
              placeholder="Search by title..."
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 md:w-64"
            />
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 md:w-40"
            >
              <option value="all">All statuses</option>
              <option value="todo">Backlog</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Completed</option>
            </select>
          </div>
        </div>

        {taskLoading ? (
          <div className="mt-8 flex h-40 items-center justify-center rounded-2xl border border-dashed border-slate-200">
            <p className="text-sm text-slate-500">Loading tasks…</p>
          </div>
        ) : tasks.length ? (
          <ul className="mt-6 divide-y divide-slate-100">
            {tasks.map((task) => (
              <li
                key={task._id}
                className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-base font-semibold text-slate-900">{task.title}</p>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeColor[task.status]}`}
                    >
                      {statusLabel[task.status]}
                    </span>
                  </div>
                  {task.description ? (
                    <p className="mt-1 text-sm text-slate-500">{task.description}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-slate-400">
                    Updated {new Date(task.updatedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300"
                    onClick={() => handleEditTask(task)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="rounded-xl border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    onClick={() => handleDeleteTask(task._id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-900">No tasks to show (yet)</p>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Try broadening your filters or add a new item using the form above.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export default DashboardPage

