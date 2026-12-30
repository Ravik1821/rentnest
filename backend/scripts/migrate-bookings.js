import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not defined in environment variables.');
  process.exit(1);
}

const migrateBookings = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    const userMap = new Map();
    for (const user of users) {
      userMap.set(user._id, user.userId);
    }

    const bookings = await mongoose.connection.db.collection('bookings').find({}).toArray();
    console.log(`Found ${bookings.length} bookings to check`);

    let migrated = 0;
    for (const booking of bookings) {
      const updates = {};
      let needsUpdate = false;

      if (booking.customerId && userMap.has(booking.customerId)) {
        const newCustomerId = userMap.get(booking.customerId);
        if (newCustomerId !== booking.customerId) {
          updates.customerId = newCustomerId;
          needsUpdate = true;
        }
      }

      if (booking.ownerId && userMap.has(booking.ownerId)) {
        const newOwnerId = userMap.get(booking.ownerId);
        if (newOwnerId !== booking.ownerId) {
          updates.ownerId = newOwnerId;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        await mongoose.connection.db.collection('bookings').updateOne(
          { _id: booking._id },
          { $set: updates }
        );
        console.log(`Updated booking ${booking._id}:`, updates);
        migrated++;
      }
    }

    console.log(`Booking migration completed. Migrated ${migrated} bookings.`);
    await mongoose.disconnect();
  } catch (error) {
    console.error('Booking migration failed:', error);
    process.exit(1);
  }
};

migrateBookings();
