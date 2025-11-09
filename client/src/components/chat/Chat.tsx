import React, { useState } from 'react'
import { User } from '../../types'
import ChatList from './ChatList'
import ChatWindow from './ChatWindow'
import { useAuth } from '../../contexts/AuthContext'

const Chat: React.FC = () => {
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const { user: currentUser } = useAuth()

  const handleUserSelect = (user: User) => {
    setSelectedUser(user)
  }

  if (!currentUser) {
    return null
  }

  return (
    <div className="h-full flex bg-gray-50 dark:bg-gray-900">
      {/* Chat List */}
      <div className="w-80 flex-shrink-0 h-full">
        <ChatList onUserSelect={handleUserSelect} selectedUserId={selectedUser?.id} />
      </div>

      {/* Chat Window */}
      <div className="flex-1 h-full">
        <ChatWindow selectedUser={selectedUser} currentUser={currentUser} />
      </div>
    </div>
  )
}

export default Chat
