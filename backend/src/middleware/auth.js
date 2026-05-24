const asyncHandler = require('express-async-handler')
const User = require('../models/User')
const { verifyToken } = require('../utils/token')

const authMiddleware = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null

  if (!token) {
    return res.status(401).json({ message: 'Authorization token is missing' })
  }

  try {
    const decoded = verifyToken(token)
    const user = await User.findById(decoded.sub)
    if (!user) {
      return res.status(401).json({ message: 'User not found for this token' })
    }
    req.user = user
    req.token = token
    next()
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
})

module.exports = authMiddleware

