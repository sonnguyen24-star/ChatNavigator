import React, { useState, useEffect, useCallback } from 'react'
import { FileText, X, RefreshCw, MessageSquare, TrendingUp } from 'lucide-react'
import { aiAPI } from '../../services/api'

interface ConversationSummaryProps {
  isOpen: boolean
  onClose: () => void
  conversationId: string
}

interface SummaryData {
  summary: string
  keyTopics: string[]
  sentiment: string
}

const ConversationSummary: React.FC<ConversationSummaryProps> = ({
  isOpen,
  onClose,
  conversationId,
}) => {
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generateSummary = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await aiAPI.generateSummary(conversationId, 50)

      // Debug logging
      console.log('Summary response:', response)
      console.log('Response structure:', {
        hasSummary: !!response.summary,
        hasKeyTopics: !!response.keyTopics,
        hasSentiment: !!response.sentiment,
        responseKeys: Object.keys(response),
      })

      // response is now directly { summary, keyTopics, sentiment }
      setSummaryData({
        summary: response.summary,
        keyTopics: response.keyTopics,
        sentiment: response.sentiment,
      })
    } catch (error: any) {
      console.error('Error generating summary:', error)
      setError(error?.response?.data?.message || 'Không thể tạo tóm tắt cuộc trò chuyện')
    } finally {
      setIsLoading(false)
    }
  }, [conversationId])

  useEffect(() => {
    if (isOpen && conversationId) {
      generateSummary()
    }
  }, [isOpen, conversationId, generateSummary])

  // Reset state when closing
  useEffect(() => {
    if (!isOpen) {
      setSummaryData(null)
      setError(null)
    }
  }, [isOpen])

  if (!isOpen) return null

  // Sentiment color mapping
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'negative':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-blue-600 bg-blue-50 border-blue-200'
    }
  }

  const getSentimentLabel = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return '😊 Tích cực'
      case 'negative':
        return '😔 Tiêu cực'
      default:
        return '😐 Trung tính'
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">Tóm tắt cuộc trò chuyện</h3>
          </div>
          <div className="flex items-center space-x-2">
            {summaryData && !isLoading && (
              <button
                onClick={generateSummary}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Tạo lại tóm tắt"
              >
                <RefreshCw className="w-4 h-4 text-gray-500" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
              <p className="text-gray-600">Đang phân tích cuộc trò chuyện...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <X className="w-8 h-8 text-red-600" />
              </div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">Có lỗi xảy ra</h4>
              <p className="text-red-600 mb-6">{error}</p>
              <button
                onClick={generateSummary}
                className="btn-primary inline-flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : summaryData ? (
            <div className="space-y-6">
              {/* Sentiment Badge */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-gray-400" />
                  <span className="text-sm font-medium text-gray-700">Cảm xúc tổng thể:</span>
                </div>
                <span
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border ${getSentimentColor(
                    summaryData.sentiment
                  )}`}
                >
                  {getSentimentLabel(summaryData.sentiment)}
                </span>
              </div>

              {/* Summary */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5 text-primary-600" />
                  <h4 className="text-sm font-semibold text-gray-900">Tóm tắt nội dung:</h4>
                </div>
                <div className="bg-gradient-to-br from-primary-50 to-blue-50 rounded-lg p-4 border border-primary-100">
                  <p className="text-sm text-gray-800 leading-relaxed">{summaryData.summary}</p>
                </div>
              </div>

              {/* Key Topics */}
              {summaryData.keyTopics && summaryData.keyTopics.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-gray-900">Chủ đề chính:</h4>
                  <div className="flex flex-wrap gap-2">
                    {summaryData.keyTopics.map((topic, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 bg-white border border-gray-200 rounded-full text-sm text-gray-700 hover:border-primary-300 hover:bg-primary-50 transition-colors"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Info Footer */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  Tóm tắt được tạo bởi AI • Có thể không chính xác 100%
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Chưa có tóm tắt</h3>
              <p className="text-gray-500 mb-6">Không thể tạo tóm tắt cho cuộc trò chuyện này</p>
              <button
                onClick={generateSummary}
                className="btn-primary inline-flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Tạo tóm tắt</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ConversationSummary
