import { GoogleGenerativeAI } from '@google/generative-ai'
import { Pinecone } from '@pinecone-database/pinecone'
import { ConfigManager } from '../config'
import { AI_CONFIG, DIMENSIONS } from '../config/ai'

export interface EmbeddingResult {
  id: string
  values: number[]
  metadata: {
    content: string
    senderId: string
    receiverId: string
    messageId: string
    createdAt: string
    conversationId: string
  }
}

export interface SearchResult {
  messageId: string
  content: string
  senderId: string
  receiverId: string
  createdAt: string
  score: number
}

export interface SearchOptions {
  query: string
  userId: string
  limit?: number
  conversationId?: string
  dateFrom?: Date
  dateTo?: Date
  minScore?: number
}

export interface SmartReplyContext {
  recentMessages: Array<{ content: string; senderId: string; createdAt: string }>
  userPreferences?: {
    tone?: 'formal' | 'casual' | 'friendly'
    language?: string
    lengthPreference?: 'short' | 'medium' | 'long'
  }
}

export class AIService {
  private genAI: GoogleGenerativeAI
  private pinecone: Pinecone
  private index: any
  private config: ConfigManager

  constructor() {
    this.config = ConfigManager.getInstance()
    this.genAI = new GoogleGenerativeAI(this.config.get('geminiApiKey'))
    this.pinecone = new Pinecone({
      apiKey: this.config.get('pineconeApiKey'),
    })
    this.initializeIndex()
  }

  private async initializeIndex() {
    try {
      this.index = this.pinecone.index(this.config.get('pineconeIndexName'))
      console.log('Pinecone index initialized')
    } catch (error) {
      console.error('Failed to initialize Pinecone index:', error)
    }
  }

  /**
   * Detect language from text content
   */
  private async detectLanguage(text: string): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({ model: AI_CONFIG.GEMINI_TEXT_MODEL })

      const prompt = `Detect the language of this text. Reply with ONLY the language code (en, vi, zh, ja, ko, etc.). No explanation.
                      Text: "${text.substring(0, 500)}"`
      const result = await model.generateContent(prompt)
      const languageCode = result.response.text().trim().toLowerCase()
      return languageCode.length <= 3 ? languageCode : 'en'
    } catch (error) {
      console.error('Error detecting language:', error)
      return 'en'
    }
  }

  /**
   * Generate embedding for a message using Gemini
   */
  async generateEmbedding(content: string): Promise<number[]> {
    try {
      const model = this.genAI.getGenerativeModel({ model: AI_CONFIG.GEMINI_EMBEDDING_MODEL })
      const result = await model.embedContent(content)
      const embedding = result.embedding.values
      return embedding.slice(0, AI_CONFIG.EMBEDDING_DIMENSIONS)
    } catch (error) {
      console.error('Error generating embedding:', error)
      throw new Error('Failed to generate embedding')
    }
  }

  /**
   * Store message embedding in Pinecone
   */
  async storeMessageEmbedding(
    messageId: string,
    content: string,
    senderId: string,
    receiverId: string,
    createdAt: Date
  ): Promise<void> {
    try {
      const embedding = await this.generateEmbedding(content)
      const conversationId = this.generateConversationId(senderId, receiverId)

      const vector: EmbeddingResult = {
        id: messageId,
        values: embedding,
        metadata: {
          content,
          senderId,
          receiverId,
          messageId,
          createdAt: createdAt.toISOString(),
          conversationId,
        },
      }

      await this.index.upsert([vector])
      console.log(`Message ${messageId} embedded and stored`)
    } catch (error) {
      console.error('Error storing message embedding:', error)
      throw new Error('Failed to store message embedding')
    }
  }

  /**
   * Advanced search with semantic understanding and filters
   */
  async searchSimilarMessages(options: SearchOptions): Promise<SearchResult[]> {
    try {
      const {
        query,
        userId,
        limit = AI_CONFIG.PINECONE_TOP_K_DEFAULT,
        conversationId,
        dateFrom,
        dateTo,
        minScore = 0.7,
      } = options

      const queryEmbedding = await this.generateEmbedding(query)

      const filter: any = {
        $or: [{ senderId: userId }, { receiverId: userId }],
      }

      if (conversationId) {
        filter.conversationId = conversationId
      }

      if (dateFrom || dateTo) {
        filter.createdAt = {}
        if (dateFrom) {
          filter.createdAt.$gte = dateFrom.toISOString()
        }
        if (dateTo) {
          filter.createdAt.$lte = dateTo.toISOString()
        }
      }

      const searchResponse = await this.index.query({
        vector: queryEmbedding,
        topK: limit * 2,
        includeMetadata: true,
        filter,
      })

      const results = searchResponse.matches
        .filter((match: any) => match.score >= minScore)
        .slice(0, limit)
        .map((match: any) => ({
          messageId: match.metadata.messageId,
          content: match.metadata.content,
          senderId: match.metadata.senderId,
          receiverId: match.metadata.receiverId,
          createdAt: match.metadata.createdAt,
          score: match.score,
        }))

      return results
    } catch (error) {
      console.error('Error searching messages:', error)
      throw new Error('Failed to search messages')
    }
  }

  /**
   * Search with keyword extraction and semantic enhancement
   */
  async intelligentSearch(
    query: string,
    userId: string,
    limit: number = 10
  ): Promise<SearchResult[]> {
    try {
      const language = await this.detectLanguage(query)
      const model = this.genAI.getGenerativeModel({ model: AI_CONFIG.GEMINI_TEXT_MODEL })

      const extractPrompt = `Extract and enhance search keywords from this query. Return ONLY the enhanced keywords in the SAME LANGUAGE as the query. No explanation, no translation.
                            Query: "${query}"
                            Language: ${language}
                            Enhanced keywords:`
      const extractResult = await model.generateContent(extractPrompt)
      const enhancedQuery = extractResult.response.text().trim()
      console.log(`Original query: "${query}" (${language})`)
      console.log(`Enhanced query: "${enhancedQuery}"`)

      return await this.searchSimilarMessages({
        query: enhancedQuery,
        userId,
        limit,
        minScore: 0.65,
      })
    } catch (error) {
      console.error('Error in intelligent search:', error)
      return await this.searchSimilarMessages({ query, userId, limit })
    }
  }

  /**
   * Get contextual suggestions based on message content
   */
  async getContextualSuggestions(
    messageContent: string,
    userId: string,
    limit: number = 5
  ): Promise<Array<{ suggestion: string; relevantMessages: SearchResult[] }>> {
    try {
      const relatedMessages = await this.searchSimilarMessages({
        query: messageContent,
        userId,
        limit: 10,
        minScore: 0.75,
      })

      if (relatedMessages.length === 0) {
        return []
      }

      const language = await this.detectLanguage(messageContent)
      const model = this.genAI.getGenerativeModel({ model: AI_CONFIG.GEMINI_TEXT_MODEL })

      const context = relatedMessages.map((msg) => msg.content).join('\n')
      const prompt = `Based on this message and related past messages, suggest ${limit} helpful contextual actions.
                      Current message: "${messageContent}"
                      Related messages:
                      ${context}
                      IMPORTANT: Reply in ${
                              language === 'vi'
                                ? 'Vietnamese'
                                : language === 'zh'
                                ? 'Chinese'
                                : language === 'ja'
                                ? 'Japanese'
                                : 'English'
                            } language.
                      Format: One brief, actionable suggestion per line. No numbering, bullets, or explanation.`

      const result = await model.generateContent(prompt)
      const suggestions = result.response
        .text()
        .split('\n')
        .filter((line) => line.trim())
        .slice(0, limit)
      return suggestions.map((suggestion) => ({
        suggestion: suggestion.replace(/^[-*\d.•]+\s*/, '').trim(),
        relevantMessages: relatedMessages.slice(0, 3),
      }))
    } catch (error) {
      console.error('Error generating contextual suggestions:', error)
      return []
    }
  }

  /**
   * Generate conversation summary with automatic language detection
   */
  async generateConversationSummary(
    messages: Array<{ content: string; senderId: string; createdAt: string }>
  ): Promise<{ summary: string; keyTopics: string[]; sentiment: string }> {
    try {
      if (messages.length === 0) {
        return {
          summary: 'No messages to summarize',
          keyTopics: [],
          sentiment: 'neutral',
        }
      }

      const language = await this.detectLanguage(messages.map((m) => m.content).join(' '))
      const model = this.genAI.getGenerativeModel({
        model: AI_CONFIG.GEMINI_TEXT_MODEL,
        generationConfig: {
          temperature: 0.7,
          topP: 0.9,
          topK: 40,
        },
      })

      const conversationText = messages.map((msg) => `${msg.senderId}: ${msg.content}`).join('\n')

      const languageMap: { [key: string]: string } = {
        vi: 'Vietnamese (Tiếng Việt)',
        en: 'English',
        zh: 'Chinese (中文)',
        ja: 'Japanese (日本語)',
        ko: 'Korean (한국어)',
        th: 'Thai (ภาษาไทย)',
        es: 'Spanish (Español)',
        fr: 'French (Français)',
      }

      const targetLanguage = languageMap[language] || 'English'
      const prompt = `Analyze this conversation and provide a summary IN ${targetLanguage} language.
          Conversation:
          ${conversationText}
          CRITICAL INSTRUCTIONS:
          1. You MUST respond in ${targetLanguage} language ONLY
          2. DO NOT translate or use any other language
          3. Be natural and conversational in ${targetLanguage}
          Provide:
          SUMMARY: [Write 2-3 sentences in ${targetLanguage}]
          TOPICS: [List 3-5 main topics in ${targetLanguage}, separated by commas]
          SENTIMENT: [positive/neutral/negative - choose one word]
          Format example:
          SUMMARY: [Your summary here]
          TOPICS: [topic1], [topic2], [topic3]
          SENTIMENT: [sentiment]`
      const result = await model.generateContent(prompt)
      const response = result.response.text()
      const summaryMatch = response.match(/SUMMARY:\s*(.+?)(?=TOPICS:|$)/s)
      const topicsMatch = response.match(/TOPICS:\s*(.+?)(?=SENTIMENT:|$)/s)
      const sentimentMatch = response.match(/SENTIMENT:\s*(.+?)$/s)
      return {
        summary: summaryMatch?.[1].trim() || 'No summary available',
        keyTopics:
          topicsMatch?.[1]
            .split(',')
            .map((t) => t.trim())
            .filter((t) => t.length > 0) || [],
        sentiment:
          sentimentMatch?.[1]
            .trim()
            .toLowerCase()
            .replace(/[^a-z]/g, '') || 'neutral',
      }
    } catch (error) {
      console.error('Error generating conversation summary:', error)
      throw new Error('Failed to generate conversation summary')
    }
  }

  /**
   * Generate smart reply suggestions with enhanced context awareness
   */
  async generateReplySuggestions(context: SmartReplyContext): Promise<string[]> {
    try {
      const { recentMessages, userPreferences } = context

      if (recentMessages.length === 0) {
        return []
      }

      const conversationText = recentMessages
        .slice(-10)
        .map((msg) => `${msg.senderId}: ${msg.content}`)
        .join('\n')

      const lastMessage = recentMessages[recentMessages.length - 1]
      const language = await this.detectLanguage(lastMessage.content)

      const model = this.genAI.getGenerativeModel({
        model: AI_CONFIG.GEMINI_TEXT_MODEL,
        generationConfig: {
          temperature: 0.8,
          topP: 0.95,
          topK: 40,
        },
      })

      const languageMap: { [key: string]: string } = {
        vi: 'Vietnamese (Tiếng Việt)',
        en: 'English',
        zh: 'Chinese (中文)',
        ja: 'Japanese (日本語)',
        ko: 'Korean (한국어)',
      }

      const targetLanguage = languageMap[language] || 'English'

      let styleGuide = `Language: ${targetLanguage}\n`
      if (userPreferences?.tone) {
        styleGuide += `Tone: ${userPreferences.tone}\n`
      }
      if (userPreferences?.lengthPreference) {
        const lengthMap = {
          short: '5-10 words',
          medium: '10-20 words',
          long: '20-40 words',
        }
        styleGuide += `Length: ${lengthMap[userPreferences.lengthPreference] || 'natural'}\n`
      }

      const prompt = `Generate ${AI_CONFIG.REPLY_SUGGESTIONS_COUNT} natural reply suggestions for this conversation.
                      CRITICAL REQUIREMENTS:
                      1. ALL replies MUST be in ${targetLanguage} language ONLY
                      2. DO NOT use English or any other language
                      3. Be natural, conversational, and contextually appropriate in ${targetLanguage}
                      4. Match the conversation style and tone
                      5. Vary the suggestions (question, statement, action, etc.)
                      Recent conversation:
                      ${conversationText}
                      Style preferences:
                      ${styleGuide}
                      Generate ${AI_CONFIG.REPLY_SUGGESTIONS_COUNT} different replies. Each reply on a new line. No numbering, no bullets, no labels.`

      const result = await model.generateContent(prompt)
      const suggestions = result.response
        .text()
        .split('\n')
        .filter((line) => {
          const trimmed = line.trim()
          return trimmed.length > 0 && !trimmed.match(/^\d+[.)]/)
        })
        .map((line) => line.replace(/^[-*•]\s*/, '').trim())
        .filter((s) => s.length > 0)
        .slice(0, AI_CONFIG.REPLY_SUGGESTIONS_COUNT)

      if (suggestions.length === 0) {
        const fallbacks: { [key: string]: string[] } = {
          vi: ['Cảm ơn bạn!', 'Mình hiểu rồi', 'Được thôi'],
          en: ['Thank you!', 'I understand', 'Sounds good'],
          zh: ['谢谢！', '我明白了', '好的'],
        }
        return fallbacks[language] || fallbacks['en']
      }

      return suggestions
    } catch (error) {
      console.error('Error generating reply suggestions:', error)
      throw new Error('Failed to generate reply suggestions')
    }
  }

  /**
   * Find similar conversations for recommendations
   */
  async findSimilarConversations(
    currentConversationId: string,
    userId: string,
    limit: number = 5
  ): Promise<Array<{ conversationId: string; similarity: number; recentMessage: string }>> {
    try {
      const currentMessages = await this.getConversationEmbeddings(
        userId,
        currentConversationId.split('-')[1],
        5
      )

      if (currentMessages.length === 0) {
        return []
      }

      const representativeQuery = currentMessages.map((m) => m.content).join(' ')

      const similarMessages = await this.searchSimilarMessages({
        query: representativeQuery,
        userId,
        limit: limit * 3,
        minScore: 0.7,
      })

      const conversationScores = new Map<string, { scores: number[]; recentMessage: string }>()

      similarMessages.forEach((msg) => {
        const convId = this.generateConversationId(msg.senderId, msg.receiverId)

        if (convId !== currentConversationId) {
          if (!conversationScores.has(convId)) {
            conversationScores.set(convId, { scores: [], recentMessage: msg.content })
          }
          conversationScores.get(convId)!.scores.push(msg.score)
        }
      })

      const results = Array.from(conversationScores.entries())
        .map(([convId, data]) => ({
          conversationId: convId,
          similarity: data.scores.reduce((a, b) => a + b, 0) / data.scores.length,
          recentMessage: data.recentMessage,
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)

      return results
    } catch (error) {
      console.error('Error finding similar conversations:', error)
      return []
    }
  }

  /**
   * Delete message embedding from Pinecone
   */
  async deleteMessageEmbedding(messageId: string): Promise<void> {
    try {
      await this.index.deleteOne(messageId)
      console.log(`Message ${messageId} embedding deleted`)
    } catch (error) {
      console.error('Error deleting message embedding:', error)
      throw new Error('Failed to delete message embedding')
    }
  }

  /**
   * Generate conversation ID for grouping messages
   */
  private generateConversationId(userId1: string, userId2: string): string {
    return [userId1, userId2].sort().join('-')
  }

  /**
   * Get conversation embeddings for a specific conversation
   */
  async getConversationEmbeddings(
    userId1: string,
    userId2: string,
    limit: number = AI_CONFIG.SUMMARY_MESSAGES_LIMIT
  ): Promise<SearchResult[]> {
    const conversationId = this.generateConversationId(userId1, userId2)

    try {
      const queryResponse = await this.index.query({
        vector: new Array(DIMENSIONS).fill(0),
        topK: limit,
        includeMetadata: true,
        filter: {
          conversationId: conversationId,
        },
      })

      return queryResponse.matches.map((match: any) => ({
        messageId: match.metadata.messageId,
        content: match.metadata.content,
        senderId: match.metadata.senderId,
        receiverId: match.metadata.receiverId,
        createdAt: match.metadata.createdAt,
        score: match.score,
      }))
    } catch (error) {
      console.error('Error getting conversation embeddings:', error)
      throw new Error('Failed to get conversation embeddings')
    }
  }

  /**
   * Analyze message intent with language awareness
   */
  async analyzeMessageIntent(
    content: string
  ): Promise<{ intent: string; confidence: number; suggestedActions: string[] }> {
    try {
      const language = await this.detectLanguage(content)
      const model = this.genAI.getGenerativeModel({ model: AI_CONFIG.GEMINI_TEXT_MODEL })

      const prompt = `Analyze this message intent and suggest actions IN THE SAME LANGUAGE as the message.
                      Message: "${content}"
                      Language: ${language}
                      Provide:
                      INTENT: [question/statement/request/greeting/farewell/other]
                      CONFIDENCE: [0.0-1.0]
                      ACTIONS: [action1], [action2], [action3] (in the message's language)
                      Format strictly as shown above.`

      const result = await model.generateContent(prompt)
      const response = result.response.text()

      const intentMatch = response.match(/INTENT:\s*(.+?)(?=\n|$)/i)
      const confidenceMatch = response.match(/CONFIDENCE:\s*([0-9.]+)/i)
      const actionsMatch = response.match(/ACTIONS:\s*(.+?)$/is)

      return {
        intent: intentMatch?.[1].trim().toLowerCase() || 'unknown',
        confidence: parseFloat(confidenceMatch?.[1] || '0.5'),
        suggestedActions:
          actionsMatch?.[1]
            .split(',')
            .map((a) => a.trim())
            .filter((a) => a.length > 0) || [],
      }
    } catch (error) {
      console.error('Error analyzing message intent:', error)
      return {
        intent: 'unknown',
        confidence: 0,
        suggestedActions: [],
      }
    }
  }
}
