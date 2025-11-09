import { Router, Response } from 'express'
import { validationResult } from 'express-validator'
import { ServiceFactory } from '../services'
import { AuthRequest, authenticateToken } from '../middleware/auth'
import { ResponseHelper } from '../utils/response'
import { sendMessageValidation } from '../utils/validation'
import { NotFoundError, ValidationError } from '../utils/errors'

const router = Router()
const serviceFactory = ServiceFactory.getInstance()

// Get messages between two users
router.get('/:receiverId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { receiverId } = req.params
    const { page = 1, limit = 50 } = req.query

    const messages = await serviceFactory.getMessageService().getMessages({
      senderId: req.user!.id,
      receiverId,
      page: Number(page),
      limit: Number(limit),
    })

    ResponseHelper.success(res, { messages }, 'Messages retrieved successfully')
  } catch (error) {
    console.error('Get messages error:', error)
    ResponseHelper.error(res, 'Failed to retrieve messages', 500)
  }
})

// Send message
router.post(
  '/send',
  sendMessageValidation,
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return ResponseHelper.validationError(res, errors.array())
      }

      const { receiverId, content } = req.body

      const message = await serviceFactory.getMessageService().createMessage({
        content,
        senderId: req.user!.id,
        receiverId,
      })

      ResponseHelper.created(res, { message }, 'Message sent successfully')
    } catch (error) {
      console.error('Send message error:', error)

      if (error instanceof NotFoundError) {
        return ResponseHelper.notFound(res, error.message)
      }

      ResponseHelper.error(res, 'Failed to send message', 500)
    }
  }
)

// Get recent conversations
router.get('/conversations/recent', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await serviceFactory
      .getMessageService()
      .getRecentConversations(req.user!.id)

    ResponseHelper.success(res, { conversations }, 'Recent conversations retrieved successfully')
  } catch (error) {
    console.error('Get conversations error:', error)
    ResponseHelper.error(res, 'Failed to retrieve conversations', 500)
  }
})

export default router
