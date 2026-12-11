import "server-only";
import { ApiError, parseData } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import type { Actor, AuditContext } from "@/lib/admin/content-service";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteSettingsModel } from "@/models/SiteSettings";
import { sealSecret } from "@/lib/crypto/secret-box";
import {
  CLOUDINARY_FAILURE_MESSAGES,
  cloudinaryFailureStatus,
  describeCloudinaryFailure,
  sanitizeCloudinaryMessage,
  testCloudinaryCredentials,
} from "@/lib/cloudinary";
import {
  getCloudinaryIntegrationState,
  maskCredential,
  resolveCloudinaryCredentials,
  resolveCloudinaryStatus,
  type CloudinaryCredentials,
  type CloudinaryDecryptIssue,
  type CloudinaryIntegrationState,
} from "@/lib/cloudinary-settings";
import {
  cloudinaryIntegrationInputSchema,
  type CloudinaryIntegrationInput,
} from "@/lib/validation/integrations";

const FIELD_LABELS = {
  cloudName: "Cloud Name",
  apiKey: "API Key",
  apiSecret: "API Secret",
} as const;

type CredentialField = keyof typeof FIELD_LABELS;

/**
 * Nilai input menimpa kredensial aktif. Mode "stored" memakai konfigurasi
 * database saja (tanpa fallback environment) supaya Tes Koneksi menguji
 * pasangan kredensial yang benar-benar dipakai unggahan tersimpan.
 */
async function resolveCandidate(
  input: CloudinaryIntegrationInput,
  mode: "active" | "stored" = "active",
): Promise<CloudinaryCredentials> {
  const current =
    mode === "stored"
      ? (await resolveCloudinaryStatus()).credentials
      : await resolveCloudinaryCredentials();

  return {
    cloudName: input.cloudName ?? current.cloudName,
    apiKey: input.apiKey ?? current.apiKey,
    apiSecret: input.apiSecret ?? current.apiSecret,
    source: current.source,
  };
}

async function getStoredIntegrationIssue(): Promise<CloudinaryDecryptIssue | null> {
  return (await resolveCloudinaryStatus()).issue;
}

function missingFields(creds: CloudinaryCredentials): CredentialField[] {
  const missing: CredentialField[] = [];
  if (!creds.cloudName) missing.push("cloudName");
  if (!creds.apiKey) missing.push("apiKey");
  if (!creds.apiSecret) missing.push("apiSecret");
  return missing;
}

function assertComplete(creds: CloudinaryCredentials): void {
  const missing = missingFields(creds);
  if (missing.length === 0) return;

  const labels = missing.map((field) => FIELD_LABELS[field]);
  throw new ApiError(
    422,
    `Lengkapi ${labels.join(", ")} terlebih dahulu. Nilai kosong dipertahankan dari konfigurasi aktif.`,
    {
      fieldErrors: Object.fromEntries(
        missing.map((field) => [field, [`${FIELD_LABELS[field]} wajib diisi.`]]),
      ),
    },
  );
}

export async function getCloudinaryIntegration(): Promise<CloudinaryIntegrationState> {
  return getCloudinaryIntegrationState();
}

export async function saveCloudinaryIntegration(
  input: CloudinaryIntegrationInput,
  actor: Actor,
  ctx?: AuditContext,
): Promise<CloudinaryIntegrationState> {
  const parsed = parseData(cloudinaryIntegrationInputSchema, input);
  const candidate = await resolveCandidate(parsed);
  assertComplete(candidate);

  await connectToDatabase();

  const updatedAt = new Date();
  const result = await SiteSettingsModel.updateOne(
    { key: "global" },
    {
      $set: {
        "integrations.cloudinary": {
          cloudName: candidate.cloudName,
          apiKeySealed: sealSecret(candidate.apiKey),
          apiSecretSealed: sealSecret(candidate.apiSecret),
          updatedAt,
          updatedBy: actor.id,
        },
        updatedBy: actor.id,
      },
    },
  );

  if (result.matchedCount === 0) {
    throw new ApiError(
      409,
      "Pengaturan situs belum tersedia. Simpan tab Identitas pada Pengaturan Situs sekali terlebih dahulu.",
    );
  }

  await logActivity({
    actor,
    action: "update",
    entityType: "integration",
    entityId: "cloudinary",
    description: "Memperbarui konfigurasi integrasi Cloudinary.",
    metadata: {
      source: candidate.source,
      changedFields: (Object.keys(parsed) as CredentialField[]).filter(
        (field) => parsed[field] !== undefined,
      ),
    },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  return getCloudinaryIntegrationState();
}

export interface CloudinaryTestResult {
  cloudNameMasked: string;
  source: CloudinaryCredentials["source"];
}

export async function testCloudinaryIntegration(
  input: CloudinaryIntegrationInput,
  mode: "active" | "stored" = "active",
): Promise<CloudinaryTestResult> {
  const parsed = parseData(cloudinaryIntegrationInputSchema, input);
  const candidate = await resolveCandidate(parsed, mode);

  if (!candidate.cloudName || !candidate.apiKey || !candidate.apiSecret) {
    const storedIssue = mode === "stored" ? await getStoredIntegrationIssue() : null;
    throw new ApiError(
      422,
      storedIssue === "api_key_undecryptable" || storedIssue === "api_secret_undecryptable"
        ? "Konfigurasi Cloudinary tersimpan tidak dapat dibaca (kemungkinan kunci server berubah). Simpan ulang kredensial dari halaman Pengaturan Integrasi."
        : "Belum ada konfigurasi Cloudinary tersimpan. Isi kredensial lalu klik Simpan Konfigurasi.",
      { fieldErrors: {}, storedIssue },
    );
  }

  try {
    await testCloudinaryCredentials(candidate);
  } catch (error) {
    const failure = describeCloudinaryFailure(error);

    console.error("[cloudinary] tes koneksi gagal", {
      kind: failure.kind,
      httpCode: failure.httpCode,
      name: failure.name,
      message: sanitizeCloudinaryMessage(failure.message),
    });

    const suffix =
      failure.kind === "unknown" && failure.httpCode ? ` (HTTP ${failure.httpCode})` : "";

    throw new ApiError(
      cloudinaryFailureStatus(failure.kind),
      `${CLOUDINARY_FAILURE_MESSAGES[failure.kind]}${suffix}`,
      { provider: "cloudinary", kind: failure.kind, httpCode: failure.httpCode },
    );
  }

  return {
    cloudNameMasked: maskCredential(candidate.cloudName),
    source: candidate.source,
  };
}
