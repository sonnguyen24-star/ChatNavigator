import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { User, UserSummary, LoginRequest, RegisterRequest, AuthResponse } from '../types'

export interface AuthUser {
  id: string
  email: string
  username: string
}

export class AuthService {
  private prisma: PrismaClient
  private jwtSecret: string

  constructor(prisma: PrismaClient, jwtSecret: string) {
    this.prisma = prisma
    this.jwtSecret = jwtSecret
  }

  async register(data: RegisterRequest): Promise<{ token: string; user: User }> {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { username: data.username }],
      },
    })

    if (existingUser) {
      throw new Error('User with this email or username already exists')
    }

    const hashedPassword = await bcrypt.hash(data.password, 12)

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    const token = this.generateToken(user.id)

    return {
      token,
      user: {
        ...user,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
    }
  }

  async login(data: LoginRequest): Promise<{ token: string; user: User }> {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email },
    })
    if (!user) {
      throw new Error('Invalid credentials')
    }
    const isValidPassword = await bcrypt.compare(data.password, user.password)
    if (!isValidPassword) {
      throw new Error('Invalid credentials')
    }
    const token = this.generateToken(user.id)
    const { password: _, ...userWithoutPassword } = user
    return {
      token,
      user: {
        ...userWithoutPassword,
        createdAt: userWithoutPassword.createdAt.toISOString(),
        updatedAt: userWithoutPassword.updatedAt.toISOString(),
      },
    }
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

  async getUserByToken(token: string): Promise<AuthUser | null> {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as { userId: string }
      const user = await this.prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, username: true },
      })
      return user
    } catch (error) {
      return null
    }
  }

  async getAllUsers(excludeUserId: string): Promise<UserSummary[]> {
    const users = await this.prisma.user.findMany({
      where: {
        id: {
          not: excludeUserId,
        },
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
    return users.map((user) => ({
      ...user,
      createdAt: user.createdAt.toISOString(),
    }))
  }

  async updateUsername(userId: string, newUsername: string): Promise<User> {
    // Check if username is already taken
    const existingUser = await this.prisma.user.findUnique({
      where: { username: newUsername },
    })

    if (existingUser && existingUser.id !== userId) {
      throw new Error('Username already taken')
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { username: newUsername },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return {
      ...user,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    }
  }

  async updatePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new Error('User not found')
    }

    // Verify old password
    const isValidPassword = await bcrypt.compare(oldPassword, user.password)
    if (!isValidPassword) {
      throw new Error('Current password is incorrect')
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12)

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    })
  }

  async updateAvatar(userId: string, avatarUrl: string): Promise<User> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return {
      ...user,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    }
  }

  private generateToken(userId: string): string {
    return jwt.sign({ userId }, this.jwtSecret, { expiresIn: '7d' })
  }
}
