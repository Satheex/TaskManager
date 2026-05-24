const formatZodErrors = (issues) => {
  return issues.reduce((acc, issue) => {
    const key = issue.path.join('.') || 'general'
    if (!acc[key]) {
      acc[key] = []
    }
    acc[key].push(issue.message)
    return acc
  }, {})
}

const validateRequest = (schema, property = 'body') => (req, res, next) => {
  const data = req[property]
  const result = schema.safeParse(data)
  if (!result.success) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: formatZodErrors(result.error.issues),
    })
  }
  req[property] = result.data
  return next()
}

module.exports = validateRequest

