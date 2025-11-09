// Shared types between frontend and backend
export interface User {
  id: string
  email: string
  username: string
  avatar?: string | null
  createdAt: string // ISO string for consistency
  updatedAt: string // ISO string for consistency
}

export interface UserSummary {
  id: string
  username: string
  avatar?: string | null
  createdAt: string
}

export interface Message {
  id: string
  content: string
  senderId: string
  receiverId: string
  createdAt: string // ISO string for consistency
  updatedAt: string // ISO string for consistency
  sender?: UserSummary
  receiver?: UserSummary
}

export interface MessageWithUsers {
  id: string
  content: string
  senderId: string
  receiverId: string
  createdAt: string
  updatedAt: string
  sender: UserSummary
  receiver: UserSummary
}

export interface AuthResponse {
  success: boolean
  data: {
    token: string
    user: User
  }
  message?: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
}

export interface Conversation {
  partner: UserSummary
  lastMessage: MessageWithUsers
  unreadCount: number
}

export interface SocketMessage {
  id: string
  content: string
  senderId: string
  receiverId: string
  createdAt: string
  sender?: UserSummary
  receiver?: UserSummary
}

export interface SocketEvents {
  'message:send': SocketMessage
  'message:receive': SocketMessage
  'user:online': string
  'user:offline': string
  'typing:start': { userId: string; receiverId: string }
  'typing:stop': { userId: string; receiverId: string }
}

export interface TypingUser {
  userId: string
  username: string
}

export interface SearchResult {
  messageId: string
  content: string
  senderId: string
  receiverId: string
  createdAt: string
  score: number
}

export interface AISearchRequest {
  query: string
  limit?: number
  conversationId?: string
}

export interface AISearchResponse {
  results: SearchResult[]
}

export interface AISummaryResponse {
  summary: string
  keyTopics: string[]
  sentiment: string
}

export interface AISuggestionsRequest {
  conversationContext: {
    recentMessages: Array<{
      content: string
      senderId: string
      createdAt: string
    }>
  }
  lastMessage: string
}

export interface AISuggestionsResponse {
  suggestions: string[]
}

// API Response wrapper
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  errors?: any[]
  message?: string
  meta?: {
    page?: number
    limit?: number
    total?: number
  }
}

// Service interfaces
export interface MessageFilters {
  senderId?: string
  receiverId?: string
  page?: number
  limit?: number
}

export interface CreateMessageData {
  content: string
  senderId: string
  receiverId: string
}

export interface ConversationPartner {
  partner: UserSummary
  lastMessage: MessageWithUsers
  unreadCount: number
}
