import "server-only";
import mongoose, { type Mongoose } from "mongoose";

const DEFAULT_DB_NAME = "kspm_unipi";

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

// Cache disimpan di globalThis agar koneksi dipakai ulang saat hot reload
// di development dan antar invocation pada runtime serverless.
const globalWithMongoose = globalThis as typeof globalThis & {
  __kspmMongoose?: MongooseCache;
};

const cached: MongooseCache =
  globalWithMongoose.__kspmMongoose ?? { conn: null, promise: null };

globalWithMongoose.__kspmMongoose = cached;

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error(
      "MONGODB_URI belum diset. Tambahkan connection string MongoDB Atlas di .env.local atau environment variables hosting.",
    );
  }

  return uri;
}

/**
 * Koneksi MongoDB untuk kode server-side (route handler, server action,
 * server component). Jangan dipanggil dari komponen client.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = getMongoUri();

    cached.promise = mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB?.trim() || DEFAULT_DB_NAME,
      serverSelectionTimeoutMS: 10_000,
      maxPoolSize: 10,
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
