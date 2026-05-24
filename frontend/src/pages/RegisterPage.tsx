import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../context/AuthContext'
import type { ApiError } from '../types'

const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters long'),
    email: z
      .string()
      .min(1, 'Email is required')
      .email('Please enter a valid email address'),
    password: z
      .string()
      .min(1, 'Password is required')
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must include letters')
      .regex(/\d/, 'Password must include at least one number'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

const RegisterPage = () => {
  const { register } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }))
    setErrors((prev) => ({ ...prev, [event.target.name]: '' }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setServerError(null)
    const validation = registerSchema.safeParse(form)

    if (!validation.success) {
      const nextErrors: Record<string, string> = {}
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0]
        if (typeof field === 'string' && !nextErrors[field]) {
          nextErrors[field] = issue.message
        }
      })
      setErrors(nextErrors)
      return
    }

    try {
      setIsSubmitting(true)
      const { confirmPassword, ...payload } = validation.data
      await register(payload)
    } catch (error) {
      const apiError = error as ApiError
      setServerError(apiError.message || 'Unable to create your account right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold text-slate-900">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">
          Spin up a secure dashboard for your team in just a few steps.
        </p>

        <form className="mt-8 grid gap-6 md:grid-cols-2" onSubmit={handleSubmit} noValidate>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-600" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                errors.name ? 'border-red-400' : 'border-slate-200'
              }`}
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
            />
            {errors.name ? <p className="mt-1 text-sm text-red-500">{errors.name}</p> : null}
          </div>

          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-600" htmlFor="email">
              Work email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                errors.email ? 'border-red-400' : 'border-slate-200'
              }`}
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
            />
            {errors.email ? <p className="mt-1 text-sm text-red-500">{errors.email}</p> : null}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-600" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                errors.password ? 'border-red-400' : 'border-slate-200'
              }`}
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
            />
            {errors.password ? (
              <p className="mt-1 text-sm text-red-500">{errors.password}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Min 8 chars, include letters and at least one number.
              </p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-600" htmlFor="confirmPassword">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                errors.confirmPassword ? 'border-red-400' : 'border-slate-200'
              }`}
              value={form.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
            />
            {errors.confirmPassword ? (
              <p className="mt-1 text-sm text-red-500">{errors.confirmPassword}</p>
            ) : null}
          </div>

          {serverError ? (
            <div className="md:col-span-2">
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
                {serverError}
              </div>
            </div>
          ) : null}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-500/30 transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? 'Creating workspace...' : 'Create account'}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already onboard?{' '}
          <Link className="font-semibold text-primary-600 hover:text-primary-700" to="/login">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  )
}

export default RegisterPage

