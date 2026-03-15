require('dotenv').config()
const app          = require('./src/app')
const { connectDB }    = require('./src/config/database')
const { connectRedis } = require('./src/config/redis')

const PORT = process.env.PORT || 5000

const start = async () => {
  try {
    await connectDB()
    await connectRedis()

    app.listen(PORT, () => {
      console.log(`🚀 Server running → http://localhost:${PORT}`)
      console.log(`📋 Health check  → http://localhost:${PORT}/health`)
    })
  } catch (err) {
    console.error('❌ Failed to start server:', err)
    process.exit(1)
  }
}

start()