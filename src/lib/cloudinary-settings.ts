import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteSettingsModel } from "@/models/SiteSettings";
import { openSecret } from "@/lib/crypto/secret-box";

export type CloudinaryConfigSource = "database" | "environment" | "none";

export interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  source: CloudinaryConfigSource;
}

export interface CloudinaryIntegrationState {
  cloudNameMasked: string;
  apiKeyMasked: string;
  apiSecretSet: boolean;
  source: CloudinaryConfigSource;
  updatedAt: string | null;
  /** Ada record database yang tidak bisa dipakai (mis. gagal dekripsi). */
  storedIssue: CloudinaryDecryptIssue | null;
}

interface StoredCloudinaryIntegration {
  cloudName?: unknown;
  apiKeySealed?: unknown;
  apiSecretSealed?: unknown;
  updatedAt?: unknown;
}

function clean(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^['"]+|['"]+$/g, "").trim();
}

export function maskCredential(value: string): string {
  if (!value) return "";
  if (value.length <= 4) return `${value.slice(0, 1)}***`;
  return `${value.slice(0, 3)}••••${value.slice(-2)}`;
}

async function readStored(): Promise<StoredCloudinaryIntegration | null> {
  await connectToDatabase();

  const doc = await SiteSettingsModel.findOne({ key: "global" })
    .select("integrations")
    .lean();

  const raw = (doc?.integrations as Record<string, unknown> | undefined)?.cloudinary;
  if (!raw || typeof raw !== "object") return null;
  return raw as StoredCloudinaryIntegration;
}

export type CloudinaryDecryptIssue =
  | "cloud_name_empty"
  | "api_key_undecryptable"
  | "api_secret_undecryptable";

interface StoredResolution {
  credentials: CloudinaryCredentials | null;
  /** Field tersimpan yang ada tetapi tidak bisa dipakai (kunci server berbeda dsb). */
  issue: CloudinaryDecryptIssue | null;
}

function resolveStored(stored: StoredCloudinaryIntegration): StoredResolution {
  const cloudName = clean(stored.cloudName);
  const apiKey = typeof stored.apiKeySealed === "string" ? openSecret(stored.apiKeySealed) : null;
  const apiSecret =
    typeof stored.apiSecretSealed === "string" ? openSecret(stored.apiSecretSealed) : null;

  if (cloudName && apiKey && apiSecret) {
    return {
      credentials: { cloudName, apiKey, apiSecret, source: "database" },
      issue: null,
    };
  }

  if (!cloudName) return { credentials: null, issue: "cloud_name_empty" };
  if (!apiKey) return { credentials: null, issue: "api_key_undecryptable" };
  return { credentials: null, issue: "api_secret_undecryptable" };
}

const loggedIssues = new Set<CloudinaryDecryptIssue>();

/** Diagnostik aman: hanya nama field yang bermasalah, tanpa nilai apa pun. */
function noteStoredIssue(issue: CloudinaryDecryptIssue | null): void {
  if (!issue || loggedIssues.has(issue)) return;
  loggedIssues.add(issue);
  console.warn(
    "[cloudinary] konfigurasi tersimpan tidak dapat dipakai:",
    issue === "cloud_name_empty"
      ? "cloud_name kosong"
      : issue === "api_key_undecryptable"
        ? "api_key gagal didekripsi (kunci server berubah?)"
        : "api_secret gagal didekripsi (kunci server berubah?)",
    "— simpan ulang dari Pengaturan Integrasi.",
  );
}

/**
 * Kredensial efektif. Cloudinary hanya menerima satu pasangan kunci, jadi
 * konfigurasi database dan environment tidak boleh dicampur per field.
 * - Konfigurasi database lengkap dan valid dipakai lebih dulu.
 * - Jika record database ada tetapi rusak (mis. dienkripsi dengan secret
 *   server lain sehingga gagal didekripsi), record itu TIDAK boleh dipakai;
 *   sistem jatuh ke environment yang utuh, bukan mencampur nilai.
 * - Health-check sistem dapat memakai database saja agar tidak ada fallback
 *   diam-diam (lihat resolveCloudinaryStatus).
 */
async function resolveInternal(databaseOnly: boolean): Promise<{
  credentials: CloudinaryCredentials;
  issue: CloudinaryDecryptIssue | null;
}> {
  const stored = await readStored().catch(() => null);
  const resolved = stored ? resolveStored(stored) : null;

  if (resolved?.credentials) {
    return { credentials: resolved.credentials, issue: null };
  }

  noteStoredIssue(resolved?.issue ?? null);

  if (databaseOnly) {
    return {
      credentials: { cloudName: "", apiKey: "", apiSecret: "", source: "none" },
      issue: resolved?.issue ?? null,
    };
  }

  const cloudName = clean(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = clean(process.env.CLOUDINARY_API_KEY);
  const apiSecret = clean(process.env.CLOUDINARY_API_SECRET);

  if (cloudName && apiKey && apiSecret) {
    return {
      credentials: { cloudName, apiKey, apiSecret, source: "environment" },
      issue: null,
    };
  }

  return {
    credentials: { cloudName: "", apiKey: "", apiSecret: "", source: "none" },
    issue: resolved?.issue ?? null,
  };
}

export async function resolveCloudinaryCredentials(): Promise<CloudinaryCredentials> {
  return (await resolveInternal(false)).credentials;
}

export interface CloudinaryStatus {
  credentials: CloudinaryCredentials;
  issue: CloudinaryDecryptIssue | null;
}

/** Kredensial "sumber kebenaran" untuk health-check (tanpa fallback diam-diam). */
export async function resolveCloudinaryStatus(): Promise<CloudinaryStatus> {
  return resolveInternal(true);
}

/** Data untuk halaman/API: hanya versi tersamarkan, tanpa nilai rahasia. */
export async function getCloudinaryIntegrationState(): Promise<CloudinaryIntegrationState> {
  const stored = await readStored().catch(() => null);
  const resolved = stored ? resolveStored(stored) : null;
  const credentials = await resolveCloudinaryCredentials();

  const updatedAt = stored?.updatedAt ? new Date(stored.updatedAt as string | Date) : null;

  return {
    cloudNameMasked: maskCredential(credentials.cloudName),
    apiKeyMasked: maskCredential(credentials.apiKey),
    apiSecretSet: Boolean(credentials.apiSecret),
    source: credentials.source,
    updatedAt: updatedAt && !Number.isNaN(updatedAt.getTime()) ? updatedAt.toISOString() : null,
    storedIssue: resolved?.issue ?? null,
  };
}
