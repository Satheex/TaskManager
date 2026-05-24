const asyncHandler = require('express-async-handler')
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const { signToken } = require('../utils/token')

const buildAuthResponse = (user) => ({
  token: signToken(user._id),
  user: user.toSafeObject(),
})

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body
  const existingUser = await User.findOne({ email })
  if (existingUser) {
    return res.status(409).json({ message: 'Email already registered' })
  }
  const hashedPassword = await bcrypt.hash(password, 10)
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  })
  return res.status(201).json(buildAuthResponse(user))
})

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const user = await User.findOne({ email })
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }
  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }
  return res.json(buildAuthResponse(user))
})

const logoutUser = asyncHandler(async (req, res) => {
  return res.json({ success: true })
})

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
}

