import dns from 'node:dns';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

dotenv.config();

export const connectDB = async (retries = 4): Promise<typeof mongoose> => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables or .env');
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 15000,
      });
      console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}, database: ${conn.connection.name}`);
      return conn;
    } catch (error: any) {
      console.warn(`[MongoDB] Attempt ${attempt}/${retries} failed: ${error.message}`);
      if (attempt === retries) {
        throw error;
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
  }

  return mongoose;
};

export const getDBStatus = () => ({
  isConnected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  host: mongoose.connection.host || null,
  database: mongoose.connection.name || null,
});
