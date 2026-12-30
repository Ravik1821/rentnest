import express from 'express';
import {
  openOrCreateConversation,
  getConversations,
  getConversationMessages,
  sendMessage,
  markConversationRead,
  getUnreadCount,
  deleteConversation,
  reportConversationParticipant
} from '../controllers/chatController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/open', authenticate, openOrCreateConversation);
router.get('/', authenticate, getConversations);
router.get('/unread-count', authenticate, getUnreadCount);
router.get('/:conversationId/messages', authenticate, getConversationMessages);
router.post('/:conversationId/messages', authenticate, sendMessage);
router.patch('/:conversationId/read', authenticate, markConversationRead);
router.delete('/:conversationId', authenticate, deleteConversation);
router.post('/:conversationId/report', authenticate, reportConversationParticipant);

export default router;
