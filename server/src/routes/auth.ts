import { Router, Response } from 'express'
import { validationResult } from 'express-validator'
import { ServiceFactory } from '../services'
import { AuthRequest, authenticateToken } from '../middleware/auth'
import { ResponseHelper } from '../utils/response'
import {
  registerValidation,
  loginValidation,
  updateUsernameValidation,
  updatePasswordValidation,
} from '../utils/validation'
import { ConflictError, AuthenticationError, NotFoundError } from '../utils/errors'
import { upload } from '../middleware/upload'
import { cloudinary } from '../config/cloudinary'
import { Readable } from 'stream'

const router = Router()
const serviceFactory = ServiceFactory.getInstance()

// Register
router.post('/register', registerValidation, async (req: any, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return ResponseHelper.validationError(res, errors.array())
    }

    const { email, username, password } = req.body

    const result = await serviceFactory.getAuthService().register({ email, username, password })

    ResponseHelper.created(res, result, 'User registered successfully')
  } catch (error) {
    console.error('Registration error:', error)

    if (error instanceof ConflictError) {
      return ResponseHelper.conflict(res, error.message)
    }

    ResponseHelper.error(res, 'Registration failed', 500)
  }
})

// Login
router.post('/login', loginValidation, async (req: any, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return ResponseHelper.validationError(res, errors.array())
    }

    const { email, password } = req.body

    const result = await serviceFactory.getAuthService().login({ email, password })

    ResponseHelper.success(res, result, 'Login successful')
  } catch (error) {
    console.error('Login error:', error)

    if (error instanceof AuthenticationError) {
      return ResponseHelper.unauthorized(res, error.message)
    }

    ResponseHelper.error(res, 'Login failed', 500)
  }
})

// Get current user
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await serviceFactory.getAuthService().getUserById(req.user!.id)

    if (!user) {
      throw new NotFoundError('User not found')
    }

    ResponseHelper.success(res, { user }, 'User profile retrieved successfully')
  } catch (error) {
    console.error('Get user error:', error)

    if (error instanceof NotFoundError) {
      return ResponseHelper.notFound(res, error.message)
    }

    ResponseHelper.error(res, 'Failed to retrieve user profile', 500)
  }
})

// Get all users (for chat list)
router.get('/users', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const users = await serviceFactory.getAuthService().getAllUsers(req.user!.id)

    ResponseHelper.success(res, { users }, 'Users retrieved successfully')
  } catch (error) {
    console.error('Get users error:', error)
    ResponseHelper.error(res, 'Failed to retrieve users', 500)
  }
})

// Upload avatar
router.post(
  '/avatar',
  authenticateToken,
  upload.single('avatar'),
  async (req: AuthRequest, res: Response) => {
    try {
      if (!req.file) {
        return ResponseHelper.error(res, 'No file uploaded', 400)
      }

      // Convert buffer to stream for Cloudinary
      const stream = Readable.from(req.file.buffer)
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'chatnavigator/avatars',
          transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
        },
        async (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error)
            return ResponseHelper.error(res, 'Failed to upload avatar', 500)
          }

          if (!result) {
            return ResponseHelper.error(res, 'Failed to upload avatar', 500)
          }

          try {
            // Update user avatar in database
            const user = await serviceFactory
              .getAuthService()
              .updateAvatar(req.user!.id, result.secure_url)

            ResponseHelper.success(res, { user }, 'Avatar uploaded successfully')
          } catch (error) {
            console.error('Update avatar error:', error)
            ResponseHelper.error(res, 'Failed to update avatar', 500)
          }
        }
      )

      stream.pipe(uploadStream)
    } catch (error) {
      console.error('Upload avatar error:', error)
      ResponseHelper.error(res, 'Failed to upload avatar', 500)
    }
  }
)

// Update username
router.put(
  '/username',
  authenticateToken,
  updateUsernameValidation,
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return ResponseHelper.validationError(res, errors.array())
      }

      const { username } = req.body

      const user = await serviceFactory.getAuthService().updateUsername(req.user!.id, username)

      ResponseHelper.success(res, { user }, 'Username updated successfully')
    } catch (error) {
      console.error('Update username error:', error)

      if (error instanceof Error && error.message === 'Username already taken') {
        return ResponseHelper.conflict(res, error.message)
      }

      ResponseHelper.error(res, 'Failed to update username', 500)
    }
  }
)

// Update password
router.put(
  '/password',
  authenticateToken,
  updatePasswordValidation,
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return ResponseHelper.validationError(res, errors.array())
      }

      const { oldPassword, newPassword } = req.body

      await serviceFactory.getAuthService().updatePassword(req.user!.id, oldPassword, newPassword)

      ResponseHelper.success(res, null, 'Password updated successfully')
    } catch (error) {
      console.error('Update password error:', error)

      if (error instanceof Error && error.message === 'Current password is incorrect') {
        return ResponseHelper.unauthorized(res, error.message)
      }

      ResponseHelper.error(res, 'Failed to update password', 500)
    }
  }
)

export default router
