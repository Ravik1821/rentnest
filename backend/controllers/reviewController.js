import Review from '../models/Review.js';
import Property from '../models/Property.js';
import User from '../models/User.js';
import Report, { REPORT_REASONS } from '../models/Report.js';
import {
  attachRatingSummaries,
  buildPublicReviewView,
  evaluateReviewFlags,
  getRatingSummary,
  validateReviewInput
} from '../services/reviewService.js';

const MAX_REPORT_DESCRIPTION_LENGTH = 1000;
// A reporter cannot spam the same review for the same reason.
const REPORT_DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

const isDuplicateKeyError = (error) => error?.code === 11000 || error?.code === 11001;

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

const loadUserMap = async (reviews) => {
  const userIds = [...new Set(reviews.map(review => review.userId).filter(Boolean))];
  const users = await User.find({ userId: { $in: userIds } });
  return new Map(users.map(user => [user.userId, user]));
};

// Loads a review without revealing whether it exists to somebody who does not
// own it: the response is identical for "missing" and "not yours".
const loadOwnReview = async (reviewId, userId) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    return { status: 404, message: 'Review not found.' };
  }
  if (review.userId !== userId) {
    return { status: 403, message: 'You can only change your own review.' };
  }
  return { review };
};

// GET /api/properties/:id/reviews
// Public listing of a property's reviews with the average rating. Authentication
// is optional: a signed-in visitor also receives their own review flagged with
// isMine, a guest simply gets the public list.
export const getPropertyReviews = async (req, res) => {
  try {
    const { id } = req.params;

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const reviews = await Review.find({ propertyId: id }).sort({ createdAt: -1 });
    const userMap = await loadUserMap(reviews);
    const viewerId = req.user?.userId || null;

    const { totalReviews, averageRating } = await getRatingSummary(id);

    return res.status(200).json({
      propertyId: id,
      totalReviews,
      averageRating,
      reviews: reviews.map(review => buildPublicReviewView(review, { userMap, viewerId }))
    });
  } catch (error) {
    console.error('Get Property Reviews Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

// POST /api/properties/:id/reviews
// No booking is required: any authenticated user can review a property they have
// personally seen. The reviewer identity always comes from the token.
export const createReview = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const { rating, comment } = req.body || {};

    const validated = validateReviewInput({ rating, comment });
    if (validated.error) {
      return res.status(400).json({ message: validated.error });
    }

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    if (property.ownerId === user.userId) {
      return res.status(403).json({ message: 'You cannot review your own listing.' });
    }

    const existing = await Review.findOne({ userId: user.userId, propertyId: id });
    if (existing) {
      return res.status(409).json({
        message: 'You have already reviewed this property. You can edit your existing review.'
      });
    }

    let review;
    try {
      review = await Review.create({
        _id: generateId('rv'),
        userId: user.userId,
        propertyId: id,
        rating: validated.rating,
        comment: validated.comment
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        // The unique (userId, propertyId) index caught a concurrent submission.
        return res.status(409).json({
          message: 'You have already reviewed this property. You can edit your existing review.'
        });
      }
      throw error;
    }

    // A review that is only just submitted can still be flagged (burst spam);
    // a flag never removes anything, it only marks the review for an admin.
    await evaluateReviewFlags(review);

    const userMap = await loadUserMap([review]);
    const summary = await getRatingSummary(id);

    return res.status(201).json({
      message: 'Review published. Thank you for sharing your experience!',
      review: buildPublicReviewView(review, { userMap, viewerId: user.userId }),
      ...summary
    });
  } catch (error) {
    console.error('Create Review Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

// PUT /api/reviews/:reviewId - owner only. Updates in place, so the single
// review per user per property is preserved and updatedAt moves forward.
export const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const user = req.user;
    const { rating, comment } = req.body || {};

    const { review, status, message } = await loadOwnReview(reviewId, user.userId);
    if (status) return res.status(status).json({ message });

    const validated = validateReviewInput({ rating, comment });
    if (validated.error) {
      return res.status(400).json({ message: validated.error });
    }

    review.rating = validated.rating;
    review.comment = validated.comment;
    await review.save();

    await evaluateReviewFlags(review);

    const userMap = await loadUserMap([review]);
    const summary = await getRatingSummary(review.propertyId);

    return res.status(200).json({
      message: 'Review updated.',
      review: buildPublicReviewView(review, { userMap, viewerId: user.userId }),
      ...summary
    });
  } catch (error) {
    console.error('Update Review Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

// DELETE /api/reviews/:reviewId - owner only. The reports raised against this
// review are removed with it: there is nothing left for an admin to moderate.
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const user = req.user;

    const { review, status, message } = await loadOwnReview(reviewId, user.userId);
    if (status) return res.status(status).json({ message });

    const propertyId = review.propertyId;
    await Review.deleteOne({ _id: reviewId });
    await Report.deleteMany({ targetType: 'Review', reviewId });

    const summary = await getRatingSummary(propertyId);

    return res.status(200).json({
      message: 'Review deleted.',
      ...summary
    });
  } catch (error) {
    console.error('Delete Review Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

// POST /api/reviews/:reviewId/report - reports someone else's review. The
// reported reviewer is taken from the review, never from the request body.
export const reportReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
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

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    if (review.userId === user.userId) {
      return res.status(400).json({ message: 'You cannot report your own review.' });
    }

    const windowStart = new Date(Date.now() - REPORT_DUPLICATE_WINDOW_MS);
    const existing = await Report.findOne({
      reporterId: user.userId,
      targetType: 'Review',
      reviewId,
      reason,
      createdAt: { $gte: windowStart }
    });

    if (existing) {
      return res.status(409).json({
        message: 'You already reported this review for this reason in the last 24 hours.'
      });
    }

    // The review itself is never modified here: the report just gives an admin
    // something to look at.
    const report = await Report.create({
      _id: generateId('r'),
      reporterId: user.userId,
      reportedId: review.userId,
      targetType: 'Review',
      reviewId: review._id,
      propertyId: review.propertyId,
      reason,
      description: details
    });

    // Several reports on one review raise a "Repeated reports" flag for the
    // admin; the review stays visible until a moderator removes it.
    const signals = await evaluateReviewFlags(review);

    return res.status(201).json({
      message: 'Report submitted. Our team will review it.',
      data: { _id: report._id, status: report.status, createdAt: report.createdAt },
      signals
    });
  } catch (error) {
    console.error('Report Review Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};
