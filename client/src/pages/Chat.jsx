import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ChatSidebar from '../components/ChatSidebar'
import ChatWindow from '../components/ChatWindow'
import useAuthStore from '../store/authStore'
import useChatStore from '../store/chatStore'
import socketService from '../services/socket'

export default function Chat() {
  const { isAuthenticated, token } = useAuthStore()
  const { loadConversations, initializeSocketListeners, cleanupSocketListeners } = useChatStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    socketService.connect(token)
    initializeSocketListeners()
    loadConversations()

    socketService.emit('get_conversations')

    return () => {
      cleanupSocketListeners()
      socketService.disconnect()
    }
  }, [isAuthenticated, token])

  return (
    <div className="h-screen flex">
      <ChatSidebar />
      <ChatWindow />
    </div>
  )
}