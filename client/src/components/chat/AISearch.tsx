import React, { useState } from 'react'
import { Search, X, MessageSquare, Clock } from 'lucide-react'
import { SearchResult } from '../../types'
import { aiAPI } from '../../services/api'

interface AISearchProps {
  isOpen: boolean
  onClose: () => void
  conversationId?: string
  onMessageSelect?: (messageId: string) => void
}

const AISearch: React.FC<AISearchProps> = ({
  isOpen,
  onClose,
  conversationId,
  onMessageSelect,
}) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    try {
      setIsLoading(true)
      const response = await aiAPI.searchMessages({
        query: query.trim(),
        limit: 20,
        conversationId,
      })
      setResults(response.results)
      setHasSearched(true)
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const handleResultClick = (messageId: string) => {
    if (onMessageSelect) {
      onMessageSelect(messageId)
    }
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Search className="w-5 h-5 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">Tìm kiếm thông minh</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Search Form */}
        <div className="p-4 border-b border-gray-200">
          <form onSubmit={handleSearch} className="flex space-x-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm kiếm tin nhắn theo nghĩa..."
                className="w-full input-field pl-10"
                disabled={isLoading}
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                'Tìm kiếm'
              )}
            </button>
          </form>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : hasSearched ? (
            results.length > 0 ? (
              <div className="space-y-3">
                <div className="text-sm text-gray-600 mb-4">Tìm thấy {results.length} kết quả</div>
                {results.map((result) => (
                  <div
                    key={result.messageId}
                    onClick={() => handleResultClick(result.messageId)}
                    className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm text-gray-900 line-clamp-2">{result.content}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          <div className="flex items-center space-x-1">
                            <MessageSquare className="w-3 h-3" />
                            <span>Độ liên quan: {Math.round(result.score * 100)}%</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{formatDate(result.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Không tìm thấy kết quả</h3>
                <p className="text-gray-500">
                  Thử tìm kiếm với từ khóa khác hoặc kiểm tra chính tả
                </p>
              </div>
            )
          ) : (
            <div className="text-center py-8">
              <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Tìm kiếm thông minh</h3>
              <p className="text-gray-500">
                Tìm kiếm tin nhắn theo nghĩa, không chỉ từ khóa. Ví dụ: "dự án deadline" sẽ tìm thấy
                các tin nhắn về thời hạn dự án.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AISearch
