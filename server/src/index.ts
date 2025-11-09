import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import authRoutes from './routes/auth'
import messageRoutes from './routes/messages'
import aiRoutes from './routes/ai'
import { setupSocketIO } from './socket'
import { ConfigManager } from './config'
import { DatabaseManager } from './config/database'
import { ResponseHelper } from './utils/response'
import { errorHandler, notFoundHandler, requestLogger } from './middleware/errorHandler'

// Initialize configuration
const config = ConfigManager.getInstance()
const dbManager = DatabaseManager.getInstance()

const app = express()
const server = createServer(app)

// Middleware
app.use(requestLogger)
app.use(
  cors({
    origin: config.get('clientUrl'),
    credentials: true,
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/ai', aiRoutes)

// Health check
app.get('/api/health', async (req, res) => {
  try {
    const isDbHealthy = await dbManager.healthCheck()
    const response = {
      status: isDbHealthy ? 'OK' : 'DEGRADED',
      timestamp: new Date().toISOString(),
      database: isDbHealthy ? 'connected' : 'disconnected',
    }

    ResponseHelper.success(res, response, 'Health check completed')
  } catch (error) {
    ResponseHelper.error(res, 'Health check failed', 500)
  }
})

// Setup Socket.IO
const io = setupSocketIO(server)

// Error handling middleware
app.use(errorHandler)

// 404 handler
app.use(notFoundHandler)

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully')
  await dbManager.disconnect()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully')
  await dbManager.disconnect()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

// Start server
const startServer = async () => {
  try {
    await dbManager.connect()

    server.listen(config.get('port'), () => {
      console.log(`🚀 Server running on port ${config.get('port')}`)
      console.log(`📡 Socket.IO server ready`)
      console.log(`🌍 Environment: ${config.get('nodeEnv')}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()

export { io }
