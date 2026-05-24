const { z } = require('zod')

const statusEnum = z.enum(['todo', 'in_progress', 'done'])

const taskPayloadSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title is too long')
    .transform((value) => value.trim()),
  description: z
    .string()
    .max(500, 'Description is too long')
    .optional()
    .transform((value) => (value ? value.trim() : value)),
  status: statusEnum.default('todo'),
})

const taskQuerySchema = z.object({
  search: z
    .string()
    .max(120)
    .transform((value) => value.trim())
    .optional(),
  status: statusEnum.optional(),
})

module.exports = {
  taskPayloadSchema,
  taskQuerySchema,
}

