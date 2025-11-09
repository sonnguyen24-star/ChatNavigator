import { PrismaClient } from '@prisma/client'
import { ConfigManager } from '../config'
import * as fs from 'fs'
import * as path from 'path'

export class DatabaseManager {
  private static instance: DatabaseManager
  private prisma: PrismaClient

  private constructor() {
    const config = ConfigManager.getInstance()
    const isDevelopment = config.isDevelopment()

    // Get database URL with SSL configuration
    const databaseUrl = this.getDatabaseUrlWithSSL()

    this.prisma = new PrismaClient({
      log: isDevelopment ? ['query', 'info', 'warn', 'error'] : ['error'],
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
    })
  }

  private getDatabaseUrlWithSSL(): string {
    const baseUrl = ConfigManager.getInstance().get('databaseUrl')
    const useSSL = process.env.DB_SSL === 'true' || process.env.DB_SSL === '1'

    if (!useSSL) {
      return baseUrl
    }

    // Try multiple paths for CA certificate (in order of priority)
    const possiblePaths = [
      process.env.DB_SSL_CA_PATH, // Custom path from env
      '/etc/secrets/ca.pem', // Platform secrets (Render, etc.)
      '/app/ssl/ca.pem', // Docker container path
      path.join(__dirname, '../../ssl/ca.pem'), // Development path
    ].filter(Boolean) as string[]

    let caPemPath: string | null = null

    // Find the first existing certificate file
    for (const possiblePath of possiblePaths) {
      const absolutePath = path.isAbsolute(possiblePath)
        ? possiblePath
        : path.resolve(process.cwd(), possiblePath)

      if (fs.existsSync(absolutePath)) {
        caPemPath = absolutePath
        break
      }
    }

    try {
      if (caPemPath) {
        console.log(`✅ SSL enabled. Using CA certificate: ${caPemPath}`)

        // Parse the connection URL
        const url = new URL(baseUrl)

        // Add SSL parameters to the connection string
        // Prisma uses pg library which supports these SSL parameters
        url.searchParams.set('sslmode', 'verify-full')
        url.searchParams.set('sslrootcert', caPemPath)

        // Optional: if you have client certificate and key
        // url.searchParams.set('sslcert', '/path/to/client-cert.pem')
        // url.searchParams.set('sslkey', '/path/to/client-key.pem')

        return url.toString()
      } else {
        console.warn(
          `⚠️ SSL CA certificate not found in any of these locations: ${possiblePaths.join(
            ', '
          )}. Using SSL without CA verification.`
        )
        // Use SSL without CA verification (less secure)
        const url = new URL(baseUrl)
        url.searchParams.set('sslmode', 'require')
        return url.toString()
      }
    } catch (error) {
      console.error('Error configuring SSL:', error)
      console.warn('Falling back to non-SSL connection')
      return baseUrl
    }
  }

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager()
    }
    return DatabaseManager.instance
  }

  public getPrismaClient(): PrismaClient {
    return this.prisma
  }

  public async connect(): Promise<void> {
    try {
      await this.prisma.$connect()
      console.log('Database connected successfully')
    } catch (error) {
      console.error('Database connection failed:', error)
      throw error
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.prisma.$disconnect()
      console.log('Database disconnected successfully')
    } catch (error) {
      console.error('Database disconnection failed:', error)
      throw error
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`
      return true
    } catch (error) {
      console.error('Database health check failed:', error)
      return false
    }
  }
}
