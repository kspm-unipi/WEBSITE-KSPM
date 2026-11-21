import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Memuat .env.local untuk skrip CLI. File ini tidak pernah dibaca
 * oleh browser. Nilai tidak pernah dicetak ke log.
 */
export function loadLocalEnv(): void {
  const filePath = join(process.cwd(), ".env.local");
  if (!existsSync(filePath)) return;

  const content = readFileSync(filePath, "utf8");

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const separator = line.indexOf("=");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    if (!key || process.env[key] !== undefined) continue;

    let value = line.slice(separator + 1).trim();
    const quoted =
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"));

    if (quoted && value.length >= 2) value = value.slice(1, -1);
    process.env[key] = value;
  }
}
