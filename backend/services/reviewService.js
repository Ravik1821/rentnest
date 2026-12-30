import Review, { MAX_REVIEW_LENGTH, VALID_RATINGS } from '../models/Review.js';
import Report from '../models/Report.js';

const DUPLICATE_REPORT_THRESHOLD = 2;
const DUPLICATE_TEXT_WINDOW_DAYS = 30;
const BURST_SUBMISSION_THRESHOLD = 5;
const BURST_SUBMISSION_WINDOW_MS = 60 * 60 * 1000;

const normalizeText = (value) => (value || '').toLowerCase().replace(/\s+/g, ' ').trim();

// Rejects anything the schema would not accept, with the same messaging style
// used by the chat and report endpoints. Returns null when the input is valid.
export const validateReviewInput = ({ rating, comment }) => {
  const numericRating = typeof rating === 'string' && rating.trim() !== '' ? Number(rating) : rating;

  if (numericRating === undefined || numericRating === null || numericRating === '') {
    return { error: 'Please choose a star rating between 1 and 5.' };
  }

  if (!Number.isInteger(numericRating) || !VALID_RATINGS.includes(numericRating)) {
    return { error: 'Rating must be a whole number between 1 and 5.' };
  }

  if (typeof comment !== 'string') {
    return { error: 'Please write your review.' };
  }

  const trimmed = comment.trim();

  if (!trimmed) {
    return { error: 'Your review cannot be empty.' };
  }

  if (trimmed.length > MAX_REVIEW_LENGTH) {
    return { error: `Review must be ${MAX_REVIEW_LENGTH} characters or less.` };
  }

  return { rating: numericRating, comment: trimmed };
};

// Public payload. Reviews are visible to guests, so only the author's display
// name is ever returned - never their userId, email or phone.
export const buildPublicReviewView = (review, { userMap, viewerId } = {}) => {
  const author = userMap?.get(review.userId);

  return {
    _id: review._id,
    propertyId: review.propertyId,
    rating: review.rating,
    comment: review.comment,
    author: { name: author?.name || 'RentNest user' },
    isMine: !!viewerId && review.userId === viewerId,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt
  };
};

// Admin payload: admins already see full user records in the users table, and the
// moderation signals are only ever exposed here.
export const buildAdminReviewView = (review, { userMap, propertyMap, reportCounts } = {}) => {
  const author = userMap?.get(review.userId);
  const property = propertyMap?.get(review.propertyId);

  return {
    _id: review._id,
    userId: review.userId,
    propertyId: review.propertyId,
    rating: review.rating,
    comment: review.comment,
    reviewer: author
      ? { userId: author.userId, name: author.name, role: author.role, email: author.email, phone: author.phone }
      : { userId: review.userId, name: 'Deleted User' },
    property: property
      ? { _id: property._id, title: property.title, city: property.city, rent: property.rent }
      : { _id: review.propertyId, title: 'Property unavailable' },
    flags: review.flags || [],
    flagCount: review.flagCount || 0,
    reportCount: reportCounts?.get(review._id) || 0,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt
  };
};

// Average rating + review count for a set of properties, in a single query.
// The average is rounded to one decimal (5+4+5+3+4 = 21/5 = 4.2).
export const getRatingSummaries = async (propertyIds) => {
  const ids = (propertyIds || []).filter(Boolean);
  const summaries = new Map();

  if (!ids.length) return summaries;

  const rows = await Review.aggregate([
    { $match: { propertyId: { $in: ids } } },
    { $group: { _id: '$propertyId', totalReviews: { $sum: 1 }, totalRating: { $sum: '$rating' } } }
  ]);

  ids.forEach(id => summaries.set(id, { totalReviews: 0, averageRating: null }));
  rows.forEach(row => {
    summaries.set(row._id, {
      totalReviews: row.totalReviews,
      averageRating: Math.round((row.totalRating / row.totalReviews) * 10) / 10
    });
  });

  return summaries;
};

export const getRatingSummary = async (propertyId) => {
  const summaries = await getRatingSummaries([propertyId]);
  return summaries.get(propertyId) || { totalReviews: 0, averageRating: null };
};

// Attaches { totalReviews, averageRating } to already-serialized properties.
export const attachRatingSummaries = async (properties) => {
  if (!properties.length) return properties;

  const summaries = await getRatingSummaries(properties.map(p => p._id));
  return properties.map(property => ({
    ...property,
    ratingSummary: summaries.get(property._id) || { totalReviews: 0, averageRating: null }
  }));
};

// Simple moderation signals. Nothing is ever removed automatically: the flags
// are stored on the review so the admin reviews tab can surface them and a
// moderator decides what happens.
export const evaluateReviewFlags = async (review) => {
  if (!review) return { flags: [], flagCount: 0 };

  const flags = [];

  const reportCount = await Report.countDocuments({
    targetType: 'Review',
    reviewId: review._id
  });

  if (reportCount >= DUPLICATE_REPORT_THRESHOLD) {
    flags.push('Repeated reports');
  }

  const windowStart = new Date(Date.now() - DUPLICATE_TEXT_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const duplicate = await Review.findOne({
    _id: { $ne: review._id },
    userId: review.userId,
    propertyId: { $ne: review.propertyId },
    createdAt: { $gte: windowStart }
  }).select('comment').lean();

  if (duplicate && normalizeText(duplicate.comment) === normalizeText(review.comment)) {
    flags.push('Repeated text');
  }

  const burstStart = new Date(Date.now() - BURST_SUBMISSION_WINDOW_MS);
  const recentCount = await Review.countDocuments({ userId: review.userId, createdAt: { $gte: burstStart } });
  if (recentCount >= BURST_SUBMISSION_THRESHOLD) {
    flags.push('Burst submissions');
  }

  const changed = flags.length !== (review.flags || []).length
    || flags.some(flag => !(review.flags || []).includes(flag));

  if (changed) {
    // timestamps:false keeps the author's updatedAt untouched when only the
    // moderation signals are recalculated.
    await Review.updateOne({ _id: review._id }, { $set: { flags, flagCount: flags.length } }, { timestamps: false });
    review.flags = flags;
    review.flagCount = flags.length;
  }

  return { flags, flagCount: flags.length, reportCount };
};
