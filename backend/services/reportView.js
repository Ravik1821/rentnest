import User from '../models/User.js';
import Property from '../models/Property.js';
import Review from '../models/Review.js';

// Builds the API payloads for reports. Both the reporter-facing endpoints and the
// admin endpoints share these helpers so a single sanitization rule applies:
// only name/role are ever exposed to a reporter, and the internal admin note is
// never part of a reporter payload.
const publicUser = (user) => (user
  ? { userId: user.userId, name: user.name, role: user.role }
  : null);

// Admin-only view of a participant. Admins already see full user records through
// GET /api/admin/users; only the password is withheld here.
const adminUser = (user) => (user
  ? { userId: user.userId, name: user.name, role: user.role, email: user.email, phone: user.phone }
  : null);

export const publicProperty = (property) => (property
  ? {
      _id: property._id,
      title: property.title,
      city: property.city,
      rent: property.rent
    }
  : null);

// The reported review is evidence an admin needs; a reporter has just read it
// themselves, so the same trimmed view is fine for both audiences.
const reportedReview = (review, { includeAdminFields = false, author } = {}) => (review
  ? {
      _id: review._id,
      propertyId: review.propertyId,
      rating: review.rating,
      comment: review.comment,
      author: author ? { ...publicUser(author), ...(includeAdminFields ? { email: author.email, phone: author.phone } : {}) } : null,
      flags: includeAdminFields ? (review.flags || []) : undefined,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt
    }
  : null);

export const buildReportView = (report, { users, property, review, includeAdminFields = false } = {}) => {
  const userById = users?.get(report.reporterId);
  const reportedById = users?.get(report.reportedId);
  const asUser = includeAdminFields ? adminUser : publicUser;
  const isReviewReport = report.targetType === 'Review';

  const view = {
    _id: report._id,
    reporterId: report.reporterId,
    reporter: asUser(userById),
    reportedId: report.reportedId,
    reportedUser: asUser(reportedById),
    targetType: isReviewReport ? 'Review' : 'Chat',
    // Chat reports keep their conversation reference, review reports their
    // review reference; the unused one is always null.
    conversationId: isReviewReport ? null : report.conversationId,
    reviewId: isReviewReport ? report.reviewId : null,
    propertyId: report.propertyId || null,
    property: property ? publicProperty(property) : null,
    reason: report.reason,
    description: report.description || '',
    status: report.status,
    resolutionMessage: report.resolutionMessage || '',
    createdAt: report.createdAt,
    updatedAt: report.updatedAt
  };

  if (isReviewReport) {
    view.review = reportedReview(review, { includeAdminFields, author: reportedById });
  }

  if (includeAdminFields) {
    // Internal moderation note: admin eyes only.
    view.adminNote = report.adminNote || '';
  }

  return view;
};

// Resolves every participant, property and review referenced by a set of reports
// in a fixed number of queries.
export const loadReportContext = async (reports) => {
  const userIds = [...new Set(reports.flatMap(r => [r.reporterId, r.reportedId]).filter(Boolean))];
  const propertyIds = [...new Set(reports.map(r => r.propertyId).filter(Boolean))];
  const reviewIds = [...new Set(reports.filter(r => r.targetType === 'Review').map(r => r.reviewId).filter(Boolean))];

  const [users, properties, reviews] = await Promise.all([
    User.find({ userId: { $in: userIds } }),
    Property.find({ _id: { $in: propertyIds } }),
    Review.find({ _id: { $in: reviewIds } })
  ]);

  return {
    users: new Map(users.map(u => [u.userId, u])),
    properties: new Map(properties.map(p => [p._id, p])),
    reviews: new Map(reviews.map(r => [r._id, r]))
  };
};
