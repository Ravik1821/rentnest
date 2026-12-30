import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  propertyId: { type: String, required: true },
  customerId: { type: String, required: true },
  ownerId: { type: String, required: true },
  visitDate: { type: String, required: true },
  visitTime: { type: String, required: true },
  message: { type: String },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' }
}, { timestamps: true, _id: 'String' });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
