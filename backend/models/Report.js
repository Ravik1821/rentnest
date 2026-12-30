import mongoose from 'mongoose';

export const REPORT_REASONS = [
  'Abusive or offensive language',
  'Harassment',
  'Scam/Fraud/Suspicious behavior',
  'Spam',
  'Inappropriate content',
  'Other'
];

export const REPORT_STATUSES = ['Pending', 'Under Review', 'Resolved', 'Dismissed'];

// A report keeps the conversation alive for moderation while it is unresolved.
// Once a report is Resolved/Dismissed the thread follows the normal chat
// retention rules again.
export const OPEN_REPORT_STATUSES = ['Pending', 'Under Review'];

// Moderation reports. The same record backs a report raised from a chat thread
// and a report raised against a review, so both share one reason list, one
// status workflow and one admin moderation screen. `targetType` decides which
// reference is required: chat reports keep the historical behaviour
// (conversationId set, no reviewId), review reports set reviewId instead.
export const REPORT_TARGETS = ['Chat', 'Review'];

// Moderation reports are kept in their own collection (never embedded in
// User/Conversation/Review) so the reported content stays untouched and can be
// reviewed by an admin.
const reportSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  reporterId: { type: String, required: true, index: true },
  reportedId: { type: String, required: true, index: true },
  targetType: { type: String, enum: REPORT_TARGETS, default: 'Chat', index: true },
  conversationId: { type: String, default: null, index: true },
  reviewId: { type: String, default: null, index: true },
  propertyId: { type: String, default: null },
  reason: { type: String, required: true, enum: REPORT_REASONS },
  description: { type: String, default: '' },
  status: { type: String, enum: REPORT_STATUSES, default: 'Pending', index: true },
  // Internal moderation note: never sent to the reporter.
  adminNote: { type: String, default: '' },
  // Message shown to the reporter when the report is closed out.
  resolutionMessage: { type: String, default: '' }
}, { timestamps: true, _id: 'String' });

// Exactly one target reference, matching targetType.
reportSchema.pre('validate', function (next) {
  if (this.targetType === 'Review') {
    if (!this.reviewId) {
      return next(new Error('reviewId is required for a review report.'));
    }
    this.conversationId = null;
  } else if (!this.conversationId) {
    return next(new Error('conversationId is required for a chat report.'));
  }

  next();
});

reportSchema.index({ reportedId: 1, createdAt: -1 });
reportSchema.index({ status: 1, createdAt: -1 });
// Backs the "reported reviews" lookup in the admin reviews tab.
reportSchema.index({ targetType: 1, reviewId: 1, createdAt: -1 });
// Same reporter + same review + same reason cannot pile up reports.
reportSchema.index({ reporterId: 1, targetType: 1, reviewId: 1, reason: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
