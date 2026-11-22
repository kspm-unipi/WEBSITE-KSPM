import "server-only";

export const DEFAULT_DB_NAME = "kspm_unipi";

const MONGO_URI_PATTERN = /^mongodb(\+srv)?:\/\//i;

/**
 * Nilai environment di dashboard hosting sering ikut menyertakan spasi atau
 * tanda kutip saat di-paste, sehingga connection string gagal dipakai.
 */
export function normalizeMongoUri(raw: string | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || DEFAULT_DB_NAME;
}

export function getMongoUriScheme(
  uri: string,
): "mongodb" | "mongodb+srv" | "unknown" {
  if (/^mongodb\+srv:\/\//i.test(uri)) return "mongodb+srv";
  if (/^mongodb:\/\//i.test(uri)) return "mongodb";
  return "unknown";
}

export function hasDbNameInUri(uri: string): boolean {
  return /^mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/i.test(uri);
}

/** Daftar masalah nama/format variabel; hanya nama, tanpa nilai rahasia. */
export function mongoUriIssues(raw: string | undefined = process.env.MONGODB_URI): string[] {
  const uri = normalizeMongoUri(raw);

  if (!uri) return ["MONGODB_URI"];
  if (!MONGO_URI_PATTERN.test(uri)) return ["MONGODB_URI (format tidak valid)"];
  if (/[<>]/.test(uri)) return ["MONGODB_URI (masih berisi placeholder)"];

  return [];
}
