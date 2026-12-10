// cloudinary:doctor — verifikasi kredensial Cloudinary (READ-ONLY).
//
// Cara pakai:
//   npm run cloudinary:doctor                                   # pakai .env.local
//   CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=... npm run cloudinary:doctor
//
// Hanya memanggil endpoint ping/usage; tidak mengunggah atau mengubah aset.
// Nilai rahasia tidak pernah dicetak.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { v2 as cloudinary } from "cloudinary";

function loadLocalEnv() {
  const filePath = join(process.cwd(), ".env.local");
  if (!existsSync(filePath)) return;

  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadLocalEnv();

const RESET = "\x1b[0m";
const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";

const KEYS = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];

function inspect(name) {
  const raw = process.env[name] ?? "";
  const trimmed = raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
  return {
    value: trimmed,
    present: Boolean(trimmed),
    rawLength: raw.length,
    length: trimmed.length,
    needsCleanup: raw !== trimmed,
  };
}

const meta = Object.fromEntries(KEYS.map((key) => [key, inspect(key)]));

console.log("=== cloudinary:doctor — verifikasi kredensial (read-only) ===\n");
console.log(
  JSON.stringify(
    {
      cloudName: meta.CLOUDINARY_CLOUD_NAME.value
        ? `${meta.CLOUDINARY_CLOUD_NAME.value.slice(0, 3)}***`
        : "(kosong)",
      apiKeyLength: meta.CLOUDINARY_API_KEY.length,
      apiSecretLength: meta.CLOUDINARY_API_SECRET.length,
      missing: KEYS.filter((key) => !meta[key].present),
      whitespaceOrQuotesDetected: KEYS.filter((key) => meta[key].needsCleanup),
    },
    null,
    2,
  ),
);

const missing = KEYS.filter((key) => !meta[key].present);
if (missing.length) {
  console.error(`\n${RED}GAGAL${RESET}: variabel belum diisi: ${missing.join(", ")}`);
  process.exit(1);
}

cloudinary.config({
  cloud_name: meta.CLOUDINARY_CLOUD_NAME.value,
  api_key: meta.CLOUDINARY_API_KEY.value,
  api_secret: meta.CLOUDINARY_API_SECRET.value,
  secure: true,
});

function classify(error) {
  const httpCode =
    typeof error?.http_code === "number"
      ? error.http_code
      : typeof error?.error?.http_code === "number"
        ? error.error.http_code
        : null;
  const message = String(error?.error?.message ?? error?.message ?? error ?? "");
  const haystack = message.toLowerCase();

  if (/invalid signature/.test(haystack)) return { kind: "signature", httpCode };
  if (
    httpCode === 401 ||
    httpCode === 403 ||
    /invalid credential|unknown api key|api_secret|api secret|cloud_name|must supply|disabled/.test(haystack)
  )
    return { kind: "auth", httpCode };
  if (httpCode === 420 || httpCode === 429 || /rate limit/.test(haystack))
    return { kind: "rate_limit", httpCode };
  if (/enotfound|eai_again|econn|etimedout|socket|network|timeout/.test(haystack))
    return { kind: "network", httpCode };
  return { kind: "unknown", httpCode };
}

const HINTS = {
  auth: "Cloud name / API key / API secret tidak cocok dengan akun Cloudinary. Salin ulang dari Dashboard Cloudinary.",
  signature: "API secret tidak cocok dengan API key. Ambil ulang pasangan key-secret dari Cloudinary.",
  rate_limit: "Permintaan dibatasi Cloudinary. Coba lagi beberapa saat.",
  network: "Server ini tidak dapat menjangkau api.cloudinary.com.",
  unknown: "Penyebab tidak dikenali; lihat pesan error yang disamarkan di atas.",
};

try {
  const ping = await cloudinary.api.ping();
  console.log(
    `\n${GREEN}KONEKSI BERHASIL${RESET}: ${JSON.stringify(ping)} (cloud ${meta.CLOUDINARY_CLOUD_NAME.value.slice(0, 3)}***)`,
  );
  console.log(`${GREEN}Kredensial yang diuji valid untuk unggah bertanda tangan.${RESET}`);
} catch (error) {
  const { kind, httpCode } = classify(error);
  console.error(`\n${RED}KONEKSI GAGAL${RESET} [${kind}]${httpCode ? ` HTTP ${httpCode}` : ""}`);
  console.error(`Hint: ${HINTS[kind]}`);
  process.exitCode = 1;
}
