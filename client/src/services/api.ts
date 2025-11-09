import axios from 'axios'
import {
  LoginRequest,
  RegisterRequest,
  User,
  Message,
  Conversation,
  AISearchRequest,
  AISearchResponse,
  AISummaryResponse,
  AISuggestionsRequest,
  AISuggestionsResponse,
  SearchResult,
} from '../types'
import { handleApiError } from '../utils/errorUtils'
import { API_ENDPOINTS, PAGINATION } from '../utils/constants'

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors and format errors consistently
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = handleApiError(error)

    if (apiError.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }

    return Promise.reject(apiError)
  }
)

export const authAPI = {
  register: async (data: RegisterRequest): Promise<{ token: string; user: User }> => {
    const response = await api.post(API_ENDPOINTS.AUTH.REGISTER, data)
    return response.data.data
  },

  login: async (data: LoginRequest): Promise<{ token: string; user: User }> => {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, data)
    return response.data.data
  },

  getCurrentUser: async (): Promise<{ user: User }> => {
    const response = await api.get(API_ENDPOINTS.AUTH.ME)
    return response.data.data
  },

  getAllUsers: async (): Promise<{ users: User[] }> => {
    const response = await api.get(API_ENDPOINTS.AUTH.USERS)
    return response.data.data
  },

  uploadAvatar: async (file: File): Promise<{ user: User }> => {
    const formData = new FormData()
    formData.append('avatar', file)
    const response = await api.post(API_ENDPOINTS.AUTH.AVATAR, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data.data
  },

  updateUsername: async (username: string): Promise<{ user: User }> => {
    const response = await api.put(API_ENDPOINTS.AUTH.UPDATE_USERNAME, { username })
    return response.data.data
  },

  updatePassword: async (oldPassword: string, newPassword: string): Promise<void> => {
    await api.put(API_ENDPOINTS.AUTH.UPDATE_PASSWORD, { oldPassword, newPassword })
  },
}

export const messageAPI = {
  getMessages: async (
    receiverId: string,
    page = PAGINATION.DEFAULT_PAGE,
    limit = PAGINATION.DEFAULT_LIMIT
  ): Promise<{ messages: Message[] }> => {
    const response = await api.get(
      `${API_ENDPOINTS.MESSAGES.GET(receiverId)}?page=${page}&limit=${limit}`
    )
    return response.data.data
  },

  sendMessage: async (receiverId: string, content: string): Promise<{ message: Message }> => {
    const response = await api.post(API_ENDPOINTS.MESSAGES.SEND, { receiverId, content })
    return response.data.data
  },

  getRecentConversations: async (): Promise<{ conversations: Conversation[] }> => {
    const response = await api.get(API_ENDPOINTS.MESSAGES.CONVERSATIONS)
    return response.data.data
  },
}

export const aiAPI = {
  searchMessages: async (data: AISearchRequest): Promise<AISearchResponse> => {
    const response = await api.post(API_ENDPOINTS.AI.SEARCH, data)
    return response.data.data
  },

  generateSummary: async (
    conversationId: string,
    limit = PAGINATION.DEFAULT_LIMIT
  ): Promise<AISummaryResponse> => {
    const response = await api.post(`${API_ENDPOINTS.AI.SUMMARY(conversationId)}?limit=${limit}`)
    return response.data.data
  },

  generateSuggestions: async (data: AISuggestionsRequest): Promise<AISuggestionsResponse> => {
    const response = await api.post(API_ENDPOINTS.AI.SUGGESTIONS, data)
    return response.data.data
  },

  getConversationEmbeddings: async (
    conversationId: string,
    limit = PAGINATION.DEFAULT_LIMIT
  ): Promise<{ embeddings: SearchResult[] }> => {
    const response = await api.get(`${API_ENDPOINTS.AI.EMBEDDINGS(conversationId)}?limit=${limit}`)
    return response.data.data
  },

  deleteMessageEmbedding: async (messageId: string): Promise<void> => {
    await api.delete(API_ENDPOINTS.AI.DELETE_EMBEDDING(messageId))
  },
}

export default api
