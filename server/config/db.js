import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/krishi_sahayak_kendra';

/**
 * Serverless-aware Mongoose connection cache.
 * Avoids opening multiple connections during Vercel serverless function invocations.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: true, // Allow Mongoose to buffer commands briefly while connecting
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((m) => {
      console.log('[MongoDB] Connected successfully to krishi_sahayak_kendra');
      return m;
    }).catch((err) => {
      console.warn('[MongoDB] Connection error:', err.message);
      cached.promise = null;
      return null;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('[MongoDB] Connection await failed:', e.message);
  }

  return cached.conn;
}

export function mongoAvailable() {
  return mongoose.connection.readyState === 1;
}
