import { useEffect, useState, useRef } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { ScrollArea } from './ui/scroll-area'
import { Send, MoreVertical, Check, CheckCheck } from 'lucide-react'
import { format } from 'date-fns'
import useChatStore from '../store/chatStore'
import useAuthStore from '../store/authStore'
import socketService from '../services/socket'

export default function ChatWindow() {
  const [message, setMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  
  const { 
    activeConversation, 
    messages, 
    sendMessage, 
    markMessagesAsRead,
    typingUsers,
    onlineUsers,
    conversations
  } = useChatStore()
  
  const { user } = useAuthStore()

  const activeUser = conversations
    .find(conv => conv.participants.some(p => p._id === activeConversation))
    ?.participants.find(p => p._id === activeConversation)

  useEffect(() => {
    scrollToBottom()
    markUnreadMessages()
  }, [messages])

  useEffect(() => {
    if (activeConversation && message && !isTyping) {
      setIsTyping(true)
      socketService.emit('typing_start', { recipientId: activeConversation })
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (isTyping) {
        setIsTyping(false)
        socketService.emit('typing_stop', { recipientId: activeConversation })
      }
    }, 1000)

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [message, activeConversation])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const markUnreadMessages = () => {
    const unreadMessages = messages.filter(
      msg => msg.recipient === user._id && !msg.readStatus?.isRead
    )
    
    if (unreadMessages.length > 0) {
      const conversation = conversations.find(conv => 
        conv.participants.some(p => p._id === activeConversation)
      )
      
      if (conversation) {
        markMessagesAsRead(
          unreadMessages.map(msg => msg._id),
          conversation._id
        )
      }
    }
  }

  const handleSendMessage = (e) => {
    e.preventDefault()
    
    if (!message.trim() || !activeConversation) return
    
    sendMessage(activeConversation, message.trim())
    setMessage('')
    
    if (isTyping) {
      setIsTyping(false)
      socketService.emit('typing_stop', { recipientId: activeConversation })
    }
  }

  const formatMessageTime = (date) => {
    return format(new Date(date), 'HH:mm')
  }

  const isUserTyping = typingUsers.has(activeConversation)
  const isOnline = onlineUsers.has(activeConversation)

  if (!activeConversation) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground">Select a conversation to start chatting</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="border-b p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar>
              <AvatarImage src={activeUser?.avatar} />
              <AvatarFallback>
                {activeUser?.username.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
            )}
          </div>
          <div>
            <h3 className="font-semibold">{activeUser?.username}</h3>
            <p className="text-sm text-muted-foreground">
              {isUserTyping ? 'typing...' : isOnline ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((msg, index) => {
            const isOwn = msg.sender._id === user._id
            const showAvatar = index === 0 || messages[index - 1].sender._id !== msg.sender._id
            
            return (
              <div
                key={msg._id}
                className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                {!isOwn && showAvatar && (
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={msg.sender.avatar} />
                    <AvatarFallback>
                      {msg.sender.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}
                {!isOwn && !showAvatar && <div className="w-8" />}
                
                <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`rounded-lg px-4 py-2 ${
                      isOwn 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                  </div>
                  <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                    <span className="text-xs text-muted-foreground">
                      {formatMessageTime(msg.createdAt)}
                    </span>
                    {isOwn && (
                      <span className="text-xs">
                        {msg.readStatus?.isRead ? (
                          <CheckCheck className="h-3 w-3 text-blue-500" />
                        ) : msg.delivered ? (
                          <CheckCheck className="h-3 w-3" />
                        ) : (
                          <Check className="h-3 w-3" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <form onSubmit={handleSendMessage} className="border-t p-4">
        <div className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={!message.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  )
}