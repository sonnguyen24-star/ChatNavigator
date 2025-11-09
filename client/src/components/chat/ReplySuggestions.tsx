import React, { useState, useEffect, useCallback } from 'react'
import { Sparkles, Send, X } from 'lucide-react'
import { aiAPI } from '../../services/api'

interface ReplySuggestionsProps {
  isOpen: boolean
  onClose: () => void
  onSelectSuggestion: (suggestion: string) => void
  conversationContext: string
  lastMessage: string
}

const ReplySuggestions: React.FC<ReplySuggestionsProps> = ({
  isOpen,
  onClose,
  onSelectSuggestion,
  conversationContext,
  lastMessage,
}) => {
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generateSuggestions = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Parse conversation context string into structured format
      const recentMessages = conversationContext
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => {
          const [sender, ...contentParts] = line.split(': ')
          return {
            content: contentParts.join(': '),
            senderId: sender === 'Bạn' ? 'current_user' : 'other_user',
            createdAt: new Date().toISOString(),
          }
        })

      // Debug logging
      console.log('Suggestions request:', {
        conversationContext: { recentMessages },
        lastMessage,
        recentMessagesCount: recentMessages.length,
      })

      const response = await aiAPI.generateSuggestions({
        conversationContext: { recentMessages },
        lastMessage,
      })
      setSuggestions(response.suggestions)
    } catch (error) {
      console.error('Error generating suggestions:', error)
      setError('Không thể tạo gợi ý trả lời')
    } finally {
      setIsLoading(false)
    }
  }, [conversationContext, lastMessage])

  useEffect(() => {
    if (isOpen && conversationContext && lastMessage) {
      generateSuggestions()
    }
  }, [isOpen, conversationContext, lastMessage, generateSuggestions])

  const handleSuggestionClick = (suggestion: string) => {
    onSelectSuggestion(suggestion)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">Gợi ý trả lời</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <div className="text-red-500 mb-4">{error}</div>
              <button onClick={generateSuggestions} className="btn-primary">
                Thử lại
              </button>
            </div>
          ) : suggestions.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 mb-4">
                Dựa trên cuộc trò chuyện, đây là một số gợi ý trả lời:
              </p>
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="w-full p-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-primary-300 transition-colors group"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-900 group-hover:text-primary-900">
                      {suggestion}
                    </p>
                    <Send className="w-4 h-4 text-gray-400 group-hover:text-primary-600" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Không có gợi ý</h3>
              <p className="text-gray-500">Không thể tạo gợi ý trả lời cho tin nhắn này</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ReplySuggestions
