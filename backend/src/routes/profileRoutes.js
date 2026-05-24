const express = require('express')
const { getProfile, updateProfile } = require('../controllers/profileController')
const validateRequest = require('../middleware/validateRequest')
const { profileUpdateSchema } = require('../validators/profileValidators')

const router = express.Router()

router.get('/', getProfile)
router.patch('/', validateRequest(profileUpdateSchema), updateProfile)

module.exports = router

