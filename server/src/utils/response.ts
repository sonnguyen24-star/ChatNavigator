import { Response } from 'express'
import { ApiResponse } from '../types'

export class ResponseHelper {
  static success<T>(res: Response, data: T, message?: string, statusCode: number = 200): void {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
    }
    res.status(statusCode).json(response)
  }

  static error(res: Response, error: string, statusCode: number = 500): void {
    const response: ApiResponse = {
      success: false,
      error,
    }
    res.status(statusCode).json(response)
  }

  static validationError(res: Response, errors: any[]): void {
    const response: ApiResponse = {
      success: false,
      errors,
    }
    res.status(400).json(response)
  }

  static created<T>(res: Response, data: T, message?: string): void {
    this.success(res, data, message, 201)
  }

  static notFound(res: Response, message: string = 'Resource not found'): void {
    this.error(res, message, 404)
  }

  static unauthorized(res: Response, message: string = 'Unauthorized'): void {
    this.error(res, message, 401)
  }

  static forbidden(res: Response, message: string = 'Forbidden'): void {
    this.error(res, message, 403)
  }

  static conflict(res: Response, message: string = 'Conflict'): void {
    this.error(res, message, 409)
  }
}
