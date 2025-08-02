import { create } from 'zustand'
import api from '../services/api'
import socketService from '../services/socket'

const useChatStore = create((set, get) => ({
  conversations: [],
  activeConversation: null,
  messages: [],
  typingUsers: new Set(),
  onlineUsers: new Set(),
  isLoading: false,
  error: null,

  loadConversations: async () => {
    set({ isLoading: true })
    try {
      const { data } = await api.get('/messages/conversations')
      set({ conversations: data, isLoading: false })
    } catch (error) {
      set({ 
        error: error.response?.data?.error || 'Failed to load conversations',
        isLoading: false 
      })
    }
  },

  loadMessages: async (userId) => {
    set({ isLoading: true })
    try {
      const { data } = await api.get(`/messages/conversations/${userId}`)
      set({ messages: data, isLoading: false })
    } catch (error) {
      set({ 
        error: error.response?.data?.error || 'Failed to load messages',
        isLoading: false 
      })
    }
  },

  setActiveConversation: (userId) => {
    set({ activeConversation: userId })
    get().loadMessages(userId)
  },

  sendMessage: (recipientId, content, type = 'text') => {
    socketService.emit('send_message', { recipientId, content, type })
  },

  addMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message]
    }))
    
    set((state) => ({
      conversations: state.conversations.map(conv => {
        const otherUser = conv.participants.find(p => p._id !== message.sender._id)
        if (otherUser?._id === message.recipient._id || otherUser?._id === message.sender._id) {
          return {
            ...conv,
            lastMessage: message,
            updatedAt: message.createdAt
          }
        }
        return conv
      }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    }))
  },

  markMessagesAsRead: (messageIds, conversationId) => {
    socketService.emit('mark_as_read', { messageIds, conversationId })
    
    set((state) => ({
      messages: state.messages.map(msg => 
        messageIds.includes(msg._id) 
          ? { ...msg, readStatus: { isRead: true, readAt: new Date() } }
          : msg
      )
    }))
  },

  setTypingUser: (userId, isTyping) => {
    set((state) => {
      const newTypingUsers = new Set(state.typingUsers)
      if (isTyping) {
        newTypingUsers.add(userId)
      } else {
        newTypingUsers.delete(userId)
      }
      return { typingUsers: newTypingUsers }
    })
  },

  setUserOnlineStatus: (userId, isOnline) => {
    set((state) => {
      const newOnlineUsers = new Set(state.onlineUsers)
      if (isOnline) {
        newOnlineUsers.add(userId)
      } else {
        newOnlineUsers.delete(userId)
      }
      return { onlineUsers: newOnlineUsers }
    })
  },

  updateMessageReadStatus: (messageIds, readBy) => {
    set((state) => ({
      messages: state.messages.map(msg => 
        messageIds.includes(msg._id) && msg.sender._id === get().activeConversation
          ? { ...msg, readStatus: { isRead: true, readAt: new Date() } }
          : msg
      )
    }))
  },

  initializeSocketListeners: () => {
    socketService.on('receive_message', (message) => {
      get().addMessage(message)
    })

    socketService.on('message_sent', (message) => {
      get().addMessage(message)
    })

    socketService.on('user_typing', ({ userId, isTyping }) => {
      get().setTypingUser(userId, isTyping)
    })

    socketService.on('user_status_update', ({ userId, isOnline }) => {
      get().setUserOnlineStatus(userId, isOnline)
    })

    socketService.on('message_read', ({ messageIds, readBy }) => {
      get().updateMessageReadStatus(messageIds, readBy)
    })

    socketService.on('conversations_list', (conversations) => {
      set({ conversations })
    })

    socketService.on('messages_list', ({ messages }) => {
      set({ messages })
    })
  },

  cleanupSocketListeners: () => {
    socketService.off('receive_message')
    socketService.off('message_sent')
    socketService.off('user_typing')
    socketService.off('user_status_update')
    socketService.off('message_read')
    socketService.off('conversations_list')
    socketService.off('messages_list')
  }
}))

export default useChatStore