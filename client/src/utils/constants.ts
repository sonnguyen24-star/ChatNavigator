// Constants for client

export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    ME: '/auth/me',
    USERS: '/auth/users',
    AVATAR: '/auth/avatar',
    UPDATE_USERNAME: '/auth/username',
    UPDATE_PASSWORD: '/auth/password',
  },
  MESSAGES: {
    GET: (receiverId: string) => `/messages/${receiverId}`,
    SEND: '/messages/send',
    CONVERSATIONS: '/messages/conversations/recent',
  },
  AI: {
    SEARCH: '/ai/search',
    SUMMARY: (conversationId: string) => `/ai/conversations/${conversationId}/summary`,
    SUGGESTIONS: '/ai/suggestions',
    EMBEDDINGS: (conversationId: string) => `/ai/conversations/${conversationId}/embeddings`,
    DELETE_EMBEDDING: (messageId: string) => `/ai/embeddings/${messageId}`,
  },
} as const

export const SOCKET_EVENTS = {
  MESSAGE_SEND: 'message:send',
  MESSAGE_RECEIVE: 'message:receive',
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  ERROR: 'error',
} as const

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
}

export const VALIDATION = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  USERNAME_REGEX: /^[a-zA-Z0-9_]+$/,
  PASSWORD_MIN_LENGTH: 6,
  PASSWORD_MAX_LENGTH: 100,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 30,
  MESSAGE_MAX_LENGTH: 1000,
} as const

export const UI = {
  TYPING_TIMEOUT: 1000,
  SCROLL_THRESHOLD: 100,
  DEBOUNCE_DELAY: 300,
} as const

export const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
  THEME: 'theme',
} as const

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const
