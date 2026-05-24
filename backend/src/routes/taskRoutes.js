const express = require('express')
const { listTasks, createTask, updateTask, deleteTask } = require('../controllers/taskController')
const validateRequest = require('../middleware/validateRequest')
const { taskPayloadSchema, taskQuerySchema } = require('../validators/taskValidators')

const router = express.Router()

router.get('/', validateRequest(taskQuerySchema, 'query'), listTasks)
router.post('/', validateRequest(taskPayloadSchema), createTask)
router.put('/:id', validateRequest(taskPayloadSchema), updateTask)
router.delete('/:id', deleteTask)

module.exports = router

