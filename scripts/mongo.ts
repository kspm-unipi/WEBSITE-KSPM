import mongoose from "mongoose";

export function getDbName(): string {
  return process.env.MONGODB_DB?.trim() || "kspm_unipi";
}

export async function connectDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI tidak ditemukan. Tambahkan connection string di .env.local.",
    );
  }

  await mongoose.connect(uri, {
    dbName: getDbName(),
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 5,
    bufferCommands: false,
  });

  return mongoose;
}

export async function pingDatabase(): Promise<number> {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Koneksi MongoDB belum siap.");

  const startedAt = Date.now();
  await db.admin().ping();
  return Date.now() - startedAt;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
