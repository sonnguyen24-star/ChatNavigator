import { Server as SocketIOServer, Socket } from 'socket.io'
import { Server as HTTPServer } from 'http'
import { ServiceFactory } from './services'
import { ConfigManager } from './config'
import { DatabaseManager } from './config/database'

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string
    email: string
    username: string
  }
}

export const setupSocketIO = (server: HTTPServer) => {
  const config = ConfigManager.getInstance()
  const authService = ServiceFactory.getInstance().getAuthService()

  const io = new SocketIOServer(server, {
    cors: {
      origin: config.get('clientUrl'),
      methods: ['GET', 'POST'],
    },
  })

  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token

      if (!token) {
        return next(new Error('Authentication error'))
      }

      const user = await authService.getUserByToken(token)

      if (!user) {
        return next(new Error('Authentication error'))
      }

      ;(socket as AuthenticatedSocket).user = user
      next()
    } catch (error) {
      next(new Error('Authentication error'))
    }
  })

  io.on('connection', (socket) => {
    const authSocket = socket as AuthenticatedSocket
    const messageService = ServiceFactory.getInstance().getMessageService()

    console.log(`User ${authSocket.user?.username} connected`)

    // Join user to their personal room
    authSocket.join(`user:${authSocket.user!.id}`)

    // Broadcast user online status
    authSocket.broadcast.emit('user:online', authSocket.user!.id)

    // Handle sending messages
    authSocket.on('message:send', async (data: { receiverId: string; content: string }) => {
      try {
        const { receiverId, content } = data

        // Create message using MessageService
        const message = await messageService.createMessage({
          content,
          senderId: authSocket.user!.id,
          receiverId,
        })

        // Send message to both sender and receiver with the same event
        // This ensures consistency and prevents duplicates
        const messageData = {
          ...message,
          sender: {
            ...message.sender,
            createdAt: new Date(message.sender.createdAt).toISOString(),
          },
          receiver: {
            ...message.receiver,
            createdAt: new Date(message.receiver.createdAt).toISOString(),
          },
        }

        // Send to receiver
        authSocket.to(`user:${receiverId}`).emit('message:receive', messageData)

        // Send to sender (same event to maintain consistency)
        authSocket.emit('message:receive', messageData)
      } catch (error) {
        console.error('Socket message error:', error)
        authSocket.emit('error', { message: 'Failed to send message' })
      }
    })

    // Handle typing indicators
    authSocket.on('typing:start', (data: { receiverId: string }) => {
      const { receiverId } = data
      authSocket.to(`user:${receiverId}`).emit('typing:start', {
        userId: authSocket.user!.id,
        username: authSocket.user!.username,
      })
    })

    authSocket.on('typing:stop', (data: { receiverId: string }) => {
      const { receiverId } = data
      authSocket.to(`user:${receiverId}`).emit('typing:stop', {
        userId: authSocket.user!.id,
        username: authSocket.user!.username,
      })
    })

    // Handle disconnect
    authSocket.on('disconnect', () => {
      console.log(`User ${authSocket.user?.username} disconnected`)
      authSocket.broadcast.emit('user:offline', authSocket.user!.id)
    })
  })

  return io
}
