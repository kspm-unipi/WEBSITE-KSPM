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
  /** Ada record database yang berbeda dari environment (env tetap yang dipakai). */
  storedDiffersFromEnv: boolean;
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

function environmentCredentials(): CloudinaryCredentials {
  const cloudName = clean(process.env.CLOUDINARY_CLOUD_NAME).toLowerCase();
  const apiKey = clean(process.env.CLOUDINARY_API_KEY);
  const apiSecret = clean(process.env.CLOUDINARY_API_SECRET);
  const complete = Boolean(cloudName && apiKey && apiSecret);
  return {
    cloudName: complete ? cloudName : "",
    apiKey: complete ? apiKey : "",
    apiSecret: complete ? apiSecret : "",
    source: complete ? "environment" : "none",
  };
}

/**
 * Kredensial efektif. Cloudinary hanya menerima satu pasangan kunci, jadi
 * database dan environment tidak boleh dicampur per field.
 *
 * Sumber kebenaran adalah environment (CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET
 * di Netlify & .env.local): selama lengkap, nilai environment SELALU dipakai,
 * sehingga kredensial terbaru langsung berlaku tanpa bisa tertimpa record lama.
 * Record database hanya dipakai sebagai cadangan bila environment belum lengkap
 * (mis. runtime tanpa env). Record yang tidak bisa didekripsi tidak pernah
 * dipakai; hanya nama field yang dicatat di log (tanpa nilai).
 */
export async function resolveCloudinaryCredentials(): Promise<CloudinaryCredentials> {
  const fromEnv = environmentCredentials();
  if (fromEnv.source === "environment") return fromEnv;

  const stored = await readStored().catch(() => null);
  const resolved = stored ? resolveStored(stored) : null;

  if (resolved?.credentials) return resolved.credentials;

  noteStoredIssue(resolved?.issue ?? null);

  return { cloudName: "", apiKey: "", apiSecret: "", source: "none" };
}

/** Data untuk halaman/API: hanya versi tersamarkan, tanpa nilai rahasia. */
export async function getCloudinaryIntegrationState(): Promise<CloudinaryIntegrationState> {
  const stored = await readStored().catch(() => null);
  const resolved = stored ? resolveStored(stored) : null;
  const credentials = await resolveCloudinaryCredentials();

  const updatedAt = stored?.updatedAt ? new Date(stored.updatedAt as string | Date) : null;

  const env = environmentCredentials();
  const envComplete = env.source === "environment";
  const storedCreds = resolved?.credentials ?? null;
  const storedDiffersFromEnv = Boolean(
    envComplete &&
      storedCreds &&
      (storedCreds.cloudName !== env.cloudName ||
        storedCreds.apiKey !== env.apiKey ||
        storedCreds.apiSecret !== env.apiSecret),
  );

  return {
    cloudNameMasked: maskCredential(credentials.cloudName),
    apiKeyMasked: maskCredential(credentials.apiKey),
    apiSecretSet: Boolean(credentials.apiSecret),
    source: credentials.source,
    updatedAt: updatedAt && !Number.isNaN(updatedAt.getTime()) ? updatedAt.toISOString() : null,
    storedIssue: resolved?.issue ?? null,
    storedDiffersFromEnv,
  };
}
