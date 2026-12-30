import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  ownerId: { type: String, required: true, index: true },
  propertyId: { type: String, required: true, index: true },
  lastMessage: { type: String, default: '' },
  lastMessageAt: { type: Date, default: Date.now },
  userUnread: { type: Number, default: 0 },
  ownerUnread: { type: Number, default: 0 },
  // "Delete Chat" only hides a thread for the participant who asked for it. The
  // conversation and its messages stay in MongoDB for the other participant and
  // for the retention/moderation window; a null value means the side still sees
  // the thread in its Inbox.
  userHiddenAt: { type: Date, default: null },
  ownerHiddenAt: { type: Date, default: null }
}, { timestamps: true, _id: 'String' });

// A conversation is unique per Customer + Owner + Property, so the same owner
// can have separate threads for each of their listings.
conversationSchema.index({ userId: 1, ownerId: 1, propertyId: 1 }, { unique: true });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
