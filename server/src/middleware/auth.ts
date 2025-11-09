import { Request, Response, NextFunction } from 'express'
import { ServiceFactory } from '../services'
import { ResponseHelper } from '../utils/response'
import { AuthenticationError } from '../utils/errors'

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
    username: string
  }
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
      throw new AuthenticationError('Access token required')
    }

    const authService = ServiceFactory.getInstance().getAuthService()
    const user = await authService.getUserByToken(token)

    if (!user) {
      throw new AuthenticationError('Invalid or expired token')
    }

    req.user = user
    next()
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return ResponseHelper.unauthorized(res, error.message)
    }
    return ResponseHelper.error(res, 'Authentication failed', 500)
  }
}
