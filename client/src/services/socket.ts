import { io, Socket } from 'socket.io-client'
import { SocketMessage, TypingUser } from '../types'
import { SOCKET_EVENTS } from '../utils/constants'

class SocketService {
  private socket: Socket | null = null
  private token: string | null = null

  connect(token: string) {
    this.token = token
    this.socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: {
        token: token,
      },
    })

    this.socket.on('connect', () => {
      console.log('Connected to server')
    })

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server')
    })

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error)
    })

    return this.socket
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  // Message events
  onMessageReceive(callback: (message: SocketMessage) => void) {
    if (this.socket) {
      this.socket.on(SOCKET_EVENTS.MESSAGE_RECEIVE, callback)
    }
  }

  onMessageSent(callback: (message: SocketMessage) => void) {
    if (this.socket) {
      this.socket.on('message:sent', callback)
    }
  }

  sendMessage(receiverId: string, content: string) {
    if (this.socket) {
      this.socket.emit(SOCKET_EVENTS.MESSAGE_SEND, { receiverId, content })
    }
  }

  // Typing events
  onTypingStart(callback: (data: TypingUser) => void) {
    if (this.socket) {
      this.socket.on(SOCKET_EVENTS.TYPING_START, callback)
    }
  }

  onTypingStop(callback: (data: TypingUser) => void) {
    if (this.socket) {
      this.socket.on(SOCKET_EVENTS.TYPING_STOP, callback)
    }
  }

  startTyping(receiverId: string) {
    if (this.socket) {
      this.socket.emit(SOCKET_EVENTS.TYPING_START, { receiverId })
    }
  }

  stopTyping(receiverId: string) {
    if (this.socket) {
      this.socket.emit(SOCKET_EVENTS.TYPING_STOP, { receiverId })
    }
  }

  // User status events
  onUserOnline(callback: (userId: string) => void) {
    if (this.socket) {
      this.socket.on(SOCKET_EVENTS.USER_ONLINE, callback)
    }
  }

  onUserOffline(callback: (userId: string) => void) {
    if (this.socket) {
      this.socket.on(SOCKET_EVENTS.USER_OFFLINE, callback)
    }
  }

  // Error handling
  onError(callback: (error: { message: string }) => void) {
    if (this.socket) {
      this.socket.on(SOCKET_EVENTS.ERROR, callback)
    }
  }

  // Remove listeners
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners()
    }
  }
}

export const socketService = new SocketService()
