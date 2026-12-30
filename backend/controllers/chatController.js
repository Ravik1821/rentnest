import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Property from '../models/Property.js';
import User from '../models/User.js';
import Report, { REPORT_REASONS } from '../models/Report.js';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_REPORT_DESCRIPTION_LENGTH = 1000;
// A reporter cannot spam the same participant for the same thread and reason.
const REPORT_DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

// Socket.IO server instance, injected from server.js after the HTTP server starts.
let io = null;
export const setChatIO = (socketServer) => {
  io = socketServer;
};

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

export const conversationRoom = (conversationId) => `conversation:${conversationId}`;

export const isConversationParticipant = (conversation, userId) => {
  if (!conversation || !userId) return false;
  return conversation.userId === userId || conversation.ownerId === userId;
};

// Per-side schema fields follow the customer=userId / owner=ownerId layout of the
// conversation document.
const sideFields = (conversation, userId) => (
  conversation.userId === userId
    ? { hiddenAt: 'userHiddenAt', unread: 'userUnread', otherId: 'ownerId' }
    : { hiddenAt: 'ownerHiddenAt', unread: 'ownerUnread', otherId: 'userId' }
);

// Inbox query for a participant: a thread hidden by "Delete Chat" stays in
// MongoDB but is filtered out of that user's list and unread total.
const visibleConversationQuery = (user) => (user.role === 'Customer'
  ? { userId: user.userId, userHiddenAt: null }
  : { ownerId: user.userId, ownerHiddenAt: null });

// Builds the UI-facing conversation payload. Contact details are never included:
// users can only share them inside the private chat thread.
const buildConversationView = async (conversation, viewerId) => {
  const [property, otherUser] = await Promise.all([
    Property.findById(conversation.propertyId),
    User.findOne({ userId: viewerId === conversation.userId ? conversation.ownerId : conversation.userId })
  ]);

  return {
    _id: conversation._id,
    userId: conversation.userId,
    ownerId: conversation.ownerId,
    propertyId: conversation.propertyId,
    lastMessage: conversation.lastMessage || '',
    lastMessageAt: conversation.lastMessageAt || conversation.createdAt,
    unreadCount: viewerId === conversation.userId ? (conversation.userUnread || 0) : (conversation.ownerUnread || 0),
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    property: property
      ? {
          _id: property._id,
          title: property.title,
          city: property.city,
          rent: property.rent,
          images: (property.images || []).map(img => `/api/images/${img}`)
        }
      : null,
    otherUser: otherUser
      ? { userId: otherUser.userId, name: otherUser.name, role: otherUser.role }
      : null
  };
};

const loadParticipantConversation = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return { status: 404, message: 'Conversation not found.' };
  }
  if (!isConversationParticipant(conversation, userId)) {
    return { status: 403, message: 'You are not authorized to view this conversation.' };
  }
  return { conversation };
};

export const openOrCreateConversation = async (req, res) => {
  try {
    const user = req.user;
    const { propertyId } = req.body || {};

    if (user.role !== 'Customer') {
      return res.status(403).json({ message: 'Only customers can start a conversation with an owner.' });
    }

    if (!propertyId) {
      return res.status(400).json({ message: 'A property is required to start a conversation.' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    // The owner is always resolved from the property, never from the client.
    const owner = await User.findOne({ userId: property.ownerId });
    if (!owner || owner.role !== 'Owner') {
      return res.status(404).json({ message: 'The owner for this property is no longer available.' });
    }

    if (owner.userId === user.userId) {
      return res.status(400).json({ message: 'You cannot start a conversation with yourself.' });
    }

    let conversation = await Conversation.findOne({
      userId: user.userId,
      ownerId: property.ownerId,
      propertyId: property._id
    });

    if (!conversation) {
      try {
        conversation = await Conversation.create({
          _id: generateId('c'),
          userId: user.userId,
          ownerId: property.ownerId,
          propertyId: property._id,
          lastMessage: '',
          lastMessageAt: new Date(),
          userUnread: 0,
          ownerUnread: 0
        });
      } catch (error) {
        // Unique index race: another request created it first.
        if (error.code !== 11000) throw error;
        conversation = await Conversation.findOne({
          userId: user.userId,
          ownerId: property.ownerId,
          propertyId: property._id
        });
      }
    }

    // Re-opening the thread from a property ("Message Owner") restores it to the
    // customer's Inbox if they had removed it from there.
    if (conversation.userHiddenAt) {
      conversation = await Conversation.findByIdAndUpdate(
        conversation._id,
        { userHiddenAt: null },
        { new: true }
      );
    }

    return res.status(200).json({
      message: 'Conversation ready.',
      conversation: await buildConversationView(conversation, user.userId)
    });
  } catch (error) {
    console.error('Open Conversation Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getConversations = async (req, res) => {
  try {
    const user = req.user;

    if (user.role !== 'Customer' && user.role !== 'Owner') {
      return res.status(403).json({ message: 'Inbox is available for customers and owners.' });
    }

    const conversations = await Conversation.find(visibleConversationQuery(user)).sort({ lastMessageAt: -1 });
    const payload = await Promise.all(
      conversations.map(conversation => buildConversationView(conversation, user.userId))
    );

    return res.status(200).json(payload);
  } catch (error) {
    console.error('Get Conversations Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getConversationMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const user = req.user;

    const { conversation, status, message } = await loadParticipantConversation(conversationId, user.userId);
    if (status) return res.status(status).json({ message });

    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 });

    // Opening a conversation only clears the unread counter of the current viewer.
    const resetField = conversation.userId === user.userId ? 'userUnread' : 'ownerUnread';
    if ((conversation[resetField] || 0) > 0) {
      await Conversation.findByIdAndUpdate(conversationId, { [resetField]: 0 });
    }
    await Message.updateMany(
      { conversationId, receiverId: user.userId, readAt: null },
      { readAt: new Date() }
    );

    const updatedConversation = await Conversation.findById(conversationId);

    return res.status(200).json({
      conversation: await buildConversationView(updatedConversation, user.userId),
      messages
    });
  } catch (error) {
    console.error('Get Conversation Messages Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const user = req.user;
    const rawMessage = req.body?.message;

    if (typeof rawMessage !== 'string') {
      return res.status(400).json({ message: 'A message is required.' });
    }

    // Only length/emptiness validation. Message text is stored exactly as written.
    const message = rawMessage.trim();
    if (!message) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ message: `Message must be ${MAX_MESSAGE_LENGTH} characters or less.` });
    }

    const { conversation, status, message: errorMessage } = await loadParticipantConversation(conversationId, user.userId);
    if (status) return res.status(status).json({ message: errorMessage });

    const isCustomer = conversation.userId === user.userId;
    const { hiddenAt, otherId } = sideFields(conversation, user.userId);
    const receiverId = conversation[otherId];
    const receiver = await User.findOne({ userId: receiverId });
    if (!receiver) {
      return res.status(404).json({ message: 'The other participant is no longer available.' });
    }

    const savedMessage = await Message.create({
      _id: generateId('m'),
      conversationId,
      senderId: user.userId,
      receiverId,
      message
    });

    // Sending a message is an explicit action on the thread, so a chat that was
    // removed from this user's Inbox becomes visible for them again.
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message,
      lastMessageAt: new Date(),
      [hiddenAt]: null,
      $inc: { [isCustomer ? 'ownerUnread' : 'userUnread']: 1 }
    });

    if (io) {
      io.to(conversationRoom(conversationId)).emit('message:new', savedMessage);
    }

    return res.status(201).json({ message: 'Message sent.', data: savedMessage });
  } catch (error) {
    console.error('Send Message Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const markConversationRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const user = req.user;

    const { conversation, status, message } = await loadParticipantConversation(conversationId, user.userId);
    if (status) return res.status(status).json({ message });

    const resetField = conversation.userId === user.userId ? 'userUnread' : 'ownerUnread';
    const updatedConversation = await Conversation.findByIdAndUpdate(
      conversationId,
      { [resetField]: 0 },
      { new: true }
    );

    await Message.updateMany(
      { conversationId, receiverId: user.userId, readAt: null },
      { readAt: new Date() }
    );

    return res.status(200).json({
      message: 'Conversation marked as read.',
      conversation: await buildConversationView(updatedConversation, user.userId)
    });
  } catch (error) {
    console.error('Mark Conversation Read Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const user = req.user;

    if (user.role !== 'Customer' && user.role !== 'Owner') {
      return res.status(200).json({ unreadCount: 0 });
    }

    const field = user.role === 'Customer' ? 'userUnread' : 'ownerUnread';
    const conversations = await Conversation.find(visibleConversationQuery(user)).select(field);
    const unreadCount = conversations.reduce((total, item) => total + (item[field] || 0), 0);

    return res.status(200).json({ unreadCount });
  } catch (error) {
    console.error('Get Unread Count Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

// "Delete Chat" is a per-user hide: the thread leaves only this participant's
// Inbox (and their unread count), while the conversation, its messages and the
// other participant's Inbox are left untouched for the retention window.
export const deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const user = req.user;

    const { conversation, status, message } = await loadParticipantConversation(conversationId, user.userId);
    if (status) return res.status(status).json({ message });

    const { hiddenAt, unread } = sideFields(conversation, user.userId);

    const updatedConversation = await Conversation.findByIdAndUpdate(
      conversationId,
      { [hiddenAt]: new Date(), [unread]: 0 },
      { new: true }
    );

    return res.status(200).json({
      message: 'Chat removed from your inbox.',
      conversation: await buildConversationView(updatedConversation, user.userId)
    });
  } catch (error) {
    console.error('Delete Conversation Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

// A participant can only report the other participant of their own thread. The
// reported user is derived from the conversation document, never from the body.
export const reportConversationParticipant = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const user = req.user;
    const { reason, description } = req.body || {};

    if (typeof reason !== 'string' || !REPORT_REASONS.includes(reason)) {
      return res.status(400).json({ message: 'Please choose a valid reason for the report.' });
    }

    const details = typeof description === 'string' ? description.trim() : '';
    if (details.length > MAX_REPORT_DESCRIPTION_LENGTH) {
      return res.status(400).json({
        message: `Description must be ${MAX_REPORT_DESCRIPTION_LENGTH} characters or less.`
      });
    }

    const { conversation, status, message } = await loadParticipantConversation(conversationId, user.userId);
    if (status) return res.status(status).json({ message });

    const { otherId } = sideFields(conversation, user.userId);
    const reportedId = conversation[otherId];

    if (!reportedId || reportedId === user.userId) {
      return res.status(400).json({ message: 'You cannot report yourself.' });
    }

    const windowStart = new Date(Date.now() - REPORT_DUPLICATE_WINDOW_MS);
    const existing = await Report.findOne({
      reporterId: user.userId,
      reportedId,
      conversationId,
      reason,
      createdAt: { $gte: windowStart }
    });

    if (existing) {
      return res.status(409).json({
        message: 'You already reported this user for this reason in the last 24 hours.'
      });
    }

    // The conversation and its messages are deliberately left in place: a report
    // keeps the evidence available until the normal retention cleanup runs.
    const report = await Report.create({
      _id: generateId('r'),
      reporterId: user.userId,
      reportedId,
      targetType: 'Chat',
      conversationId,
      propertyId: conversation.propertyId || null,
      reason,
      description: details
    });

    return res.status(201).json({ message: 'Report submitted. Our team will review it.', data: report });
  } catch (error) {
    console.error('Report Conversation Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};
