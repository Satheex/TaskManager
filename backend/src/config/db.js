const mongoose = require('mongoose')

const connectDB = async () => {
  const { MONGO_URI } = process.env
  if (!MONGO_URI) {
    throw new Error('Missing MONGO_URI environment variable')
  }

  try {
    await mongoose.connect(MONGO_URI, {
      autoIndex: true,
    })
    console.log('✅ MongoDB connected')
  } catch (error) {
    console.error('MongoDB connection error', error)
    process.exit(1)
  }
}

module.exports = connectDB

