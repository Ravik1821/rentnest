import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not defined in environment variables.');
  process.exit(1);
}

const migrateFavorites = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    const userMap = new Map();
    for (const user of users) {
      userMap.set(user._id, user.userId);
    }

    const favorites = await mongoose.connection.db.collection('favorites').find({}).toArray();
    console.log(`Found ${favorites.length} favorites to check`);

    let migrated = 0;
    for (const fav of favorites) {
      if (fav.userId && userMap.has(fav.userId)) {
        const newUserId = userMap.get(fav.userId);
        if (newUserId !== fav.userId) {
          await mongoose.connection.db.collection('favorites').updateOne(
            { _id: fav._id },
            { $set: { userId: newUserId } }
          );
          console.log(`Updated favorite ${fav._id} userId from ${fav.userId} to ${newUserId}`);
          migrated++;
        }
      }
    }

    console.log(`Favorite migration completed. Migrated ${migrated} favorites.`);
    await mongoose.disconnect();
  } catch (error) {
    console.error('Favorite migration failed:', error);
    process.exit(1);
  }
};

migrateFavorites();
