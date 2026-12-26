import mongoose from "mongoose";

export async function connectMongo(
  uri: string,
  dbName: string
): Promise<void> {
  // Use defaults if env variables are missing
  const safeUri = uri ?? process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017';
  const safeDbName = dbName ?? process.env.MONGODB_DB_NAME ?? 'decidrai';

  // Check if already connected
  if (mongoose.connection.readyState >= 1) {
    console.log('✅ MongoDB already connected');
    return;
  }

  try {
    // Append dbName to URI if not already present
    const connectionUri = safeUri.includes('?')
      ? `${safeUri}&dbName=${safeDbName}`
      : `${safeUri}/${safeDbName}`;

    await mongoose.connect(connectionUri);
    console.log('✅ MongoDB connected via Mongoose');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err);
    throw err;
  }
}

// Optional: Export disconnect function for graceful shutdown
export async function disconnectMongo(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("✅ MongoDB disconnected");
  }
}
