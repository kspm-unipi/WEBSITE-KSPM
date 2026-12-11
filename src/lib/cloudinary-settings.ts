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

/**
 * Kredensial efektif: konfigurasi tersimpan (dinamis) lebih dulu, lalu
 * environment. Nilai string dari dashboard hosting dinormalisasi (trim/kutip).
 */
export async function resolveCloudinaryCredentials(): Promise<CloudinaryCredentials> {
  const stored = await readStored().catch(() => null);

  if (stored) {
    const cloudName = clean(stored.cloudName);
    const apiKey = typeof stored.apiKeySealed === "string" ? openSecret(stored.apiKeySealed) : null;
    const apiSecret =
      typeof stored.apiSecretSealed === "string" ? openSecret(stored.apiSecretSealed) : null;

    if (cloudName && apiKey && apiSecret) {
      return { cloudName, apiKey, apiSecret, source: "database" };
    }
  }

  const cloudName = clean(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = clean(process.env.CLOUDINARY_API_KEY);
  const apiSecret = clean(process.env.CLOUDINARY_API_SECRET);

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret, source: "environment" };
  }

  return { cloudName: "", apiKey: "", apiSecret: "", source: "none" };
}

/** Data untuk halaman/API: hanya versi tersamarkan, tanpa nilai rahasia. */
export async function getCloudinaryIntegrationState(): Promise<CloudinaryIntegrationState> {
  const [credentials, stored] = await Promise.all([
    resolveCloudinaryCredentials(),
    readStored().catch(() => null),
  ]);

  const updatedAt = stored?.updatedAt ? new Date(stored.updatedAt as string | Date) : null;

  return {
    cloudNameMasked: maskCredential(credentials.cloudName),
    apiKeyMasked: maskCredential(credentials.apiKey),
    apiSecretSet: Boolean(credentials.apiSecret),
    source: credentials.source,
    updatedAt: updatedAt && !Number.isNaN(updatedAt.getTime()) ? updatedAt.toISOString() : null,
  };
}
