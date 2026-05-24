const { z } = require('zod')

const emailSchema = z
  .string({ required_error: 'Email is required' })
  .email('Please provide a valid email')
  .transform((value) => value.toLowerCase())

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password must include letters')
  .regex(/\d/, 'Password must include numbers')

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name is too long')
    .transform((value) => value.trim()),
  email: emailSchema,
  password: passwordSchema,
})

const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ required_error: 'Password is required' }),
})

module.exports = {
  registerSchema,
  loginSchema,
}

