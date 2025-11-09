import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react'
import { User, Message, SocketMessage, TypingUser } from '../../types'
import { messageAPI } from '../../services/api'
import { socketService } from '../../services/socket'
import { formatDisplayTime } from '../../utils/dateUtils'
import { debounce, throttle } from '../../utils/performanceUtils'
import { Send, MoreVertical, Search, Sparkles, ChevronUp, FileText } from 'lucide-react'
import AISearch from './AISearch'
import ReplySuggestions from './ReplySuggestions'
import ConversationSummary from './ConversationSummary'

interface ChatWindowProps {
  selectedUser: User | null
  currentUser: User
}

const ChatWindow: React.FC<ChatWindowProps> = ({ selectedUser, currentUser }) => {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMoreMessages, setHasMoreMessages] = useState(true)
  const [showAISearch, setShowAISearch] = useState(false)
  const [showReplySuggestions, setShowReplySuggestions] = useState(false)
  const [showConversationSummary, setShowConversationSummary] = useState(false)
  const [conversationContext, setConversationContext] = useState('')
  const [isRestoringScroll, setIsRestoringScroll] = useState(false)
  const [savedScrollData, setSavedScrollData] = useState<{
    scrollTop: number
    scrollHeight: number
  } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const loadMessages = useCallback(
    async (page = 1, append = false) => {
      if (!selectedUser) return

      try {
        if (append) {
          setIsLoadingMore(true)
        } else {
          setIsLoading(true)
        }

        const { messages: loadedMessages } = await messageAPI.getMessages(selectedUser.id, page, 50)

        if (append) {
          setMessages((prev) => [...loadedMessages, ...prev])
        } else {
          setMessages(loadedMessages)
        }

        // Check if there are more messages
        setHasMoreMessages(loadedMessages.length === 50)
        setCurrentPage(page)

        // Update conversation context for AI suggestions
        if (loadedMessages.length > 0) {
          const recentMessages = loadedMessages.slice(-5) // Last 5 messages
          setConversationContext(
            recentMessages
              .map(
                (msg) =>
                  `${msg.senderId === currentUser.id ? 'Bạn' : selectedUser.username}: ${
                    msg.content
                  }`
              )
              .join('\n')
          )
        }
      } catch (error) {
        console.error('Error loading messages:', error)
        // Show user-friendly error message
        if (error instanceof Error) {
          console.error('Error details:', error.message)
        }
      } finally {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    },
    [selectedUser, currentUser]
  )

  const loadMoreMessages = useCallback(async () => {
    if (!hasMoreMessages || isLoadingMore || !messagesContainerRef.current) return

    // Lưu scroll position trước khi load
    const container = messagesContainerRef.current
    const scrollTop = container.scrollTop
    const scrollHeight = container.scrollHeight

    setSavedScrollData({ scrollTop, scrollHeight })
    setIsRestoringScroll(true)

    await loadMessages(currentPage + 1, true)
  }, [hasMoreMessages, isLoadingMore, currentPage, loadMessages])

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop } = e.currentTarget
      const threshold = 100 // Load when 100px from top

      if (scrollTop <= threshold && hasMoreMessages && !isLoadingMore && !isRestoringScroll) {
        loadMoreMessages()
      }
    },
    [hasMoreMessages, isLoadingMore, isRestoringScroll, loadMoreMessages]
  )

  const throttledHandleScroll = useMemo(() => throttle(handleScroll, 100), [handleScroll])

  const setupSocketListeners = useCallback(() => {
    // Listen for new messages (both sent and received)
    socketService.onMessageReceive((message: SocketMessage) => {
      if (message.senderId === selectedUser?.id || message.receiverId === selectedUser?.id) {
        setMessages((prev) => {
          // Check if message already exists to prevent duplicates
          const exists = prev.some((msg) => msg.id === message.id)
          if (exists) return prev
          return [...prev, message as Message]
        })
      }
    })

    // Listen for typing indicators
    socketService.onTypingStart((user: TypingUser) => {
      if (user.userId === selectedUser?.id) {
        setTypingUsers((prev) => {
          if (!prev.find((u) => u.userId === user.userId)) {
            return [...prev, user]
          }
          return prev
        })
      }
    })

    socketService.onTypingStop((user: TypingUser) => {
      if (user.userId === selectedUser?.id) {
        setTypingUsers((prev) => prev.filter((u) => u.userId !== user.userId))
      }
    })

    // Listen for errors
    socketService.onError((error) => {
      console.error('Socket error:', error)
    })
  }, [selectedUser])

  useEffect(() => {
    if (selectedUser) {
      loadMessages()
      setupSocketListeners()
    }

    return () => {
      socketService.removeAllListeners()
    }
  }, [selectedUser, loadMessages, setupSocketListeners])

  const scrollToBottom = useCallback(() => {
    // Don't auto scroll if we're restoring scroll position
    if (isRestoringScroll) return
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [isRestoringScroll])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Restore scroll position after loading more messages
  useLayoutEffect(() => {
    if (isRestoringScroll && savedScrollData && messagesContainerRef.current) {
      const container = messagesContainerRef.current
      const { scrollTop, scrollHeight } = savedScrollData
      const newScrollHeight = container.scrollHeight
      const heightDifference = newScrollHeight - scrollHeight

      // Restore scroll position with offset
      container.scrollTop = scrollTop + heightDifference

      // Reset states
      setIsRestoringScroll(false)
      setSavedScrollData(null)
    }
  }, [isRestoringScroll, savedScrollData, messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !selectedUser) return

    const messageContent = newMessage.trim()
    setNewMessage('')

    try {
      // Only send via socket for real-time messaging
      // The server will handle saving to database
      socketService.sendMessage(selectedUser.id, messageContent)
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setNewMessage(value) // Cập nhật state ngay lập tức

    // Xử lý typing indicator với debounce
    if (!selectedUser) return

    // Gọi hàm xử lý typing với debounce
    debouncedHandleTyping(value)
  }

  const handleTyping = useCallback(
    (messageContent: string) => {
      if (!selectedUser) return

      // Start typing indicator
      if (!isTyping) {
        setIsTyping(true)
        socketService.startTyping(selectedUser.id)
      }

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }

      // Set timeout to stop typing
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false)
        socketService.stopTyping(selectedUser.id)
      }, 1000)
    },
    [selectedUser, isTyping]
  )

  const debouncedHandleTyping = useMemo(() => debounce(handleTyping, 300), [handleTyping])

  const formatTime = (dateString: string) => {
    return formatDisplayTime(dateString)
  }

  const handleAISearch = () => {
    setShowAISearch(true)
  }

  const handleReplySuggestions = () => {
    if (messages.length > 0) {
      setShowReplySuggestions(true)
    }
  }

  const handleConversationSummary = () => {
    setShowConversationSummary(true)
  }

  const handleSuggestionSelect = (suggestion: string) => {
    setNewMessage(suggestion)
  }

  const handleMessageSelect = (messageId: string) => {
    // Scroll to specific message
    const messageElement = document.getElementById(`message-${messageId}`)
    if (messageElement) {
      messageElement.scrollIntoView({ behavior: 'smooth' })
    }
  }

  if (!selectedUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <Send className="w-8 h-8 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Chọn một cuộc trò chuyện
          </h3>
          <p className="text-gray-500 dark:text-gray-400">Bắt đầu trò chuyện với bạn bè của bạn</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {selectedUser.avatar ? (
              <img
                src={selectedUser.avatar}
                alt={selectedUser.username}
                className="w-10 h-10 rounded-full object-cover border-2 border-gray-200 dark:border-gray-700"
              />
            ) : (
              <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-medium text-sm">
                  {selectedUser.username.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {selectedUser.username}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {typingUsers.length > 0 ? 'Đang nhập...' : 'Trực tuyến'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleAISearch}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Tìm kiếm thông minh"
            >
              <Search className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
            <button
              onClick={handleReplySuggestions}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Gợi ý trả lời"
            >
              <Sparkles className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
            <button
              onClick={handleConversationSummary}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Tóm tắt cuộc trò chuyện"
            >
              <FileText className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
            <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <MoreVertical className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={throttledHandleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0"
      >
        {/* Load More Button */}
        {hasMoreMessages && (
          <div className="flex justify-center mb-4">
            <button
              onClick={loadMoreMessages}
              disabled={isLoadingMore}
              className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 disabled:opacity-50"
            >
              {isLoadingMore ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 dark:border-gray-400"></div>
                  <span>Đang tải...</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-4 h-4" />
                  <span>Tải thêm tin nhắn</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Loading indicator when restoring scroll */}
        {isRestoringScroll && (
          <div className="flex justify-center mb-4">
            <div className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 dark:border-primary-400"></div>
              <span>Đang khôi phục vị trí...</span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 dark:border-primary-400"></div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              id={`message-${message.id}`}
              className={`flex ${
                message.senderId === currentUser.id ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`message-bubble ${
                  message.senderId === currentUser.id ? 'message-sent' : 'message-received'
                }`}
              >
                <p className="text-sm dark:text-white">{message.content}</p>
                <p
                  className={`text-xs mt-1 ${
                    message.senderId === currentUser.id
                      ? 'text-primary-100 dark:text-primary-200'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {formatTime(message.createdAt)}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
          <input
            type="text"
            value={newMessage}
            onChange={handleInputChange}
            placeholder="Nhập tin nhắn..."
            className="flex-1 input-field dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:placeholder-gray-400"
            disabled={!selectedUser}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || !selectedUser}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>

      {/* AI Components */}
      <AISearch
        isOpen={showAISearch}
        onClose={() => setShowAISearch(false)}
        conversationId={selectedUser?.id}
        onMessageSelect={handleMessageSelect}
      />

      <ReplySuggestions
        isOpen={showReplySuggestions}
        onClose={() => setShowReplySuggestions(false)}
        onSelectSuggestion={handleSuggestionSelect}
        conversationContext={conversationContext}
        lastMessage={messages.length > 0 ? messages[messages.length - 1].content : ''}
      />

      <ConversationSummary
        isOpen={showConversationSummary}
        onClose={() => setShowConversationSummary(false)}
        conversationId={selectedUser?.id || ''}
      />
    </div>
  )
}

export default ChatWindow
