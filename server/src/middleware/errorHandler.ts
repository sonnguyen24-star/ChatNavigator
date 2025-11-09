import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/errors'
import { ResponseHelper } from '../utils/response'

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  })

  if (err instanceof AppError) {
    return ResponseHelper.error(res, err.message, err.statusCode)
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return ResponseHelper.validationError(res, [{ msg: err.message }])
  }

  // Handle Prisma errors
  if (err.name === 'PrismaClientKnownRequestError') {
    return ResponseHelper.error(res, 'Database operation failed', 400)
  }

  // Default error
  return ResponseHelper.error(res, 'Internal server error', 500)
}

export const notFoundHandler = (req: Request, res: Response) => {
  ResponseHelper.notFound(res, `Route ${req.originalUrl} not found`)
}

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now()
  
  res.on('finish', () => {
    const duration = Date.now() - start
    console.log(`${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`)
  })
  
  next()
}
