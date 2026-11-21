import "server-only";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;
export const MAX_PASSWORD_LENGTH = 72;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  if (!passwordHash.startsWith("$2")) return Promise.resolve(false);
  return bcrypt.compare(password, passwordHash);
}
