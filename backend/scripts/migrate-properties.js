import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not defined in environment variables.');
  process.exit(1);
}

const generateUserId = () => `USR_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

const migrateProperties = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    const userMap = new Map();
    for (const user of users) {
      userMap.set(user._id, user.userId);
    }

    const properties = await mongoose.connection.db.collection('properties').find({}).toArray();
    console.log(`Found ${properties.length} properties to check`);

    let migrated = 0;
    for (const prop of properties) {
      if (prop.ownerId && userMap.has(prop.ownerId)) {
        const newOwnerId = userMap.get(prop.ownerId);
        if (newOwnerId !== prop.ownerId) {
          await mongoose.connection.db.collection('properties').updateOne(
            { _id: prop._id },
            { $set: { ownerId: newOwnerId } }
          );
          console.log(`Updated property ${prop._id} ownerId from ${prop.ownerId} to ${newOwnerId}`);
          migrated++;
        }
      }
    }

    console.log(`Property migration completed. Migrated ${migrated} properties.`);
    await mongoose.disconnect();
  } catch (error) {
    console.error('Property migration failed:', error);
    process.exit(1);
  }
};

migrateProperties();
