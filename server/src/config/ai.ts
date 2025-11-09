// AI Configuration Constants
export const AI_CONFIG = {
  // Embedding dimensions for Gemini embedding-001 (actual: 3072, but using 2048 for Pinecone compatibility)
  EMBEDDING_DIMENSIONS: 2048,

  // Model configurations
  GEMINI_EMBEDDING_MODEL: 'gemini-embedding-001',
  GEMINI_TEXT_MODEL: 'gemini-2.5-flash',

  // Pinecone configurations
  PINECONE_METRIC: 'cosine',
  PINECONE_TOP_K_DEFAULT: 10,
  PINECONE_TOP_K_MAX: 100,

  // Search configurations
  SEARCH_LIMIT_DEFAULT: 20,
  SEARCH_LIMIT_MAX: 100,

  // Summary configurations
  SUMMARY_MESSAGES_LIMIT: 50,

  // Reply suggestions configurations
  REPLY_SUGGESTIONS_COUNT: 3,
} as const

export const DIMENSIONS = AI_CONFIG.EMBEDDING_DIMENSIONS
