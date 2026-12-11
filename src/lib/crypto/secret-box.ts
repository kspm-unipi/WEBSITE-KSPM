import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

/**
 * Enkripsi kredensial integrasi saat disimpan di database (AES-256-GCM).
 * Kunci diturunkan dari secret sesi server sehingga nilai tidak pernah
 * tersimpan sebagai plaintext dan tidak bisa dibaca tanpa secret server.
 */
function encryptionKey(): Buffer {
  const secret = (process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "").trim();
  if (secret.length < 16) {
    throw new Error("Kunci enkripsi server belum dikonfigurasi.");
  }
  return createHash("sha256").update(`kspm-unipi:integrations:${secret}`).digest();
}

export function sealSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

/** Mengembalikan null bila nilai rusak atau secret server telah berubah. */
export function openSecret(sealed: string): string | null {
  try {
    const [version, ivPart, tagPart, dataPart] = sealed.split(":");
    if (version !== "v1" || !ivPart || !tagPart || !dataPart) return null;

    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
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
