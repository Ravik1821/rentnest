import mongoose from 'mongoose';

// A review is an opinion left by a signed-in user about a property. No booking
// record is required: RentNest has no completed-booking state, so any
// authenticated user can share their experience with a listing.
export const VALID_RATINGS = [1, 2, 3, 4, 5];
// Matches the report-description / admin-note convention (1000 characters).
export const MAX_REVIEW_LENGTH = 1000;

// Lightweight moderation signals. A flag never removes anything on its own: it
// only marks the review so an admin can inspect it and decide.
export const REVIEW_FLAGS = [
  'Repeated reports',   // several users reported the same review
  'Repeated text',      // the same reviewer reused an identical comment elsewhere
  'Burst submissions'   // unusually many reviews from one user in a short window
];

const reviewSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  propertyId: { type: String, required: true, index: true },
  rating: { type: Number, required: true, enum: VALID_RATINGS },
  comment: { type: String, required: true, trim: true, maxlength: MAX_REVIEW_LENGTH },
  // Admin-facing signals. A flagged review stays visible until an admin acts.
  flags: [{ type: String, enum: REVIEW_FLAGS }],
  flagCount: { type: Number, default: 0 }
}, { timestamps: true, _id: 'String' });

// Database-level guarantee of "one review per user per property": two parallel
// requests cannot create a second review even if both pass the controller check.
reviewSchema.index({ userId: 1, propertyId: 1 }, { unique: true });
// Listing reads (newest first) and the duplicate-text heuristic.
reviewSchema.index({ propertyId: 1, createdAt: -1 });

const Review = mongoose.model('Review', reviewSchema);

export default Review;
