import { PrismaClient } from '@prisma/client'
import {
  Message,
  User,
  UserSummary,
  MessageWithUsers,
  MessageFilters,
  CreateMessageData,
  ConversationPartner,
} from '../types'
import { ServiceFactory } from './index'

export class MessageService {
  private prisma: PrismaClient

  constructor(prisma: PrismaClient) {
    this.prisma = prisma
  }

  async getMessages(filters: MessageFilters): Promise<MessageWithUsers[]> {
    const { senderId, receiverId, page = 1, limit = 50 } = filters
    const offset = (page - 1) * limit

    const messages = await this.prisma.message.findMany({
      where: {
        OR: [
          {
            senderId: senderId!,
            receiverId: receiverId!,
          },
          {
            senderId: receiverId!,
            receiverId: senderId!,
          },
        ],
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatar: true,
            createdAt: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatar: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
      skip: offset,
    })
    return messages.reverse().map((message) => ({
      ...message,
      createdAt: message.createdAt.toISOString(),
      updatedAt: message.updatedAt.toISOString(),
      sender: {
        ...message.sender,
        createdAt: message.sender.createdAt.toISOString(),
      },
      receiver: {
        ...message.receiver,
        createdAt: message.receiver.createdAt.toISOString(),
      },
    }))
  }

  async createMessage(data: CreateMessageData): Promise<MessageWithUsers> {
    const receiver = await this.prisma.user.findUnique({
      where: { id: data.receiverId },
    })

    if (!receiver) {
      throw new Error('Receiver not found')
    }

    const message = await this.prisma.message.create({
      data: {
        content: data.content,
        senderId: data.senderId,
        receiverId: data.receiverId,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatar: true,
            createdAt: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatar: true,
            createdAt: true,
          },
        },
      },
    })

    this.storeMessageEmbedding({
      ...message,
      createdAt: new Date(message.createdAt).toISOString(),
      updatedAt: new Date(message.updatedAt).toISOString(),
      sender: {
        ...message.sender,
        createdAt: new Date(message.sender.createdAt).toISOString(),
      },
      receiver: {
        ...message.receiver,
        createdAt: new Date(message.receiver.createdAt).toISOString(),
      },
    }).catch((error) => {
      console.error('Failed to store message embedding:', error)
    })
    return {
      ...message,
      createdAt: message.createdAt.toISOString(),
      updatedAt: message.updatedAt.toISOString(),
      sender: {
        ...message.sender,
        createdAt: message.sender.createdAt.toISOString(),
      },
      receiver: {
        ...message.receiver,
        createdAt: message.receiver.createdAt.toISOString(),
      },
    }
  }

  /**
   * Store message embedding in Pinecone
   */
  private async storeMessageEmbedding(message: MessageWithUsers): Promise<void> {
    try {
      const aiService = ServiceFactory.getInstance().getAIService()
      await aiService.storeMessageEmbedding(
        message.id,
        message.content,
        message.senderId,
        message.receiverId,
        new Date(message.createdAt)
      )
    } catch (error) {
      console.error('Error storing message embedding:', error)
    }
  }

  async getRecentConversations(userId: string): Promise<ConversationPartner[]> {
    const messages = await this.prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatar: true,
            createdAt: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatar: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Group by conversation partner and get latest message
    const conversationMap = new Map<string, ConversationPartner>()

    messages.forEach((message) => {
      const partnerId = message.senderId === userId ? message.receiverId : message.senderId

      if (!conversationMap.has(partnerId)) {
        const partner = message.senderId === userId ? message.receiver : message.sender
        conversationMap.set(partnerId, {
          partner: {
            id: partner.id,
            username: partner.username,
            avatar: partner.avatar,
            createdAt: partner.createdAt.toISOString(),
          },
          lastMessage: {
            id: message.id,
            content: message.content,
            senderId: message.senderId,
            receiverId: message.receiverId,
            createdAt: message.createdAt.toISOString(),
            updatedAt: message.updatedAt.toISOString(),
            sender: {
              ...message.sender,
              createdAt: message.sender.createdAt.toISOString(),
            },
            receiver: {
              ...message.receiver,
              createdAt: message.receiver.createdAt.toISOString(),
            },
          },
          unreadCount: 0, // TODO: Implement unread count logic
        })
      }
    })

    return Array.from(conversationMap.values())
  }

  async getUserById(userId: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!user) return null

    return {
      ...user,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    }
  }
}
