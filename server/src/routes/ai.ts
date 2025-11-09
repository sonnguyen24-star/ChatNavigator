import { Router, Response } from 'express'
import { ServiceFactory } from '../services'
import { AuthRequest, authenticateToken } from '../middleware/auth'
import { ResponseHelper } from '../utils/response'
import { validationResult } from 'express-validator'
import { searchValidation, replySuggestionsValidation } from '../utils/validation'

const router = Router()
const serviceFactory = ServiceFactory.getInstance()

// Search messages using AI with intelligent enhancement
router.post(
  '/search',
  searchValidation,
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return ResponseHelper.validationError(res, errors.array())
      }

      const { query, limit = 10, conversationId } = req.body

      const aiService = serviceFactory.getAIService()

      // Use intelligent search for better results
      const results = await aiService.intelligentSearch(query, req.user!.id, limit)

      ResponseHelper.success(res, { results }, 'Search completed successfully')
    } catch (error) {
      console.error('Search error:', error)
      ResponseHelper.error(res, 'Search failed', 500)
    }
  }
)

// Generate conversation summary with auto language detection
router.post(
  '/conversations/:conversationId/summary',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { conversationId } = req.params
      const { limit = 50 } = req.query

      // Get recent messages for the conversation
      const messageService = serviceFactory.getMessageService()
      const messages = await messageService.getMessages({
        senderId: req.user!.id,
        receiverId: conversationId,
        limit: Number(limit),
      })

      if (messages.length === 0) {
        return ResponseHelper.notFound(res, 'No messages found for this conversation')
      }

      const aiService = serviceFactory.getAIService()

      // Generate summary with automatic language detection
      const summary = await aiService.generateConversationSummary(
        messages.map((msg) => ({
          content: msg.content,
          senderId: msg.senderId,
          createdAt: new Date(msg.createdAt).toISOString(),
        }))
      )

      ResponseHelper.success(res, summary, 'Summary generated successfully')
    } catch (error) {
      console.error('Summary generation error:', error)
      ResponseHelper.error(res, 'Failed to generate summary', 500)
    }
  }
)

// Generate smart reply suggestions with context awareness
router.post(
  '/suggestions',
  replySuggestionsValidation,
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return ResponseHelper.validationError(res, errors.array())
      }

      const { conversationContext, lastMessage } = req.body

      // Validate context structure
      if (
        !conversationContext?.recentMessages ||
        !Array.isArray(conversationContext.recentMessages)
      ) {
        return ResponseHelper.error(res, 'Invalid conversation context format', 400)
      }

      if (conversationContext.recentMessages.length === 0) {
        return ResponseHelper.error(res, 'No messages in conversation context', 400)
      }

      const aiService = serviceFactory.getAIService()

      // Generate suggestions with enhanced language awareness
      const suggestions = await aiService.generateReplySuggestions(conversationContext)

      if (suggestions.length === 0) {
        return ResponseHelper.error(res, 'Could not generate suggestions', 500)
      }

      ResponseHelper.success(res, { suggestions }, 'Reply suggestions generated successfully')
    } catch (error) {
      console.error('Reply suggestions error:', error)
      ResponseHelper.error(res, 'Failed to generate reply suggestions', 500)
    }
  }
)

// Get conversation embeddings
router.get(
  '/conversations/:conversationId/embeddings',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { conversationId } = req.params
      const { limit = 50 } = req.query

      const aiService = serviceFactory.getAIService()
      const embeddings = await aiService.getConversationEmbeddings(
        req.user!.id,
        conversationId,
        Number(limit)
      )

      ResponseHelper.success(res, { embeddings }, 'Conversation embeddings retrieved successfully')
    } catch (error) {
      console.error('Get embeddings error:', error)
      ResponseHelper.error(res, 'Failed to retrieve embeddings', 500)
    }
  }
)

// Delete message embedding
router.delete(
  '/embeddings/:messageId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { messageId } = req.params

      const aiService = serviceFactory.getAIService()
      await aiService.deleteMessageEmbedding(messageId)

      ResponseHelper.success(res, null, 'Message embedding deleted successfully')
    } catch (error) {
      console.error('Delete embedding error:', error)
      ResponseHelper.error(res, 'Failed to delete embedding', 500)
    }
  }
)

export default router
