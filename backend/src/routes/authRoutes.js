const express = require('express')
const { registerUser, loginUser, logoutUser } = require('../controllers/authController')
const validateRequest = require('../middleware/validateRequest')
const { registerSchema, loginSchema } = require('../validators/authValidators')

const router = express.Router()

router.post('/register', validateRequest(registerSchema), registerUser)
router.post('/login', validateRequest(loginSchema), loginUser)
router.post('/logout', logoutUser)

module.exports = router

