import Property from '../models/Property.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Favorite from '../models/Favorite.js';
import Review from '../models/Review.js';
import Report from '../models/Report.js';
import { uploadImageToGridFS, deleteImageFromGridFS } from '../services/imageStorage.js';
import { deleteConversationsForProperties } from '../services/chatCleanup.js';
import { attachRatingSummaries } from '../services/reviewService.js';

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

const MIN_IMAGES = 3;
const MAX_IMAGES = 13;

const PROPERTY_TYPES = ['House', 'Flat', 'Apartment', 'PG', 'Hostel'];
const FURNISHED_STATES = ['Furnished', 'Semi-Furnished', 'Unfurnished'];
// The owner may only mark a listing as available or rented. 'Rejected' is set by
// the admin and a rejected listing can only be re-published through approval.
const OWNER_STATUSES = ['Available', 'Rented'];

// Fields an owner is allowed to change. Everything else (ownerId, _id, images,
// rejectionMessage, ...) is filtered out before the update is applied, so the
// request body can never reach fields it does not own.
const EDITABLE_FIELDS = [
  'title', 'description', 'type', 'rent', 'deposit', 'city', 'address',
  'bedrooms', 'bathrooms', 'furnished', 'contactNumber', 'status'
];

// Shared validation for the create and the update flow, so an edit can never
// store data that a new listing would have been rejected for. Returns the
// cleaned values, or an { error } describing the first problem found.
const validatePropertyFields = (body = {}) => {
  const values = {};
  const text = (key, label, { required = true, fallback = null } = {}) => {
    const raw = body[key];

    if ((raw === undefined || raw === null || raw === '') && !required) {
      if (fallback !== null) values[key] = fallback;
      return;
    }

    if (typeof raw !== 'string' && typeof raw !== 'number') {
      throw Object.assign(new Error(`${label} is required.`), { field: key });
    }

    const trimmed = String(raw).trim();

    if (!trimmed) {
      throw Object.assign(new Error(`${label} is required.`), { field: key });
    }

    values[key] = trimmed;
  };

  const number = (key, label) => {
    const raw = body[key];
    const parsed = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim());

    if (String(raw ?? '').trim() === '' || !Number.isFinite(parsed)) {
      throw Object.assign(new Error(`${label} must be a valid number.`), { field: key });
    }

    if (parsed < 0) {
      throw Object.assign(new Error(`${label} cannot be negative.`), { field: key });
    }

    values[key] = key === 'bedrooms' || key === 'bathrooms' ? Math.round(parsed) : parsed;
  };

  text('title', 'Property title');
  text('description', 'Description', { fallback: 'No description provided.' });
  text('city', 'City');
  text('address', 'Full address');
  text('contactNumber', 'Contact phone');

  const type = String(body.type ?? '').trim();
  if (!PROPERTY_TYPES.includes(type)) {
    throw Object.assign(new Error('Please choose a valid property type.'), { field: 'type' });
  }
  values.type = type;

  const furnished = String(body.furnished ?? '').trim();
  if (!FURNISHED_STATES.includes(furnished)) {
    throw Object.assign(new Error('Please choose a valid furnishing status.'), { field: 'furnished' });
  }
  values.furnished = furnished;

  number('rent', 'Rent');
  number('deposit', 'Deposit');
  number('bedrooms', 'Bedrooms');
  number('bathrooms', 'Bathrooms');

  // Status is optional on update: leaving it out keeps the current value.
  if (body.status !== undefined && body.status !== null && String(body.status).trim() !== '') {
    values.status = String(body.status).trim();
  }

  return values;
};

const buildImageUrl = (imageId) => `/api/images/${imageId}`;

const processPropertyImages = async (property) => {
  const obj = property.toObject ? property.toObject() : property;
  return {
    ...obj,
    images: (obj.images || []).map(buildImageUrl)
  };
};

// Public listing serializer. Contact information is private by default:
// the listing contact number and the owner's phone/email are never returned
// through public listing or detail endpoints.
const toPublicProperty = (property) => {
  const obj = property.toObject ? property.toObject() : property;
  const { contactNumber, ...publicFields } = obj;

  return {
    ...publicFields,
    images: (obj.images || []).map(buildImageUrl)
  };
};

export const addProperty = async (req, res) => {
  try {
    const files = req.files;
    const ownerId = req.user?.userId || req.body.ownerId;

    if (!ownerId) {
      return res.status(400).json({ message: "All required fields must be completed." });
    }

    if (!files || files.length < MIN_IMAGES) {
      return res.status(400).json({ message: `At least ${MIN_IMAGES} images are required.` });
    }

    let values;
    try {
      values = validatePropertyFields(req.body);
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message, field: validationError.field });
    }

    // New listings always start out available: the owner status radio only
    // decides later, and 'Rejected' is an admin-only state.
    if (!OWNER_STATUSES.includes(values.status)) {
      delete values.status;
    }

    const uploadedFileIds = [];
    try {
      for (const file of files) {
        const gridfsFile = await uploadImageToGridFS(file.buffer, file.originalname, file.mimetype);
        uploadedFileIds.push(gridfsFile._id.toString());
      }

      const newProperty = await Property.create({
        _id: generateId('p'),
        ownerId,
        ...values,
        images: uploadedFileIds,
        status: values.status || "Available"
      });

      const responseProperty = await processPropertyImages(newProperty);
      return res.status(201).json({
        message: "Property listing created successfully!",
        property: responseProperty
      });
    } catch (uploadError) {
      await Promise.all(uploadedFileIds.map(id => deleteImageFromGridFS(id))).catch(() => {});
      throw uploadError;
    }
  } catch (error) {
    console.error("Add Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAllProperties = async (req, res) => {
  try {
    const properties = await Property.find();
    const existingUserIds = new Set((await User.find()).map(u => u.userId));
    const validProperties = properties.filter(p => existingUserIds.has(p.ownerId));
    // Rating summary rides along so listing cards can show stars without an
    // extra request per property.
    return res.status(200).json(await attachRatingSummaries(validProperties.map(toPublicProperty)));
  } catch (error) {
    console.error("Get All Properties Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getSingleProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findOne({ _id: id });
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    const owner = await User.findOne({ userId: property.ownerId });
    if (!owner) {
      return res.status(404).json({ message: "Property not found." });
    }

    // Only the owner's name is public. Phone, email and the listing contact
    // number are intentionally omitted.
    const [publicProperty] = await attachRatingSummaries([toPublicProperty(property)]);

    return res.status(200).json({
      ...publicProperty,
      owner: { name: owner.name }
    });
  } catch (error) {
    console.error("Get Single Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Authenticated owner-management view used by PropertyForm while editing.
// Contact information is returned only to the property owner (or an admin).
export const getManagedProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findOne({ _id: id });
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    const isAdmin = req.user.role === 'Admin';
    if (!isAdmin && property.ownerId !== req.user.userId) {
      return res.status(403).json({ message: "You are not authorized to manage this property." });
    }

    return res.status(200).json(await processPropertyImages(property));
  } catch (error) {
    console.error("Get Managed Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const { removedImages, ...updateData } = req.body;
    const files = req.files;
    const requestingUserId = req.user?.userId;
    const requestingUserRole = req.user?.role;

    const property = await Property.findOne({ _id: id });
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    const isAdmin = requestingUserRole === 'Admin';
    if (!isAdmin && property.ownerId !== requestingUserId) {
      return res.status(403).json({ message: "You are not authorized to edit this property." });
    }

    // Ownership and identity are never editable, and the same is true for the
    // image list: images only change through removedImages + new uploads below.
    if (updateData._id !== undefined || updateData.ownerId !== undefined) {
      return res.status(400).json({ message: "A property's id and owner cannot be changed." });
    }

    let values;
    try {
      values = validatePropertyFields(updateData);
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message, field: validationError.field });
    }

    // Keep only the whitelisted, validated fields.
    const sanitized = {};
    EDITABLE_FIELDS.forEach((field) => {
      if (values[field] !== undefined) sanitized[field] = values[field];
    });

    // A rejected listing stays rejected until an admin approves it again, so an
    // owner edit can never change its status in either direction.
    if (sanitized.status !== undefined && !isAdmin && property.status === 'Rejected') {
      delete sanitized.status;
    } else if (sanitized.status !== undefined && !isAdmin && !OWNER_STATUSES.includes(sanitized.status)) {
      delete sanitized.status;
    }

    let removedImageIds = [];
    try {
      removedImageIds = removedImages ? JSON.parse(removedImages) : [];
    } catch {
      return res.status(400).json({ message: "Invalid removedImages format." });
    }

    if (!Array.isArray(removedImageIds)) {
      return res.status(400).json({ message: "removedImages must be an array." });
    }

    // Only images currently attached to this property can be removed.
    const currentImages = property.images || [];
    const removableImages = removedImageIds.filter(imageId => currentImages.includes(imageId));

    if (removableImages.length !== removedImageIds.length) {
      return res.status(400).json({ message: "One or more images do not belong to this property." });
    }

    let uploadedFileIds = [];
    if (files && files.length > 0) {
      try {
        for (const file of files) {
          const gridfsFile = await uploadImageToGridFS(file.buffer, file.originalname, file.mimetype);
          uploadedFileIds.push(gridfsFile._id.toString());
        }
      } catch (uploadError) {
        await Promise.all(uploadedFileIds.map(id => deleteImageFromGridFS(id))).catch(() => {});
        throw uploadError;
      }
    }

    const newImages = currentImages.filter(imgId => !removableImages.includes(imgId));
    newImages.push(...uploadedFileIds);

    if (newImages.length < MIN_IMAGES) {
      await Promise.all(uploadedFileIds.map(id => deleteImageFromGridFS(id))).catch(() => {});
      return res.status(400).json({ message: `A property must have at least ${MIN_IMAGES} images.` });
    }

    if (newImages.length > MAX_IMAGES) {
      await Promise.all(uploadedFileIds.map(id => deleteImageFromGridFS(id))).catch(() => {});
      return res.status(400).json({ message: `A property can have at most ${MAX_IMAGES} images.` });
    }

    await Promise.all(removableImages.map(id => deleteImageFromGridFS(id))).catch(() => {});

    sanitized.images = newImages;
    // runValidators keeps the schema's enums and required fields honest even
    // though the payload has already been validated above.
    await Property.findByIdAndUpdate(id, sanitized, { runValidators: true });
    const updatedProperty = await Property.findOne({ _id: id });

    const responseProperty = await processPropertyImages(updatedProperty);
    return res.status(200).json({
      message: "Property updated successfully!",
      property: responseProperty
    });
  } catch (error) {
    console.error("Update Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const requestingUserId = req.user?.userId;

    const property = await Property.findOne({ _id: id });
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    const requestingUser = requestingUserId ? await User.findOne({ userId: requestingUserId }) : null;
    const isAdmin = requestingUser && requestingUser.role === 'Admin';

    if (property.ownerId !== requestingUserId && !isAdmin) {
      return res.status(403).json({ message: "You are not authorized to delete this property." });
    }

    const imageIds = property.images || [];
    await Property.findByIdAndDelete(id);
    await Booking.deleteMany({ propertyId: id });
    await Favorite.deleteMany({ propertyId: id });

    // Reviews (and the reports filed against them) go with the listing.
    const reviews = await Review.find({ propertyId: id }).select('_id').lean();
    const reviewIds = reviews.map(review => review._id);
    if (reviewIds.length) {
      await Report.deleteMany({ targetType: 'Review', reviewId: { $in: reviewIds } });
    }
    await Review.deleteMany({ propertyId: id });

    await deleteConversationsForProperties(id);

    await Promise.all(imageIds.map(imgId => deleteImageFromGridFS(imgId))).catch(() => {});

    return res.status(200).json({ message: "Property listing deleted successfully." });
  } catch (error) {
    console.error("Delete Property Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const searchProperties = async (req, res) => {
  try {
    const { city, type, rentMax, bedrooms } = req.query;

    let properties = await Property.find();

    const existingUserIds = new Set((await User.find()).map(u => u.userId));
    properties = properties.filter(p => existingUserIds.has(p.ownerId));

    if (city) {
      const searchCity = city.trim().toLowerCase();
      properties = properties.filter(p => p.city.toLowerCase().includes(searchCity));
    }

    if (type && type !== "All") {
      properties = properties.filter(p => p.type.toLowerCase() === type.toLowerCase());
    }

    if (rentMax) {
      const maxPrice = Number(rentMax);
      if (!isNaN(maxPrice)) {
        properties = properties.filter(p => p.rent <= maxPrice);
      }
    }

    if (bedrooms && bedrooms !== "All") {
      const rooms = Number(bedrooms);
      if (!isNaN(rooms)) {
        if (rooms === 4) {
          properties = properties.filter(p => p.bedrooms >= 4);
        } else {
          properties = properties.filter(p => p.bedrooms === rooms);
        }
      }
    }

    const processed = await Promise.all(properties.map(async (p) => toPublicProperty(p)));
    return res.status(200).json(await attachRatingSummaries(processed));
  } catch (error) {
    console.error("Search Properties Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
