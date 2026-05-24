const asyncHandler = require('express-async-handler')

const getProfile = asyncHandler(async (req, res) => {
  return res.json({ user: req.user.toSafeObject() })
})

const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio } = req.body
  if (name !== undefined) {
    req.user.name = name.trim()
  }
  if (bio !== undefined) {
    req.user.bio = bio?.trim()
  }
  await req.user.save()
  return res.json({ user: req.user.toSafeObject() })
})

module.exports = {
  getProfile,
  updateProfile,
}

