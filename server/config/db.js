import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/krishi_sahayak_kendra';
mongoose.set('bufferCommands', false);

let isMongoConnected = false;

export async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    isMongoConnected = true;
    console.log('[MongoDB] Connected to krishi_sahayak_kendra');
  } catch (err) {
    console.error('[MongoDB] Connection failed:', err.message);
  }
}

mongoose.connection.on('disconnected', () => {
  isMongoConnected = false;
});

export function mongoAvailable() {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
