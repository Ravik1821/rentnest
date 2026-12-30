import React, { useCallback, useEffect, useState } from 'react';
import { Star, ShieldAlert, X, Check, Flag, Trash2, Edit3, MessageSquare, RefreshCw } from 'lucide-react';
import reviewService from '../services/reviewService.js';

// Same reason list the backend accepts (models/Report.js), kept in sync with the
// chat report dialog in Inbox.jsx.
const REPORT_REASONS = [
  'Abusive or offensive language',
  'Harassment',
  'Scam/Fraud/Suspicious behavior',
  'Spam',
  'Inappropriate content',
  'Other'
];

const MAX_COMMENT_LENGTH = 1000;

const relativeTime = (value) => {
  if (!value) return '';

  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  if (weeks < 5) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;

  return new Date(value).toLocaleDateString();
};

const Stars = ({ value, size = 'h-4 w-4', showValue = false }) => (
  <span className="inline-flex items-center gap-0.5" title={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map(star => (
      <Star
        key={star}
        className={`${size} ${star <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
      />
    ))}
    {showValue && <span className="text-xs font-bold text-slate-600 ml-1">{value}.0</span>}
  </span>
);

// Reviews section of the property details page. A single form is shown for the
// whole section: writing, editing and deleting all go through the one review the
// current user is allowed to have for this property.
export default function PropertyReviews({ propertyId, user, ownerId, onRequireLogin }) {
  const [reviews, setReviews] = useState([]);
  const [totalReviews, setTotalReviews] = useState(0);
  const [averageRating, setAverageRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [success, setSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportedReviewIds, setReportedReviewIds] = useState([]);

  const myReview = reviews.find(review => review.isMine) || null;
  const isSignedIn = !!user;
  const isPropertyOwner = !!user && !!ownerId && user.userId === ownerId;

  const applySummary = (data) => {
    setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    setTotalReviews(typeof data.totalReviews === 'number' ? data.totalReviews : 0);
    setAverageRating(typeof data.averageRating === 'number' ? data.averageRating : null);
  };

  const loadReviews = useCallback(async () => {
    if (!propertyId) return;

    try {
      setLoading(true);
      setLoadError('');
      const data = await reviewService.getForProperty(propertyId);
      applySummary(data);
    } catch (err) {
      setLoadError(err.message || 'Could not load reviews.');
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    setShowForm(false);
    setEditingId(null);
    setComment('');
    setRating(5);
    setSuccess('');
    setActionError('');
    setReportedReviewIds([]);
    loadReviews();
  }, [propertyId, loadReviews]);

  // Keep the list in sync when the signed-in user changes (e.g. after login).
  useEffect(() => {
    if (propertyId) loadReviews();
  }, [user?.userId, propertyId, loadReviews]);

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setComment('');
    setRating(5);
    setHoverRating(0);
    setFormError('');
  };

  const openWriteForm = () => {
    if (!isSignedIn) {
      onRequireLogin?.();
      return;
    }
    setFormError('');
    setActionError('');
    setEditingId(null);
    setRating(5);
    setComment('');
    setShowForm(true);
  };

  const openEditForm = (review) => {
    setFormError('');
    setActionError('');
    setEditingId(review._id);
    setRating(review.rating);
    setComment(review.comment);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!comment.trim()) {
      setFormError('Your review cannot be empty.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const payload = { rating, comment: comment.trim() };
      if (editingId) {
        await reviewService.update(editingId, payload);
      } else {
        await reviewService.create(propertyId, payload);
      }

      // Refetch so the list, the count and the average all come from the server.
      await loadReviews();

      setSuccess(editingId ? 'Your review was updated.' : 'Thanks! Your review is now published.');
      resetForm();
    } catch (err) {
      setFormError(err.message || 'Could not save your review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    const targetId = deleteTarget._id;
    setDeleting(true);
    setActionError('');

    try {
      await reviewService.remove(targetId);
      setSuccess('Your review was deleted.');
      setDeleteTarget(null);
      if (editingId === targetId) resetForm();
      await loadReviews();
    } catch (err) {
      setActionError(err.message || 'Could not delete your review.');
    } finally {
      setDeleting(false);
    }
  };

  const openReportModal = (review) => {
    setReportTarget(review);
    setReportReason('');
    setReportDescription('');
    setReportError('');
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget || !reportReason || reporting) return;

    setReporting(true);
    setReportError('');

    try {
      await reviewService.report(reportTarget._id, {
        reason: reportReason,
        description: reportDescription.trim()
      });
      setReportedReviewIds(prev => [...prev, reportTarget._id]);
      setSuccess('Report submitted. Our team will review it.');
      setReportTarget(null);
    } catch (err) {
      setReportError(err.message || 'Your report could not be submitted. Please try again.');
    } finally {
      setReporting(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-5" id="reviews-section">
      {/* Header: average rating + review count */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-slate-800 text-base">Reviews</h2>

        {totalReviews > 0 ? (
          <div className="flex items-center gap-3" id="reviews-summary">
            <span className="text-2xl font-extrabold text-slate-800" id="reviews-average">
              {averageRating?.toFixed(1)}
            </span>
            <div>
              <Stars value={Math.round(averageRating || 0)} />
              <p className="text-xs text-slate-500 font-medium mt-0.5" id="reviews-count">
                Based on {totalReviews} review{totalReviews === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-xl flex items-start gap-2" id="reviews-success">
          <Check className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {actionError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3 rounded-xl flex items-start gap-2" id="reviews-action-error">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8" id="reviews-loading">
          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-orange-500"></div>
        </div>
      ) : loadError ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3 rounded-xl flex items-center justify-between gap-3" id="reviews-load-error">
          <span>{loadError}</span>
          <button
            onClick={loadReviews}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 border border-rose-200 bg-white px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-6" id="reviews-empty">
          <Star className="h-9 w-9 text-slate-300 mx-auto mb-2" />
          <h3 className="font-bold text-slate-700">No reviews yet</h3>
          <p className="text-xs text-slate-500 mt-1 font-medium">Be the first to share your experience.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map(review => (
            <article
              key={review._id}
              className={`border rounded-2xl p-4 ${review.isMine ? 'border-orange-100 bg-orange-50/40' : 'border-slate-100 bg-slate-50/40'}`}
              id={`review-item-${review._id}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                    {review.author?.name || 'RentNest user'}
                    {review.isMine && (
                      <span className="text-[10px] font-bold text-orange-600 bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded-full">
                        Your review
                      </span>
                    )}
                  </p>
                  <Stars value={review.rating} />
                </div>
                <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap" title={new Date(review.createdAt).toLocaleString()}>
                  {relativeTime(review.createdAt)}
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words mt-2.5">
                {review.comment}
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-3">
                {review.isMine ? (
                  <>
                    <button
                      onClick={() => openEditForm(review)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 border border-slate-200 bg-white px-3 py-1.5 rounded-lg hover:bg-slate-50 transition cursor-pointer"
                      id="edit-review-btn"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(review)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 border border-rose-100 bg-rose-50 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition cursor-pointer"
                      id="delete-review-btn"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </>
                ) : isSignedIn ? (
                  <button
                    onClick={() => openReportModal(review)}
                    disabled={reportedReviewIds.includes(review._id)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-orange-600 border border-slate-200 bg-white px-3 py-1.5 rounded-lg hover:bg-slate-50 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    id={`report-review-btn-${review._id}`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {reportedReviewIds.includes(review._id) ? 'Reported' : 'Report'}
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* One form per property: write, or edit the review that already exists */}
      {!showForm && !myReview && !isPropertyOwner && (
        isSignedIn ? (
          <button
            onClick={openWriteForm}
            className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-center space-x-2"
            id="write-review-btn"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Write a Review</span>
          </button>
        ) : (
          <button
            onClick={openWriteForm}
            className="w-full bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2.5 px-4 rounded-xl transition cursor-pointer text-sm text-center block border border-orange-100"
            id="signin-to-review-btn"
          >
            Sign In to Write a Review
          </button>
        )
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="border-t border-slate-100 pt-5 space-y-4" id="review-form">
          <h3 className="font-bold text-slate-800 text-sm">
            {editingId ? 'Edit your review' : 'Write a Review'}
          </h3>

          <div>
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Your Rating</span>
            <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  className="p-0.5 transition cursor-pointer"
                  aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                  id={`review-star-${star}`}
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= (hoverRating || rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-slate-500 ml-2" id="review-rating-value">
                {rating} / 5
              </span>
            </div>
          </div>

          <div className="flex flex-col space-y-1">
            <label htmlFor="review-comment-input" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Your Review
            </label>
            <textarea
              id="review-comment-input"
              rows={4}
              value={comment}
              maxLength={MAX_COMMENT_LENGTH}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you liked or what could be better..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition resize-none"
            />
            <p className="text-[10px] text-slate-400 font-medium text-right">{comment.length}/{MAX_COMMENT_LENGTH}</p>
          </div>

          {formError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-start gap-2" id="review-form-error">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={resetForm}
              disabled={submitting}
              className="w-1/2 border border-slate-200 text-slate-600 font-bold py-2.5 rounded-xl hover:bg-slate-50 transition cursor-pointer text-sm text-center disabled:opacity-50"
              id="review-cancel-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !comment.trim()}
              className="w-1/2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-sm text-center disabled:cursor-not-allowed"
              id="review-submit-btn"
            >
              {submitting ? (editingId ? 'Saving...' : 'Submitting...') : (editingId ? 'Save Changes' : 'Submit Review')}
            </button>
          </div>
        </form>
      )}

      {myReview && !showForm && !isPropertyOwner && (
        <button
          onClick={() => openEditForm(myReview)}
          className="w-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold py-2.5 px-4 rounded-xl transition cursor-pointer text-sm text-center"
          id="edit-review-inline-btn"
        >
          Edit your review
        </button>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center px-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            id="delete-review-modal"
          >
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-rose-500" />
              Delete your review?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              This permanently removes your review of this property. The rating and review count update right away.
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                id="cancel-delete-review-btn"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 text-white font-bold py-2.5 rounded-xl transition cursor-pointer disabled:cursor-not-allowed"
                id="confirm-delete-review-btn"
              >
                {deleting ? 'Deleting...' : 'Delete Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report a review written by somebody else */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center px-4"
          onClick={() => !reporting && setReportTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            id="report-review-modal"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Flag className="h-5 w-5 text-orange-500" />
                  Report Review
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  The review stays live until our team takes a look at it.
                </p>
              </div>
              <button
                onClick={() => setReportTarget(null)}
                disabled={reporting}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close report dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div>
                <label htmlFor="review-report-reason" className="block text-xs font-bold text-slate-600 mb-1.5">
                  Reason
                </label>
                <select
                  id="review-report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500"
                >
                  <option value="">Select a reason...</option>
                  {REPORT_REASONS.map(reason => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="review-report-description" className="block text-xs font-bold text-slate-600 mb-1.5">
                  Details <span className="font-medium text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="review-report-description"
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="Tell us what is wrong with this review..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 resize-none"
                />
              </div>

              {reportError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3 rounded-xl flex items-start gap-2" id="review-report-error">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{reportError}</span>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  disabled={reporting}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting || !reportReason}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-2.5 rounded-xl transition cursor-pointer disabled:cursor-not-allowed"
                  id="review-report-submit"
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
