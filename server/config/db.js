import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/krishi_sahayak_kendra';

/**
 * Serverless-aware Mongoose connection cache with failure throttling.
 * Avoids opening multiple connections and prevents request delays when MongoDB is offline.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null, lastFailed: 0 };
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  // Throttle reconnection retries if connection failed within last 15 seconds
  if (cached.lastFailed && (Date.now() - cached.lastFailed < 15000)) {
    return null;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false, // Don't buffer commands if MongoDB is unavailable
      serverSelectionTimeoutMS: 2000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((m) => {
      console.log('[MongoDB] Connected successfully to krishi_sahayak_kendra');
      cached.lastFailed = 0;
      return m;
    }).catch((err) => {
      console.warn('[MongoDB] Connection error:', err.message);
      cached.promise = null;
      cached.lastFailed = Date.now();
      return null;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    cached.lastFailed = Date.now();
    console.error('[MongoDB] Connection await failed:', e.message);
  }

  return cached.conn;
}

export function mongoAvailable() {
  return mongoose.connection.readyState === 1;
}
