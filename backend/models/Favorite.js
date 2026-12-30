import mongoose from 'mongoose';

const favoriteSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  userId: { type: String, required: true },
  propertyId: { type: String, required: true }
}, { timestamps: true, _id: 'String' });

const Favorite = mongoose.model('Favorite', favoriteSchema);

export default Favorite;
