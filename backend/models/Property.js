import mongoose from 'mongoose';

const propertySchema = new mongoose.Schema({
  _id: { type: String, required: true },
  ownerId: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { type: String, enum: ['House', 'Flat', 'Apartment', 'PG', 'Hostel'], required: true },
  rent: { type: Number, required: true },
  deposit: { type: Number, required: true },
  city: { type: String, required: true },
  address: { type: String, required: true },
  bedrooms: { type: Number, required: true },
  bathrooms: { type: Number, required: true },
  furnished: { type: String, enum: ['Furnished', 'Semi-Furnished', 'Unfurnished'], required: true },
  contactNumber: { type: String, required: true },
  images: [{ type: String }],
  status: { type: String, enum: ['Available', 'Rented', 'Rejected'], default: 'Available' },
  rejectionMessage: { type: String, default: '', trim: true }
}, { timestamps: true, _id: 'String' });

const Property = mongoose.model('Property', propertySchema);

export default Property;
