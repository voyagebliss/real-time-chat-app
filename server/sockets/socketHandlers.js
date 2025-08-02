import Message from '../models/Message.js';
import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import { io } from '../index.js';

const connectedUsers = new Map();

export const handleSocketConnection = (socket) => {
  console.log('User connected:', socket.userId);
  
  connectedUsers.set(socket.userId, socket.id);
  
  updateUserStatus(socket.userId, true, socket.id);
  
  socket.join(socket.userId);
  
  socket.on('send_message', async (data) => {
    await handleSendMessage(socket, data);
  });
  
  socket.on('typing_start', async (data) => {
    await handleTypingStart(socket, data);
  });
  
  socket.on('typing_stop', async (data) => {
    await handleTypingStop(socket, data);
  });
  
  socket.on('mark_as_read', async (data) => {
    await handleMarkAsRead(socket, data);
  });
  
  socket.on('get_conversations', async () => {
    await handleGetConversations(socket);
  });
  
  socket.on('get_messages', async (data) => {
    await handleGetMessages(socket, data);
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.userId);
    connectedUsers.delete(socket.userId);
    updateUserStatus(socket.userId, false, null);
  });
};

async function updateUserStatus(userId, isOnline, socketId) {
  try {
    await User.findByIdAndUpdate(userId, {
      isOnline,
      socketId,
      lastSeen: new Date()
    });
    
    io.emit('user_status_update', { userId, isOnline });
  } catch (error) {
    console.error('Error updating user status:', error);
  }
}

async function handleSendMessage(socket, data) {
  try {
    const { recipientId, content, type = 'text' } = data;
    
    const message = await Message.create({
      sender: socket.userId,
      recipient: recipientId,
      content,
      type
    });
    
    await message.populate(['sender', 'recipient']);
    
    let conversation = await Conversation.findOne({
      participants: { $all: [socket.userId, recipientId] }
    });
    
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [socket.userId, recipientId],
        lastMessage: message._id
      });
    } else {
      conversation.lastMessage = message._id;
      await conversation.save();
    }
    
    conversation.incrementUnread(recipientId);
    await conversation.save();
    
    const recipientSocketId = connectedUsers.get(recipientId);
    if (recipientSocketId) {
      message.delivered = true;
      message.deliveredAt = new Date();
      await message.save();
      
      io.to(recipientSocketId).emit('receive_message', message);
      io.to(recipientSocketId).emit('conversation_update', {
        conversationId: conversation._id,
        lastMessage: message,
        unreadCount: conversation.getUnreadCount(recipientId)
      });
    }
    
    socket.emit('message_sent', message);
    socket.emit('conversation_update', {
      conversationId: conversation._id,
      lastMessage: message,
      unreadCount: 0
    });
    
  } catch (error) {
    console.error('Error sending message:', error);
    socket.emit('message_error', { error: 'Failed to send message' });
  }
}

async function handleTypingStart(socket, data) {
  try {
    const { recipientId } = data;
    const recipientSocketId = connectedUsers.get(recipientId);
    
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('user_typing', {
        userId: socket.userId,
        isTyping: true
      });
    }
  } catch (error) {
    console.error('Error handling typing start:', error);
  }
}

async function handleTypingStop(socket, data) {
  try {
    const { recipientId } = data;
    const recipientSocketId = connectedUsers.get(recipientId);
    
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('user_typing', {
        userId: socket.userId,
        isTyping: false
      });
    }
  } catch (error) {
    console.error('Error handling typing stop:', error);
  }
}

async function handleMarkAsRead(socket, data) {
  try {
    const { messageIds, conversationId } = data;
    
    await Message.updateMany(
      {
        _id: { $in: messageIds },
        recipient: socket.userId,
        'readStatus.isRead': false
      },
      {
        $set: {
          'readStatus.isRead': true,
          'readStatus.readAt': new Date()
        }
      }
    );
    
    const conversation = await Conversation.findById(conversationId);
    if (conversation) {
      conversation.resetUnread(socket.userId);
      await conversation.save();
    }
    
    const messages = await Message.find({ _id: { $in: messageIds } });
    messages.forEach(message => {
      const senderSocketId = connectedUsers.get(message.sender.toString());
      if (senderSocketId) {
        io.to(senderSocketId).emit('message_read', {
          messageIds: [message._id],
          readBy: socket.userId
        });
      }
    });
    
    socket.emit('messages_marked_read', { messageIds });
    
  } catch (error) {
    console.error('Error marking messages as read:', error);
  }
}

async function handleGetConversations(socket) {
  try {
    const conversations = await Conversation.find({
      participants: socket.userId
    })
    .populate('participants', '-password')
    .populate({
      path: 'lastMessage',
      populate: {
        path: 'sender recipient',
        select: '-password'
      }
    })
    .sort({ updatedAt: -1 });
    
    const conversationsWithUnread = conversations.map(conv => ({
      ...conv.toObject(),
      unreadCount: conv.getUnreadCount(socket.userId)
    }));
    
    socket.emit('conversations_list', conversationsWithUnread);
    
  } catch (error) {
    console.error('Error getting conversations:', error);
    socket.emit('conversations_error', { error: 'Failed to fetch conversations' });
  }
}

async function handleGetMessages(socket, data) {
  try {
    const { conversationId, limit = 50, skip = 0 } = data;
    
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(socket.userId)) {
      return socket.emit('messages_error', { error: 'Conversation not found' });
    }
    
    const otherUserId = conversation.participants.find(p => p.toString() !== socket.userId);
    
    const messages = await Message.find({
      $or: [
        { sender: socket.userId, recipient: otherUserId },
        { sender: otherUserId, recipient: socket.userId }
      ]
    })
    .populate('sender recipient', '-password')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
    
    socket.emit('messages_list', {
      conversationId,
      messages: messages.reverse()
    });
    
  } catch (error) {
    console.error('Error getting messages:', error);
    socket.emit('messages_error', { error: 'Failed to fetch messages' });
  }
}