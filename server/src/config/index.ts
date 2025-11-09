import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

export interface Config {
  port: number
  jwtSecret: string
  databaseUrl: string
  clientUrl: string
  nodeEnv: string
  geminiApiKey: string
  pineconeApiKey: string
  pineconeIndexName: string
  cloudinaryCloudName: string
  cloudinaryApiKey: string
  cloudinaryApiSecret: string
}

export class ConfigManager {
  private static instance: ConfigManager
  private config: Config

  private constructor() {
    this.config = {
      port: parseInt(process.env.PORT || '5000', 10),
      jwtSecret: process.env.JWT_SECRET || '',
      databaseUrl: process.env.DATABASE_URL || '',
      clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
      nodeEnv: process.env.NODE_ENV || 'development',
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      pineconeApiKey: process.env.PINECONE_API_KEY || '',
      pineconeIndexName: process.env.PINECONE_INDEX_NAME || 'chatnavigator-messages',
      cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
      cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
    }
    console.log('CONFIG MANAGER', this.config)
    this.validateConfig()
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager()
    }
    return ConfigManager.instance
  }

  public getConfig(): Config {
    return this.config
  }

  public get<K extends keyof Config>(key: K): Config[K] {
    return this.config[key]
  }

  private validateConfig(): void {
    const requiredEnvVars = ['JWT_SECRET', 'DATABASE_URL']
    const optionalEnvVars = ['GEMINI_API_KEY', 'PINECONE_API_KEY', 'PINECONE_INDEX_NAME']

    for (const envVar of requiredEnvVars) {
      if (!process.env[envVar]) {
        throw new Error(`Missing required environment variable: ${envVar}`)
      }
    }

    // Log optional environment variables status
    for (const envVar of optionalEnvVars) {
      if (!process.env[envVar]) {
        console.warn(`⚠️ Optional environment variable not set: ${envVar}`)
      }
    }

    // Log Cloudinary status
    const cloudinaryVars = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
    for (const envVar of cloudinaryVars) {
      if (!process.env[envVar]) {
        console.warn(`⚠️ Cloudinary environment variable not set: ${envVar}`)
      }
    }
  }

  public isDevelopment(): boolean {
    return this.config.nodeEnv === 'development'
  }

  public isProduction(): boolean {
    return this.config.nodeEnv === 'production'
  }
}
