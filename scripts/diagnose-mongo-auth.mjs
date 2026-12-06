// db:auth-doctor — uji beberapa varian MONGODB_URI untuk menemukan penyebab
// kegagalan autentikasi Atlas: authSource salah, password belum
// percent-encoded, atau kredensial memang salah.
//
// Cara pakai:
//   npm run db:auth-doctor                                  # pakai .env.local
//   MONGODB_URI="<uri dari Netlify>" npm run db:auth-doctor # uji URI produksi
//
// READ-ONLY: hanya connect + connectionStatus. Password dan URI lengkap
// TIDAK pernah dicetak; hanya metadata tersamarkan.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import mongoose from "mongoose";

// Driver bawaan mongoose; menghindari dependensi langsung yang tidak dideklarasikan.
const { MongoClient } = mongoose.mongo;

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
const DIM = "\x1b[2m";

function mask(value) {
  if (!value) return "(none)";
  if (value.length <= 2) return `${value[0]}***`;
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalize(raw) {
  return (raw ?? "").trim().replace(/^['"]+|['"]+$/g, "").trim();
}

function parse(uri) {
  return new URL(uri.replace(/^mongodb(\+srv)?/i, "http"));
}

function schemeOf(uri) {
  return /^mongodb\+srv:\/\//i.test(uri) ? "mongodb+srv" : "mongodb";
}

function rebuild(base, { encodeCreds = false, authSource } = {}) {
  const url = parse(base);
  if (authSource) url.searchParams.set("authSource", authSource);

  const username = encodeCreds ? encodeURIComponent(safeDecode(url.username)) : url.username;
  const password = encodeCreds ? encodeURIComponent(safeDecode(url.password)) : url.password;
  const credentials = username || password ? `${username}:${password}@` : "";
  const query = url.searchParams.toString();
  return `${schemeOf(base)}://${credentials}${url.host}${url.pathname}${query ? `?${query}` : ""}`;
}

function classify(error) {
  const name = String(error?.name ?? "UnknownError");
  const code = error?.code != null ? String(error.code) : "";
  const message = String(error?.message ?? "");
  const haystack = `${name} ${code} ${message}`.toLowerCase();

  if (/enotfound|eai_again|querysrv|getaddrinfo/.test(haystack)) return "dns";
  if (/\b(18|8000)\b/.test(code) || /authentication failed|bad auth|scram|sasl|invalid credential/.test(haystack))
    return "auth";
  if (/\b13\b/.test(code) || /not authorized|unauthorized|not allowed to/.test(haystack))
    return "authorization";
  if (/ssl|tls|certificate|self[- ]signed/.test(haystack)) return "tls";
  if (/econnrefused|ehostunreach|enetunreach|econnreset|connection refused/.test(haystack)) return "network";
  if (/serverselection|timed out|etimedout|timeout/.test(haystack)) return "timeout";
  return "unknown";
}

async function probe(uri) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    maxPoolSize: 1,
  });

  const started = Date.now();
  try {
    await client.connect();
    const status = await client.db("admin").command({ connectionStatus: 1 });
    const auth = status?.authInfo ?? {};
    return {
      ok: true,
      ms: Date.now() - started,
      users: (auth.authenticatedUsers ?? []).map((u) => ({ user: mask(u.user), db: u.db })),
      roles: (auth.authenticatedUserRoles ?? []).map((r) => ({ role: r.role, db: r.db })),
    };
  } catch (error) {
    return {
      ok: false,
      ms: Date.now() - started,
      kind: classify(error),
      code: error?.code != null ? String(error.code) : null,
    };
  } finally {
    await client.close().catch(() => undefined);
  }
}

const base = normalize(process.env.MONGODB_URI);

if (!base) {
  console.error(`${RED}MONGODB_URI tidak diset.${RESET}`);
  process.exit(1);
}

console.log("=== db:auth-doctor — uji varian autentikasi MongoDB (read-only) ===\n");

const parsed = parse(base);
const currentAuthSource = parsed.searchParams.get("authSource")?.trim() || "default";
const dbInPath = parsed.pathname.replace(/^\//, "");

console.log("Target yang diuji (aman dicetak):");
console.log(
  JSON.stringify(
    {
      scheme: schemeOf(base),
      host: parsed.host,
      username: mask(parsed.username),
      passwordLength: safeDecode(parsed.password ?? "").length,
      passwordNeedsEncoding: /[@:/?#[\]%]/.test(safeDecode(parsed.password ?? "")),
      databaseInPath: dbInPath || "(none)",
      authSource: currentAuthSource,
      paramKeys: [...parsed.searchParams.keys()],
    },
    null,
    2,
  ),
);

const variants = [{ label: "as-is", uri: base }];
const addVariant = (label, uri) => {
  if (uri && !variants.some((variant) => variant.uri === uri)) {
    variants.push({ label, uri });
  }
};

if (currentAuthSource !== "admin") {
  addVariant("authSource=admin", rebuild(base, { authSource: "admin" }));
}
if (dbInPath && dbInPath !== "admin" && currentAuthSource === "default") {
  addVariant(`authSource=${dbInPath}`, rebuild(base, { authSource: dbInPath }));
}
const encoded = rebuild(base, { encodeCreds: true });
if (encoded !== base) {
  addVariant("kredensial percent-encoded", encoded);
  if (currentAuthSource !== "admin") {
    addVariant("encoded + authSource=admin", rebuild(base, { encodeCreds: true, authSource: "admin" }));
  }
}

console.log(`\nMenguji ${variants.length} varian...\n`);

const results = [];
for (const variant of variants) {
  const result = await probe(variant.uri);
  results.push({ ...variant, result });
  const detail = result.ok
    ? `${GREEN}BERHASIL${RESET} ${DIM}(${result.ms} ms, user ${result.users.map((u) => u.user).join(",") || "-"}, auth db ${result.users.map((u) => u.db).join(",") || "-"})${RESET}`
    : `${RED}GAGAL${RESET} ${DIM}(kind=${result.kind}, code=${result.code ?? "-"}, ${result.ms} ms)${RESET}`;
  console.log(`- ${variant.label.padEnd(32)} ${detail}`);
}

const working = results.filter((entry) => entry.result.ok);
const asIs = results.find((entry) => entry.label === "as-is");

console.log("");
if (asIs?.result.ok) {
  console.log(
    `${GREEN}Kesimpulan: URI ini VALID.${RESET} Jika produksi tetap gagal, pastikan nilai MONGODB_URI yang sama dipakai pada scope Functions di Netlify (bukan hanya Builds) dan deploy ulang.`,
  );
} else if (working.length) {
  console.log(`${YELLOW}Kesimpulan: URI as-is DITOLAK, tetapi varian berikut berhasil:${RESET}`);
  for (const entry of working) console.log(`  - ${entry.label}`);
  const needsAuthSource = working.some((entry) => entry.label.includes("authSource=admin"));
  const needsEncoding = working.some((entry) => entry.label.includes("encoded"));
  if (needsAuthSource) {
    console.log(
      "\nPerbaikan: tambahkan &authSource=admin pada MONGODB_URI, atau set MONGODB_AUTH_SOURCE=admin di environment (kode memakai nilai ini bila URI tidak memuat authSource).",
    );
  }
  if (needsEncoding) {
    console.log(
      "\nPerbaikan: password memuat karakter khusus; tulis sebagai percent-encoded (%40 untuk @, %3A untuk :, %2F untuk /, %23 untuk #, %25 untuk %).",
    );
  }
} else {
  console.log(
    `${RED}Kesimpulan: semua varian ditolak Atlas.${RESET} Username/password pada URI ini tidak valid. Gunakan URI persis dari .env.local yang sudah terverifikasi, atau reset password database user di Atlas lalu perbarui URI (dengan persetujuan).`,
  );
}

process.exitCode = working.length ? 0 : 1;
