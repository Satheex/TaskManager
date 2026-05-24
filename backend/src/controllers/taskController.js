const asyncHandler = require('express-async-handler')
const Task = require('../models/Task')

const listTasks = asyncHandler(async (req, res) => {
  const { search, status } = req.query
  const filters = { user: req.user._id }
  if (search) {
    filters.title = { $regex: search, $options: 'i' }
  }
  if (status) {
    filters.status = status
  }
  const tasks = await Task.find(filters).sort({ updatedAt: -1 })
  return res.json({ tasks })
})

const createTask = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    user: req.user._id,
  }
  const task = await Task.create(payload)
  return res.status(201).json({ task })
})

const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params
  const task = await Task.findOne({ _id: id, user: req.user._id })
  if (!task) {
    return res.status(404).json({ message: 'Task not found' })
  }
  task.title = req.body.title
  task.description = req.body.description
  task.status = req.body.status
  await task.save()
  return res.json({ task })
})

const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params
  const task = await Task.findOneAndDelete({ _id: id, user: req.user._id })
  if (!task) {
    return res.status(404).json({ message: 'Task not found' })
  }
  return res.json({ success: true })
})

module.exports = {
  listTasks,
  createTask,
  updateTask,
  deleteTask,
}

