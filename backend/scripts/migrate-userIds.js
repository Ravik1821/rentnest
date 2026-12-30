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

const migrateUsers = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const users = await mongoose.connection.db.collection('users').find({ userId: { $exists: false } }).toArray();
    console.log(`Found ${users.length} users without userId`);

    for (const user of users) {
      const userId = generateUserId();
      await mongoose.connection.db.collection('users').updateOne(
        { _id: user._id },
        { $set: { userId } }
      );
      console.log(`Updated user ${user._id} (${user.email}) with userId ${userId}`);
    }

    console.log('Migration completed successfully');
    await mongoose.disconnect();
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrateUsers();
