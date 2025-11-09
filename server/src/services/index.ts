import { PrismaClient } from '@prisma/client'
import { AuthService } from './authService'
import { MessageService } from './messageService'
import { AIService } from './aiService'
import { DatabaseManager } from '../config/database'
import { ConfigManager } from '../config'

export class ServiceFactory {
  private static instance: ServiceFactory
  private authService: AuthService
  private messageService: MessageService
  private aiService: AIService

  private constructor() {
    const prisma = DatabaseManager.getInstance().getPrismaClient()
    const jwtSecret = ConfigManager.getInstance().get('jwtSecret')

    this.authService = new AuthService(prisma, jwtSecret)
    this.messageService = new MessageService(prisma)
    this.aiService = new AIService()
  }

  public static getInstance(): ServiceFactory {
    if (!ServiceFactory.instance) {
      ServiceFactory.instance = new ServiceFactory()
    }
    return ServiceFactory.instance
  }

  public getAuthService(): AuthService {
    return this.authService
  }

  public getMessageService(): MessageService {
    return this.messageService
  }

  public getAIService(): AIService {
    return this.aiService
  }
}
