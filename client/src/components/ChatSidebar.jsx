import { useEffect, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { ScrollArea } from './ui/scroll-area'
import { Input } from './ui/input'
import { Search, LogOut } from 'lucide-react'
import { Button } from './ui/button'
import { format } from 'date-fns'
import useChatStore from '../store/chatStore'
import useAuthStore from '../store/authStore'
import api from '../services/api'

export default function ChatSidebar() {
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const { conversations, activeConversation, setActiveConversation, onlineUsers } = useChatStore()
  const { user, logout } = useAuthStore()

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const { data } = await api.get('/auth/users')
      setUsers(data)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const getOtherUser = (conversation) => {
    return conversation.participants.find(p => p._id !== user?._id)
  }

  const filteredConversations = conversations.filter(conv => {
    const otherUser = getOtherUser(conv)
    return otherUser?.username.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) &&
    !conversations.some(conv => getOtherUser(conv)?._id === u._id)
  )

  const handleSelectUser = (selectedUser) => {
    const existingConv = conversations.find(conv => 
      getOtherUser(conv)?._id === selectedUser._id
    )
    
    if (existingConv) {
      setActiveConversation(getOtherUser(existingConv)._id)
    } else {
      setActiveConversation(selectedUser._id)
    }
  }

  const formatLastSeen = (date) => {
    if (!date) return ''
    const messageDate = new Date(date)
    const today = new Date()
    
    if (messageDate.toDateString() === today.toDateString()) {
      return format(messageDate, 'HH:mm')
    }
    
    return format(messageDate, 'dd/MM/yyyy')
  }

  return (
    <div className="w-80 border-r h-full flex flex-col">
      <div className="p-4 border-b space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Chats</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-2">
          {filteredConversations.map(conversation => {
            const otherUser = getOtherUser(conversation)
            const isOnline = onlineUsers.has(otherUser._id)
            const hasUnread = conversation.unreadCount > 0
            
            return (
              <div
                key={conversation._id}
                onClick={() => handleSelectUser(otherUser)}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  activeConversation === otherUser._id 
                    ? 'bg-accent' 
                    : 'hover:bg-accent/50'
                }`}
              >
                <div className="relative">
                  <Avatar>
                    <AvatarImage src={otherUser.avatar} />
                    <AvatarFallback>
                      {otherUser.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium truncate">{otherUser.username}</p>
                    {conversation.lastMessage && (
                      <span className="text-xs text-muted-foreground">
                        {formatLastSeen(conversation.lastMessage.createdAt)}
                      </span>
                    )}
                  </div>
                  {conversation.lastMessage && (
                    <p className="text-sm text-muted-foreground truncate">
                      {conversation.lastMessage.sender._id === user._id ? 'You: ' : ''}
                      {conversation.lastMessage.content}
                    </p>
                  )}
                </div>
                
                {hasUnread && (
                  <div className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs">
                    {conversation.unreadCount}
                  </div>
                )}
              </div>
            )
          })}
          
          {filteredUsers.length > 0 && (
            <>
              <div className="px-3 py-2 text-sm text-muted-foreground">
                Other Users
              </div>
              {filteredUsers.map(otherUser => {
                const isOnline = onlineUsers.has(otherUser._id)
                
                return (
                  <div
                    key={otherUser._id}
                    onClick={() => handleSelectUser(otherUser)}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      activeConversation === otherUser._id 
                        ? 'bg-accent' 
                        : 'hover:bg-accent/50'
                    }`}
                  >
                    <div className="relative">
                      <Avatar>
                        <AvatarImage src={otherUser.avatar} />
                        <AvatarFallback>
                          {otherUser.username.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {isOnline && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{otherUser.username}</p>
                      <p className="text-sm text-muted-foreground">
                        {isOnline ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}