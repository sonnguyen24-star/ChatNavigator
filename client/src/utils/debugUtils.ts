// Debug utilities for development

export const logResponse = (label: string, response: any) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[${label}] Response structure:`, {
      data: response.data,
      status: response.status,
      headers: response.headers,
    })
  }
}

export const logApiCall = (method: string, url: string, data?: any) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[API] ${method.toUpperCase()} ${url}`, data ? { data } : '')
  }
}

export const logError = (context: string, error: any) => {
  console.error(`[${context}] Error:`, {
    message: error.message,
    status: error.status,
    code: error.code,
    details: error.details,
  })
}
