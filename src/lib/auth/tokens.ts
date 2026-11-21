import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

const TOKEN_TTL_MS = 60 * 60 * 1000;

export interface PasswordResetToken {
  token: string;
  hash: string;
  expiresAt: Date;
}

export function createPasswordResetToken(): PasswordResetToken {
  const token = randomBytes(32).toString("hex");

  return {
    token,
    hash: hashPasswordResetToken(token),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
  };
}

export function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isMatchingTokenHash(token: string, storedHash: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(storedHash)) return false;

  const provided = Buffer.from(hashPasswordResetToken(token), "hex");
  const expected = Buffer.from(storedHash, "hex");

  if (provided.length !== expected.length) return false;

  return timingSafeEqual(provided, expected);
}
