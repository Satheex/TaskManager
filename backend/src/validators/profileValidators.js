const { z } = require('zod')

const profileUpdateSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name is too long')
      .optional(),
    bio: z.string().max(240, 'Bio must be under 240 characters').optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Provide at least one field to update',
  })

module.exports = { profileUpdateSchema }

