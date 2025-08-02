import express from 'express';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/conversations', protect, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id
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
      unreadCount: conv.getUnreadCount(req.user._id)
    }));
    
    res.json(conversationsWithUnread);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

router.get('/conversations/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, skip = 0 } = req.query;
    
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, recipient: userId },
        { sender: userId, recipient: req.user._id }
      ]
    })
    .populate('sender recipient', '-password')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip));
    
    res.json(messages.reverse());
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

router.post('/send', protect, async (req, res) => {
  try {
    const { recipientId, content, type = 'text' } = req.body;
    
    if (!recipientId || !content) {
      return res.status(400).json({ error: 'Recipient and content are required' });
    }
    
    const message = await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      content,
      type
    });
    
    await message.populate(['sender', 'recipient']);
    
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId] }
    });
    
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        lastMessage: message._id
      });
    } else {
      conversation.lastMessage = message._id;
      await conversation.save();
    }
    
    res.status(201).json(message);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

export default router;