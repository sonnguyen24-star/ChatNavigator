import { body, ValidationChain } from 'express-validator'

export const registerValidation: ValidationChain[] = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('username')
    .isLength({ min: 3 })
    .trim()
    .escape()
    .withMessage('Username must be at least 3 characters long'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
]

export const loginValidation: ValidationChain[] = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').exists().withMessage('Password is required'),
]

export const sendMessageValidation: ValidationChain[] = [
  body('receiverId').notEmpty().withMessage('Receiver ID is required'),
  body('content')
    .isLength({ min: 1, max: 1000 })
    .trim()
    .withMessage('Message content must be between 1 and 1000 characters'),
]

export const searchValidation: ValidationChain[] = [
  body('query')
    .isLength({ min: 1, max: 500 })
    .trim()
    .withMessage('Search query must be between 1 and 500 characters'),
  body('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
]

export const replySuggestionsValidation: ValidationChain[] = [
  body('conversationContext').isObject().withMessage('Conversation context must be an object'),
  body('conversationContext.recentMessages')
    .isArray({ min: 1 })
    .withMessage('Recent messages must be a non-empty array'),
  body('conversationContext.recentMessages.*.content')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message content must be between 1 and 1000 characters'),
  body('conversationContext.recentMessages.*.senderId')
    .notEmpty()
    .withMessage('Sender ID is required'),
  body('conversationContext.recentMessages.*.createdAt')
    .isISO8601()
    .withMessage('Created at must be a valid ISO date'),
  body('lastMessage')
    .isLength({ min: 1, max: 1000 })
    .trim()
    .withMessage('Last message must be between 1 and 1000 characters'),
]

export const updateUsernameValidation: ValidationChain[] = [
  body('username')
    .isLength({ min: 3, max: 30 })
    .trim()
    .escape()
    .withMessage('Username must be between 3 and 30 characters long'),
]

export const updatePasswordValidation: ValidationChain[] = [
  body('oldPassword').exists().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),
]
