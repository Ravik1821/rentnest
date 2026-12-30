import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Report, { OPEN_REPORT_STATUSES } from '../models/Report.js';

// Chat retention: a conversation is removed once it has been inactive for
// RETENTION_MONTHS. Activity is measured with Conversation.lastMessageAt, so old
// messages inside an active conversation are never dropped.
export const RETENTION_MONTHS = 3;
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

const removeConversations = async (conversationIds) => {
  if (!conversationIds.length) return { conversations: 0, messages: 0 };

  const messagesResult = await Message.deleteMany({ conversationId: { $in: conversationIds } });
  const conversationsResult = await Conversation.deleteMany({ _id: { $in: conversationIds } });

  return {
    conversations: conversationsResult.deletedCount || 0,
    messages: messagesResult.deletedCount || 0
  };
};

// Conversations that a Pending/Under Review report points at are held back from
// retention cleanup, so a report under moderation can never reference evidence
// that has already been pruned. Once the report is Resolved or Dismissed the
// thread follows the normal retention rules again.
const excludeReportedEvidence = async (conversationIds) => {
  if (!conversationIds.length) return conversationIds;

  const openReports = await Report.find({
    conversationId: { $in: conversationIds },
    status: { $in: OPEN_REPORT_STATUSES }
  }).select('conversationId');

  if (!openReports.length) return conversationIds;

  const held = new Set(openReports.map(report => report.conversationId));
  return conversationIds.filter(id => !held.has(id));
};

export const cleanupInactiveConversations = async () => {
  try {
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - RETENTION_MONTHS);

    const inactiveConversations = await Conversation.find({
      lastMessageAt: { $lt: cutoff }
    }).select('_id');

    const eligible = await excludeReportedEvidence(inactiveConversations.map(conv => conv._id));
    const result = await removeConversations(eligible);
    const heldBack = inactiveConversations.length - eligible.length;

    if (result.conversations > 0 || heldBack > 0) {
      console.log(
        `[ChatCleanup] Removed ${result.conversations} inactive conversation(s) and ${result.messages} message(s) older than ${RETENTION_MONTHS} months.`
        + (heldBack > 0 ? ` Kept ${heldBack} conversation(s) held for unresolved reports.` : '')
      );
    }

    return { ...result, heldForReports: heldBack };
  } catch (error) {
    console.error('Chat Cleanup Error:', error);
    return { conversations: 0, messages: 0, heldForReports: 0 };
  }
};

export const startChatCleanupScheduler = () => {
  cleanupInactiveConversations();

  const timer = setInterval(() => {
    cleanupInactiveConversations();
  }, CLEANUP_INTERVAL_MS);

  // Do not keep the process alive just for the cleanup job.
  timer.unref?.();

  return timer;
};

export const deleteConversationsForProperties = async (propertyIds) => {
  const ids = (Array.isArray(propertyIds) ? propertyIds : [propertyIds]).filter(Boolean);
  if (!ids.length) return { conversations: 0, messages: 0 };

  try {
    const conversations = await Conversation.find({ propertyId: { $in: ids } }).select('_id');
    return await removeConversations(conversations.map(conv => conv._id));
  } catch (error) {
    console.error('Delete Conversations For Properties Error:', error);
    return { conversations: 0, messages: 0 };
  }
};

export const deleteConversationsForUser = async (userId) => {
  if (!userId) return { conversations: 0, messages: 0 };

  try {
    const conversations = await Conversation.find({
      $or: [{ userId }, { ownerId: userId }]
    }).select('_id');
    return await removeConversations(conversations.map(conv => conv._id));
  } catch (error) {
    console.error('Delete Conversations For User Error:', error);
    return { conversations: 0, messages: 0 };
  }
};
