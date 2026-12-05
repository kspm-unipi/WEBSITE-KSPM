// db:doctor — diagnosis koneksi MongoDB Atlas (READ-ONLY).
//
// Cara pakai:
//   npm run db:doctor                      # memakai MONGODB_URI dari .env.local
//   MONGODB_URI="mongodb+srv://..." npm run db:doctor   # menguji URI produksi
//
// Skrip ini TIDAK mengubah data apa pun: hanya connect, ping, dan membaca
// status autentikasi. Password dan URI lengkap TIDAK pernah dicetak.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import mongoose from "mongoose";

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

function maskUsername(value) {
  if (!value) return "(none)";
  return value.length <= 2 ? `${value[0]}***` : `${value.slice(0, 2)}***${value.slice(-2)}`;
}

function redact(text) {
  if (!text) return "";
  let out = String(text);
  const uri = process.env.MONGODB_URI;
  if (uri) out = out.split(uri).join("[REDACTED_URI]");
  out = out.replace(/\/\/[^:@/\s]+:[^@/\s]+@/g, "//[REDACTED_CREDS]@");
  out = out.replace(/(password|pwd|secret|token)=[^&;\s]+/gi, "$1=[REDACTED]");
  return out.split("\n")[0].slice(0, 300);
}

function classify(error) {
  const name = error?.name ?? "UnknownError";
  const code = error?.code != null ? String(error.code) : null;
  const message = String(error?.message ?? "");
  const haystack = `${name} ${code ?? ""} ${message}`.toLowerCase();

  if (/enotfound|eai_again|querysrv|getaddrinfo/.test(haystack)) return "dns";
  if (/\b(18|8000)\b/.test(code ?? "") || /authentication failed|bad auth|scram|sasl|invalid credential/.test(haystack))
    return "auth";
  if (/\b13\b/.test(code ?? "") || /not authorized|unauthorized|not allowed to/.test(haystack))
    return "authorization";
  if (/ssl|tls|certificate|self[- ]signed/.test(haystack)) return "tls";
  if (/econnrefused|ehostunreach|enetunreach|econnreset|connection refused/.test(haystack)) return "network";
  if (/serverselection|timed out|etimedout|timeout/.test(haystack)) return "timeout";
  return "unknown";
}

const HINTS = {
  dns: "Host Atlas tidak ditemukan. Cek ejaan host pada MONGODB_URI.",
  auth: "Username/password pada MONGODB_URI tidak cocok dengan Atlas (Database Access).",
  authorization: "Login berhasil tetapi user tidak berhak atas database tujuan. Cek peran database user.",
  tls: "Negosiasi TLS gagal. Cek opsi ssl/tls pada connection string.",
  network: "Koneksi ditolak. Tambahkan IP keluar Netlify ke Atlas Network Access.",
  timeout: "Waktu habis saat memilih server. Umumnya IP belum diizinkan di Atlas Network Access.",
  unknown: "Penyebab tidak dikenali. Periksa log lengkap fungsi Netlify.",
};

const raw = process.env.MONGODB_URI;

console.log("=== db:doctor — diagnosis koneksi MongoDB (read-only) ===\n");

if (!raw) {
  console.error(`${RED}MONGODB_URI tidak diset.${RESET} Set di .env.local atau lewat environment.`);
  process.exit(1);
}

try {
  const parsed = new URL(raw.replace(/^mongodb(\+srv)?/i, "http"));
  const password = decodeURIComponent(parsed.password ?? "");
  console.log("Target koneksi (aman dicetak):");
  console.log(
    JSON.stringify(
      {
        scheme: /^mongodb\+srv:/.test(raw) ? "mongodb+srv" : "mongodb",
        host: parsed.host,
        username: maskUsername(parsed.username),
        usernameLength: parsed.username.length,
        passwordLength: password.length,
        passwordNeedsEncoding: /[@:/?#[\]%]/.test(password),
        databaseInPath: parsed.pathname.replace(/^\//, "") || "(none)",
        databaseOption: process.env.MONGODB_DB?.trim() || "(default kspm_unipi)",
        authSource: parsed.searchParams.get("authSource") || "(default)",
        paramKeys: [...parsed.searchParams.keys()],
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(`${YELLOW}Peringatan: gagal mem-parsing MONGODB_URI (${redact(error?.message)}).${RESET}`);
}

const dbName = process.env.MONGODB_DB?.trim() || "kspm_unipi";

console.log("\nMenghubungkan (read-only, tanpa mengubah data)...");
const started = Date.now();

try {
  await mongoose.connect(raw, {
    dbName,
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    maxPoolSize: 5,
    bufferCommands: false,
  });

  const pingMs = Date.now() - started;
  const status = await mongoose.connection.db.admin().command({ connectionStatus: 1 });
  const auth = status?.authInfo ?? {};
  const collections = await mongoose.connection.db.listCollections().toArray();
  const admins = await mongoose.connection.db
    .collection("admins")
    .countDocuments()
    .catch(() => null);

  console.log(`\n${GREEN}KONEKSI BERHASIL${RESET} (${pingMs} ms)`);
  console.log(
    JSON.stringify(
      {
        database: mongoose.connection.db.databaseName,
        authenticatedUsers: (auth.authenticatedUsers ?? []).map((u) => ({
          user: maskUsername(u.user),
          db: u.db,
        })),
        roles: (auth.authenticatedUserRoles ?? []).map((r) => ({ role: r.role, db: r.db })),
        collections: collections.map((c) => c.name).sort(),
        adminsCount: admins,
      },
      null,
      2,
    ),
  );

  if (admins === 0) {
    console.log(
      `\n${YELLOW}Peringatan: koleksi 'admins' kosong pada database ini. Login akan gagal dengan 'email/password salah'.${RESET}`,
    );
  }

  await mongoose.disconnect();
} catch (error) {
  const kind = classify(error);
  console.error(`\n${RED}KONEKSI GAGAL${RESET} [${kind}] ${Date.now() - started} ms`);
  console.error(
    JSON.stringify(
      {
        kind,
        name: error?.name,
        code: error?.code != null ? String(error.code) : null,
        labels: error?.errorLabelSet ? [...error.errorLabelSet] : undefined,
        message: redact(error?.message),
        hint: HINTS[kind],
      },
      null,
      2,
    ),
  );
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
}
