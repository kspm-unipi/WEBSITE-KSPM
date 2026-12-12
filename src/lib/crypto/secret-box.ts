import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

/**
 * Enkripsi kredensial integrasi saat disimpan di database (AES-256-GCM).
 *
 * Kunci utama memakai INTEGRATIONS_ENCRYPTION_KEY (stabil, tidak ikut berganti
 * saat secret sesi dirotasi). Bila belum diset, kunci diturunkan dari secret
 * sesi server. Format ciphertext selalu menyimpan ID kunci, sehingga:
 * - penulisan baru memakai kunci prioritas tertinggi yang tersedia;
 * - pembacaan mencoba semua kunci yang dikenal untuk mendekripsi data lama.
 * Ini menangani pergantian kunci enkripsi tanpa merusak konfigurasi tersimpan.
 */
type KeyId = "v1" | "v2";

interface CandidateKey {
  id: KeyId;
  generated: string;
}

const LOG_PREFIX = "kspm-unipi:integrations:";
const AUTH_ENV_KEYS = ["AUTH_SECRET", "NEXTAUTH_SECRET"] as const;
const DEDICATED_KEY = "INTEGRATIONS_ENCRYPTION_KEY";

function derive(secret: string): Buffer {
  return createHash("sha256").update(`${LOG_PREFIX}${secret}`).digest();
}

/*
 * Daftar kunci kandidat, urut prioritas. Kunci pertama dipakai untuk menulis.
 * Kunci lama tetap dicoba agar data yang dienkripsi sebelum kunci berganti
 * masih bisa dibaca (dan dapat di-re-enkripsi saat disimpan ulang).
 */
export function candidateKeys(): CandidateKey[] {
  const candidates: CandidateKey[] = [];

  const dedicated = (process.env[DEDICATED_KEY] ?? "").trim();
  if (dedicated.length >= 16) {
    candidates.push({ id: "v2", generated: dedicated });
  }

  // Secret sesi mendukung banyak kunci (dipisah koma) saat rotasi.
  for (const name of AUTH_ENV_KEYS) {
    for (const part of (process.env[name] ?? "").split(",")) {
      const secret = part.trim();
      if (secret.length >= 16) candidates.push({ id: "v1", generated: secret });
    }
  }

  // Fallback darurat eksplisit (mis. nilai lama yang dipindah dari env sesi).
  for (const part of (process.env.LEGACY_INTEGRATIONS_ENCRYPTION_KEY ?? "").split(",")) {
    const secret = part.trim();
    if (secret.length >= 16) candidates.push({ id: "v1", generated: secret });
  }

  const seen = new Set<string>();
  return candidates.filter((key) => {
    if (!key.generated || seen.has(key.generated)) return false;
    seen.add(key.generated);
    return true;
  });
}

export function sealSecret(plain: string): string {
  const [primary] = candidateKeys();
  if (!primary) {
    throw new Error("Kunci enkripsi server belum dikonfigurasi.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive(primary.generated), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    primary.id,
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

function tryOpen(sealed: string, secret: string): string | null {
  try {
    const [version, ivPart, tagPart, dataPart] = sealed.split(":");
    if ((version !== "v1" && version !== "v2") || !ivPart || !tagPart || !dataPart) {
      return null;
    }

    const decipher = createDecipheriv(
      "aes-256-gcm",
      derive(secret),
      Buffer.from(ivPart, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));

    return Buffer.concat([
      decipher.update(Buffer.from(dataPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

/** Mendekripsi dengan kunci yang cocok. Mengembalikan null bila tak ada yang cocok. */
export function openSecret(sealed: string): string | null {
  if (!sealed) return null;
  for (const key of candidateKeys()) {
    const opened = tryOpen(sealed, key.generated);
    if (opened !== null) return opened;
  }
  return null;
}
