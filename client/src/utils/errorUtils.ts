// Error handling utilities for client

export interface ApiError {
  message: string
  status?: number
  code?: string
  details?: any
}

export class AppError extends Error {
  public status: number
  public code: string
  public details?: any

  constructor(
    message: string,
    status: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: any
  ) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const handleApiError = (error: any): ApiError => {
  if (error.response) {
    // Server responded with error status
    return {
      message: error.response.data?.error || error.response.data?.message || 'Server error',
      status: error.response.status,
      code: error.response.data?.code || 'SERVER_ERROR',
      details: error.response.data?.details,
    }
  } else if (error.request) {
    // Request was made but no response received
    return {
      message: 'Network error - no response from server',
      status: 0,
      code: 'NETWORK_ERROR',
    }
  } else {
    // Something else happened
    return {
      message: error.message || 'Unknown error occurred',
      status: 500,
      code: 'UNKNOWN_ERROR',
    }
  }
}

export const isNetworkError = (error: ApiError): boolean => {
  return error.code === 'NETWORK_ERROR' || error.status === 0
}

export const isAuthError = (error: ApiError): boolean => {
  return error.status === 401 || error.status === 403
}

export const isValidationError = (error: ApiError): boolean => {
  return error.status === 400
}
