import { loadLocalEnv } from "./load-env.ts";
import {
  connectDatabase,
  disconnectDatabase,
  getDbName,
  pingDatabase,
} from "./mongo.ts";
import mongoose from "mongoose";

async function report(): Promise<void> {
  loadLocalEnv();
  await connectDatabase();

  const db = mongoose.connection.db;
  if (!db) throw new Error("Koneksi MongoDB belum siap.");

  const pingMs = await pingDatabase();
  const collections = await db
    .listCollections({}, { nameOnly: true })
    .toArray();

  console.log(`Database: ${getDbName()} (ping ${pingMs} ms)`);
  console.log("");

  let total = 0;
  for (const info of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    const collection = db.collection(info.name);
    const count = await collection.countDocuments({});
    const indexes = await collection.indexes();
    total += count;

    console.log(`- ${info.name}`);
    console.log(`  dokumen: ${count}`);
    const indexNames = indexes.map((index) => {
      const flags = [
        index.unique ? "unique" : null,
        index.sparse ? "sparse" : null,
      ].filter(Boolean);
      return flags.length > 0
        ? `${index.name} [${flags.join(", ")}]`
        : index.name;
    });
    console.log(`  index  : ${indexNames.join(", ")}`);
  }

  console.log("");
  console.log(`Total koleksi: ${collections.length}`);
  console.log(`Total dokumen: ${total}`);
}

try {
  await report();
} catch (error) {
  console.error(
    "Gagal membaca database:",
    error instanceof Error ? error.message : "kesalahan tidak diketahui",
  );
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
