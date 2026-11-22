import { loadLocalEnv } from "./load-env.ts";
import {
  connectDatabase,
  disconnectDatabase,
  getDbName,
} from "./mongo.ts";
import { LeadershipModel } from "../src/models/Leadership.ts";
import { LeadershipPeriodModel } from "../src/models/LeadershipPeriod.ts";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function syncPeriods(): Promise<void> {
  loadLocalEnv();
  await connectDatabase();

  const rawLabels = await LeadershipModel.distinct("period", {
    deletedAt: null,
  });
  const labels = Array.from(
    new Set(
      rawLabels
        .map((label) => String(label ?? "").trim())
        .filter((label) => label.length > 0),
    ),
  ).sort((a, b) => b.localeCompare(a, "id", { numeric: true }));

  if (labels.length === 0) {
    console.log("Tidak ada periode pada data pengurus. Tidak ada perubahan.");
    return;
  }

  const existing = await LeadershipPeriodModel.find({ deletedAt: null })
    .select("label")
    .lean<{ label: string }[]>();
  const existingSet = new Set(
    existing.map((doc) => doc.label.trim().toLowerCase()),
  );
  const missing = labels.filter(
    (label) => !existingSet.has(label.toLowerCase()),
  );

  if (missing.length === 0) {
    console.log(
      `Semua periode sudah terdaftar (${labels.length} periode, database ${getDbName()}).`,
    );
    return;
  }

  const allLabels = Array.from(
    new Set([...existing.map((doc) => doc.label.trim()), ...labels]),
  ).sort((a, b) => b.localeCompare(a, "id", { numeric: true }));

  await LeadershipPeriodModel.bulkWrite(
    allLabels.map((label, index) => ({
      updateOne: {
        filter: { label: new RegExp(`^${escapeRegex(label)}$`, "i"), deletedAt: null },
        update: {
          $set: { order: index, updatedAt: new Date() },
          $setOnInsert: {
            label,
            active: true,
            note: "",
            createdBy: null,
            updatedBy: null,
            deletedAt: null,
          },
        },
        upsert: true,
      },
    })),
  );

  console.log(
    `Migrasi periode selesai (${getDbName()}): ${missing.length} periode baru, ${labels.length} total.`,
  );
  console.log("Data pengurus tidak diubah.");
}

syncPeriods()
  .then(() => disconnectDatabase())
  .catch(async (error) => {
    console.error(
      "Migrasi periode gagal:",
      error instanceof Error ? error.message : error,
    );
    await disconnectDatabase().catch(() => undefined);
    process.exitCode = 1;
  });
