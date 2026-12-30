import User from '../models/User.js';
import Property from '../models/Property.js';
import Booking from '../models/Booking.js';
import Favorite from '../models/Favorite.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Report, { REPORT_STATUSES, REPORT_TARGETS } from '../models/Report.js';
import Review from '../models/Review.js';
import { buildReportView, loadReportContext } from '../services/reportView.js';
import { buildAdminReviewView } from '../services/reviewService.js';
import { deleteImageFromGridFS } from '../services/imageStorage.js';
import {
  deleteConversationsForProperties,
  deleteConversationsForUser
} from '../services/chatCleanup.js';

// Reviews belong to a property and a reviewer, so they are cleaned up with
// whichever of the two is removed, exactly like bookings and favorites.
const deleteReviewsForProperty = async (propertyId) => {
  const reviews = await Review.find({ propertyId }).select('_id').lean();
  const reviewIds = reviews.map(review => review._id);

  if (reviewIds.length) {
    await Report.deleteMany({ targetType: 'Review', reviewId: { $in: reviewIds } });
  }

  await Review.deleteMany({ propertyId });
};

const deleteReviewsForUser = async (userId) => {
  const reviews = await Review.find({ userId }).select('_id').lean();
  const reviewIds = reviews.map(review => review._id);

  if (reviewIds.length) {
    // Reports filed against the removed reviews, plus this user's own reports.
    await Report.deleteMany({ targetType: 'Review', reviewId: { $in: reviewIds } });
  }

  await Report.deleteMany({ reporterId: userId, targetType: 'Review' });
  await Review.deleteMany({ userId });
};

export const getAdminStats = async (req, res) => {
  try {
    const totalUsers = await User.find();
    const totalProperties = await Property.find();
    const totalBookings = await Booking.find();
    const totalReviews = await Review.countDocuments();

    return res.status(200).json({
      usersCount: totalUsers.length,
      propertiesCount: totalProperties.length,
      bookingsCount: totalBookings.length,
      reviewsCount: totalReviews
    });
  } catch (error) {
    console.error("Get Admin Stats Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find();
    const sanitizedUsers = users.map(u => {
      const { password, ...rest } = u.toObject();
      return rest;
    });
    return res.status(200).json(sanitizedUsers);
  } catch (error) {
    console.error("Admin Get All Users Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (user.role === 'Admin') {
      return res.status(400).json({ message: "Cannot delete an administrator account." });
    }

    const targetUserId = user.userId;

    // Cascade delete the properties this user actually owns. The lookup is based on
    // the real ownership relationship (Property.ownerId), not on the role label, so
    // an account that owns listings is always cleaned up. Properties are removed
    // BEFORE the user document so a failure here cannot leave orphaned properties
    // behind a deleted user.
    const ownedProperties = await Property.find({ ownerId: targetUserId });
    for (const prop of ownedProperties) {
      const imageIds = prop.images || [];
      await Promise.all(imageIds.map(imgId => deleteImageFromGridFS(imgId))).catch(() => {});
      await Property.findByIdAndDelete(prop._id);
      await Booking.deleteMany({ propertyId: prop._id });
      await Favorite.deleteMany({ propertyId: prop._id });
      await deleteReviewsForProperty(prop._id);
      await deleteConversationsForProperties(prop._id);
    }

    await User.findByIdAndDelete(id);

    // Bookings/favorites are removed by the actual foreign key (Booking.customerId,
    // Favorite.userId) rather than by the role label, so an account is cleaned up
    // even when its role value is missing, mis-cased or otherwise unexpected.
    await Booking.deleteMany({ customerId: targetUserId });
    await Favorite.deleteMany({ userId: targetUserId });
    await deleteReviewsForUser(targetUserId);

    // Removes the user's conversations/messages as customer or as owner.
    await deleteConversationsForUser(targetUserId);

    return res.status(200).json({ message: "User and all associated listings/records deleted successfully." });
  } catch (error) {
    console.error("Admin Delete User Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAllPropertiesAdmin = async (req, res) => {
  try {
    const properties = await Property.find();
    const populated = await Promise.all(
      properties.map(async (prop) => {
        const owner = await User.findOne({ userId: prop.ownerId });
        const obj = prop.toObject();
        return {
          ...obj,
          images: (obj.images || []).map(id => `/api/images/${id}`),
          ownerName: owner ? owner.name : "Unknown Owner",
          ownerEmail: owner ? owner.email : "N/A"
        };
      })
    );

    return res.status(200).json(populated);
  } catch (error) {
    console.error("Admin Get All Properties Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const approveProperty = async (req, res) => {
  try {
    const { id } = req.params;

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    await Property.findByIdAndUpdate(id, {
      status: 'Available',
      rejectionMessage: ''
    });

    const updatedProperty = await Property.findById(id);

    return res.status(200).json({
      message: "Property has been approved successfully!",
      property: updatedProperty
    });
  } catch (error) {
    console.error("Admin Approve Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const rejectProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionMessage } = req.body;

    if (rejectionMessage && typeof rejectionMessage !== 'string') {
      return res.status(400).json({ message: "Rejection message must be a string." });
    }

    if (rejectionMessage && rejectionMessage.length > 1000) {
      return res.status(400).json({ message: "Rejection message must be 1000 characters or less." });
    }

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    await Property.findByIdAndUpdate(id, {
      status: 'Rejected',
      rejectionMessage: rejectionMessage || ''
    });

    const updatedProperty = await Property.findById(id);

    return res.status(200).json({
      message: "Property has been rejected.",
      property: updatedProperty
    });
  } catch (error) {
    console.error("Admin Reject Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const deletePropertyAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    await Property.findByIdAndDelete(id);
    await Booking.deleteMany({ propertyId: id });
    await Favorite.deleteMany({ propertyId: id });
    await deleteReviewsForProperty(id);
    await deleteConversationsForProperties(id);

    return res.status(200).json({ message: "Listing deleted successfully by administrator." });
  } catch (error) {
    console.error("Admin Delete Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const unlockUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (user.role === 'Admin') {
      return res.status(400).json({ message: "Admin accounts are not subject to login lockout." });
    }

    await User.findByIdAndUpdate(id, {
      failedLoginAttempts: 0,
      loginBlockedUntil: null
    });

    return res.status(200).json({ message: "User unlocked successfully." });
  } catch (error) {
    console.error("Admin Unlock User Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const cleanupOrphanProperties = async (req, res) => {
  try {
    const properties = await Property.find();
    const existingUserIds = new Set((await User.find()).map(u => u.userId));

    let orphanCount = 0;
    let imagesDeleted = 0;
    let bookingsDeleted = 0;
    let favoritesDeleted = 0;

    for (const prop of properties) {
      if (!existingUserIds.has(prop.ownerId)) {
        const imageIds = prop.images || [];
        await Promise.all(imageIds.map(imgId => deleteImageFromGridFS(imgId))).catch(() => {});
        imagesDeleted += imageIds.length;

        await Booking.deleteMany({ propertyId: prop._id });
        await Favorite.deleteMany({ propertyId: prop._id });
        await deleteReviewsForProperty(prop._id);
        await deleteConversationsForProperties(prop._id);

        await Property.findByIdAndDelete(prop._id);
        orphanCount++;
      }
    }

    return res.status(200).json({
      orphanPropertiesFound: orphanCount,
      propertiesDeleted: orphanCount,
      imagesDeleted,
      message: "Orphan property cleanup completed."
    });
  } catch (error) {
    console.error("Cleanup Orphan Properties Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Moderation reports raised from inside a chat thread. Only administrators reach
// these handlers; the reported conversation/messages are never modified here.
// Moderation reports raised from inside a chat thread. Only administrators reach
// these handlers; the reported conversation/messages are never modified here.
export const getReports = async (req, res) => {
  try {
    const { status, targetType } = req.query;
    const query = {
      ...(status ? { status } : {}),
      // Optional filter so the admin screen can show chat reports and review
      // reports side by side. Without it every report is returned.
      ...(REPORT_TARGETS.includes(targetType) ? { targetType } : {})
    };

    const reports = await Report.find(query).sort({ createdAt: -1 });
    const { users, properties, reviews } = await loadReportContext(reports);

    const payload = reports.map(report => buildReportView(report, {
      users,
      property: properties.get(report.propertyId),
      review: reviews.get(report.reviewId),
      includeAdminFields: true
    }));

    return res.status(200).json(payload);
  } catch (error) {
    console.error("Admin Get Reports Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Full moderation view of a single report, including the reported conversation.
// The conversation is loaded read-only: admins can inspect the evidence but the
// API deliberately offers no way to send, edit or delete a message from here.
export const getReportById = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    const { users, properties, reviews } = await loadReportContext([report]);

    const reportView = buildReportView(report, {
      users,
      property: properties.get(report.propertyId),
      review: reviews.get(report.reviewId),
      includeAdminFields: true
    });

    // Review reports are inspected against the review itself; chat reports keep
    // the historical conversation evidence, loaded read-only.
    if (report.targetType === 'Review') {
      const review = reviews.get(report.reviewId);

      return res.status(200).json({
        report: reportView,
        evidence: review
          ? { available: true, type: 'review', review }
          : { available: false, type: 'review', review: null }
      });
    }

    const conversation = await Conversation.findById(report.conversationId);
    const messages = conversation
      ? await Message.find({ conversationId: report.conversationId }).sort({ createdAt: 1 })
      : [];

    return res.status(200).json({
      report: reportView,
      // Evidence can be gone for reports closed long before the thread expired,
      // so the client can tell "no messages yet" apart from "already purged".
      evidence: conversation
        ? {
            available: true,
            type: 'chat',
            conversation: {
              _id: conversation._id,
              userId: conversation.userId,
              ownerId: conversation.ownerId,
              propertyId: conversation.propertyId,
              lastMessageAt: conversation.lastMessageAt,
              createdAt: conversation.createdAt
            },
            messages
          }
        : { available: false, type: 'chat', conversation: null, messages: [] }
    });
  } catch (error) {
    console.error("Admin Get Report By Id Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const MAX_ADMIN_NOTE_LENGTH = 1000;

export const updateReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote, resolutionMessage } = req.body || {};

    if (!REPORT_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid report status.' });
    }

    const updates = { status };

    // The internal note stays admin-only; the resolution message is the part the
    // reporter is allowed to read back in "My Reports".
    if (typeof adminNote === 'string') {
      const note = adminNote.trim();
      if (note.length > MAX_ADMIN_NOTE_LENGTH) {
        return res.status(400).json({ message: `Admin note must be ${MAX_ADMIN_NOTE_LENGTH} characters or less.` });
      }
      updates.adminNote = note;
    }

    if (typeof resolutionMessage === 'string') {
      const message = resolutionMessage.trim();
      if (message.length > MAX_ADMIN_NOTE_LENGTH) {
        return res.status(400).json({ message: `Resolution message must be ${MAX_ADMIN_NOTE_LENGTH} characters or less.` });
      }
      updates.resolutionMessage = message;
    }

    const report = await Report.findByIdAndUpdate(id, updates, { new: true });
    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    const { users, properties, reviews } = await loadReportContext([report]);

    return res.status(200).json({
      message: "Report updated.",
      data: buildReportView(report, {
        users,
        property: properties.get(report.propertyId),
        review: reviews.get(report.reviewId),
        includeAdminFields: true
      })
    });
  } catch (error) {
    console.error("Admin Update Report Status Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Review moderation. Flags are only hints: a flagged review is never removed
// automatically, an admin inspects it here and decides.
export const getAdminReviews = async (req, res) => {
  try {
    const { propertyId, userId, flagged, reportedOnly } = req.query;

    const query = {
      ...(propertyId ? { propertyId } : {}),
      ...(userId ? { userId } : {}),
      ...(flagged === 'true' ? { flagCount: { $gt: 0 } } : {})
    };

    let reviews = await Review.find(query).sort({ createdAt: -1 });

    // Reports raised against reviews, counted per review for the moderation list.
    const reviewReports = await Report.find({ targetType: 'Review' }).select('reviewId status').lean();
    const reportCounts = new Map();
    reviewReports.forEach(report => {
      reportCounts.set(report.reviewId, (reportCounts.get(report.reviewId) || 0) + 1);
    });

    if (reportedOnly === 'true') {
      reviews = reviews.filter(review => reportCounts.has(review._id));
    }

    const [users, properties] = await Promise.all([
      User.find({ userId: { $in: [...new Set(reviews.map(review => review.userId))] } }),
      Property.find({ _id: { $in: [...new Set(reviews.map(review => review.propertyId))] } })
    ]);

    const userMap = new Map(users.map(user => [user.userId, user]));
    const propertyMap = new Map(properties.map(property => [property._id, property]));

    return res.status(200).json(
      reviews.map(review => buildAdminReviewView(review, { userMap, propertyMap, reportCounts }))
    );
  } catch (error) {
    console.error("Admin Get Reviews Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Admin removal of an inappropriate review. Follows the application's existing
// hard-delete convention (like listings and accounts) and takes the reports
// raised against the review with it.
export const deleteReviewAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: "Review not found." });
    }

    await Review.deleteOne({ _id: id });
    await Report.deleteMany({ targetType: 'Review', reviewId: id });

    return res.status(200).json({ message: "Review removed by administrator." });
  } catch (error) {
    console.error("Admin Delete Review Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
