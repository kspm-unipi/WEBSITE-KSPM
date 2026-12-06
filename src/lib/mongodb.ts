import "server-only";
import mongoose, { type Mongoose } from "mongoose";
import {
  describeMongoUriTarget,
  getMongoDbName,
  getMongoUriScheme,
  hasAuthSourceParam,
  hasDbNameInUri,
  mongoUriIssues,
  normalizeMongoUri,
  reencodeMongoCredentials,
  type MongoUriTarget,
} from "@/lib/mongodb-config";

const SERVER_SELECTION_TIMEOUT_MS = 8_000;

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
  loggedConfig: boolean;
}

// Cache disimpan di globalThis agar koneksi dipakai ulang saat hot reload
// di development dan antar invocation pada runtime serverless.
const globalWithMongoose = globalThis as typeof globalThis & {
  __kspmMongoose?: MongooseCache;
};

const cached: MongooseCache = globalWithMongoose.__kspmMongoose ?? {
  conn: null,
  promise: null,
  loggedConfig: false,
};

globalWithMongoose.__kspmMongoose = cached;

export class MongoConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MongoConfigurationError";
  }
}

export type MongoFailureKind =
  | "config"
  | "dns"
  | "network"
  | "timeout"
  | "auth"
  | "authorization"
  | "tls"
  | "unknown";

export interface MongoFailureInfo {
  kind: MongoFailureKind;
  name: string;
  code: string | null;
  labels: string[];
  hint: string;
}

const FAILURE_HINTS: Record<MongoFailureKind, string> = {
  config:
    "Environment variable MONGODB_URI tidak valid. Periksa nama variabel, skema mongodb:// atau mongodb+srv://, dan placeholder.",
  dns: "Host Atlas tidak ditemukan (DNS/SRV). Pastikan cluster Atlas aktif dan host pada MONGODB_URI benar.",
  network:
    "Koneksi ke Atlas ditolak atau tidak terjangkau. Tambahkan IP keluar Netlify ke Atlas Network Access.",
  timeout:
    "Waktu seleksi server habis. Umumnya IP Netlify belum diizinkan di Atlas Network Access.",
  auth: "Autentikasi database gagal. Periksa username/password pada MONGODB_URI (bentuk percent-encoded bila memuat karakter khusus) dan authSource database user.",
  authorization:
    "Login berhasil tetapi akses ditolak. Periksa peran database user pada Atlas dan nama database tujuan.",
  tls: "Negosiasi TLS/SSL dengan Atlas gagal. Periksa sertifikat dan opsi TLS pada connection string.",
  unknown: "Penyebab koneksi tidak dikenali. Periksa log fungsi Netlify.",
};

function readErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;

  const record = error as { code?: unknown; cause?: { code?: unknown } };
  const candidates = [record.code, record.cause?.code];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return String(candidate);
    }
  }

  return null;
}

/** Label driver (mis. TransientTransactionError). Tidak memuat kredensial. */
function readErrorLabels(error: unknown): string[] {
  if (!error || typeof error !== "object") return [];

  const labels = (error as { errorLabelSet?: unknown }).errorLabelSet;
  if (labels instanceof Set) return [...labels].map(String);

  const record = error as { labels?: unknown; cause?: { errorLabelSet?: unknown } };
  const fallback = record.cause?.errorLabelSet ?? record.labels;
  if (fallback instanceof Set) return [...fallback].map(String);
  if (Array.isArray(fallback)) return fallback.map(String);

  return [];
}

/**
 * Mengubah error koneksi menjadi klasifikasi aman. Pesan asli tidak pernah
 * dikembalikan karena dapat memuat URI, username, atau password.
 */
export function describeMongoFailure(error: unknown): MongoFailureInfo {
  if (error instanceof MongoConfigurationError) {
    return {
      kind: "config",
      name: error.name,
      code: null,
      labels: [],
      hint: FAILURE_HINTS.config,
    };
  }

  const name = error instanceof Error ? error.name : "UnknownError";
  const message = error instanceof Error ? error.message : String(error ?? "");
  const code = readErrorCode(error);
  const labels = readErrorLabels(error);
  const haystack = `${name} ${code ?? ""} ${message}`.toLowerCase();

  let kind: MongoFailureKind = "unknown";

  if (/enotfound|eai_again|querysrv|getaddrinfo/.test(haystack)) {
    kind = "dns";
  } else if (
    /\b(18|8000)\b/.test(code ?? "") ||
    /authentication failed|bad auth|auth failed|scram|sasl|invalid credential/.test(
      haystack,
    )
  ) {
    kind = "auth";
  } else if (
    // Kode 13 = Unauthorized: kredensial benar tetapi tidak berhak atas
    // database/aksi. Dibedakan agar tidak salah mengarahkan ke reset password.
    /\b13\b/.test(code ?? "") ||
    /not authorized|unauthorized|not allowed to|requires authentication/.test(
      haystack,
    )
  ) {
    kind = "authorization";
  } else if (/ssl|tls|certificate|self[- ]signed/.test(haystack)) {
    kind = "tls";
  } else if (
    /econnrefused|ehostunreach|enetunreach|econnreset|connection refused|connection reset/.test(
      haystack,
    )
  ) {
    kind = "network";
  } else if (
    /serverselection|serverselectionerror|timed out|etimedout|timeout/.test(
      haystack,
    )
  ) {
    kind = "timeout";
  }

  return { kind, name, code, labels, hint: FAILURE_HINTS[kind] };
}

function logMongoConfigOnce(uri: string, dbName: string) {
  if (cached.loggedConfig) return;
  cached.loggedConfig = true;

  const aliasNames = ["MONGO_URI", "MONGODB_URL", "MONGO_URL", "DATABASE_URL"].filter(
    (key) => Boolean(process.env[key]?.trim()),
  );

  const target = describeMongoUriTarget(uri);

  console.info("[mongodb] runtime config", {
    uriVariable: "MONGODB_URI",
    uriSet: true,
    uriScheme: getMongoUriScheme(uri),
    dbNameInUri: hasDbNameInUri(uri),
    dbName,
    target,
    aliasVariablesDetected: aliasNames.length ? aliasNames : undefined,
  });
}

export interface MongoFailureLogContext {
  dbName: string;
  target?: MongoUriTarget;
}

function logConnectionFailure(error: unknown, context: MongoFailureLogContext) {
  const failure = describeMongoFailure(error);

  console.error("[mongodb] koneksi gagal", {
    kind: failure.kind,
    name: failure.name,
    code: failure.code,
    labels: failure.labels.length ? failure.labels : undefined,
    hint: failure.hint,
    dbName: context.dbName,
    uriScheme: getMongoUriScheme(normalizeMongoUri(process.env.MONGODB_URI)),
    target: context.target ?? describeMongoUriTarget(process.env.MONGODB_URI),
    serverSelectionTimeoutMs: SERVER_SELECTION_TIMEOUT_MS,
  });
}

type ConnectOptions = NonNullable<Parameters<typeof mongoose.connect>[1]>;

function buildConnectOptions(
  uri: string,
  dbName: string,
  authSourceEnv?: string,
): ConnectOptions {
  const options: ConnectOptions = {
    dbName,
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    connectTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    maxPoolSize: 10,
    bufferCommands: false,
  };

  // Alternatif pengaturan authSource lewat environment, tanpa menyunting URI.
  if (authSourceEnv && !hasAuthSourceParam(uri)) {
    options.authSource = authSourceEnv;
  }

  return options;
}

interface ConnectAttempt {
  label: string;
  uri: string;
  options: ConnectOptions;
}

function buildConnectAttempts(
  uri: string,
  dbName: string,
  target: MongoUriTarget,
  authSourceEnv?: string,
): ConnectAttempt[] {
  const baseOptions = buildConnectOptions(uri, dbName, authSourceEnv);
  const effectiveAuthSource = authSourceEnv ?? target.authSource;
  const canUseAdmin = effectiveAuthSource !== "admin";

  const attempts: ConnectAttempt[] = [{ label: "uri as-is", uri, options: baseOptions }];

  // Atlas membuat database user pada auth DB "admin" secara default. Bila URI
  // memakai authSource lain (atau tidak eksplisit), kegagalan auth dicoba
  // ulang dengan admin tanpa mengubah kredensial.
  if (canUseAdmin) {
    attempts.push({
      label: "authSource=admin",
      uri,
      options: { ...baseOptions, authSource: "admin" },
    });
  }

  // Password yang baru diganti sering memuat karakter khusus dan tersimpan
  // mentah di dashboard hosting; driver lalu memparsingnya salah.
  const reencoded = reencodeMongoCredentials(uri);
  if (reencoded) {
    attempts.push({ label: "kredensial percent-encoded", uri: reencoded, options: baseOptions });
    if (canUseAdmin) {
      attempts.push({
        label: "encoded + authSource=admin",
        uri: reencoded,
        options: { ...baseOptions, authSource: "admin" },
      });
    }
  }

  return attempts;
}

/**
 * Menghubungkan ke Atlas. Hanya kegagalan autentikasi yang dicoba ulang
 * dengan varian konfigurasi turunan (authSource/encoding); DNS, network, dan
 * timeout langsung dilaporkan. Tidak ada kredensial yang dicatat.
 */
async function connectWithAuthFallback(
  uri: string,
  dbName: string,
  target: MongoUriTarget,
  authSourceEnv?: string,
): Promise<Mongoose> {
  const attempts = buildConnectAttempts(uri, dbName, target, authSourceEnv);
  const effectiveAuthSource = authSourceEnv ?? target.authSource;
  let lastError: unknown;

  for (let index = 0; index < attempts.length; index += 1) {
    const attempt = attempts[index];

    try {
      const instance = await mongoose.connect(attempt.uri, attempt.options);
      if (index > 0) {
        console.info("[mongodb] koneksi berhasil setelah percobaan ulang", {
          attempt: attempt.label,
          originalAuthSource: effectiveAuthSource,
          target,
        });
      }
      return instance;
    } catch (error) {
      lastError = error;
      const failure = describeMongoFailure(error);
      const hasNext = index < attempts.length - 1;

      if (failure.kind !== "auth" || !hasNext) break;

      console.warn("[mongodb] autentikasi gagal, mencoba varian koneksi berikutnya", {
        attempt: attempt.label,
        next: attempts[index + 1].label,
        code: failure.code,
        originalAuthSource: effectiveAuthSource,
        target,
      });
      await mongoose.disconnect().catch(() => undefined);
    }
  }

  logConnectionFailure(lastError, { dbName, target });
  throw lastError;
}

/**
 * Koneksi MongoDB untuk kode server-side (route handler, server action,
 * server component). Jangan dipanggil dari komponen client.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const issues = mongoUriIssues();

    if (issues.length) {
      throw new MongoConfigurationError(
        `Konfigurasi database belum lengkap: ${issues.join(", ")}. Set variabel tersebut pada environment runtime hosting.`,
      );
    }

    const uri = normalizeMongoUri(process.env.MONGODB_URI);
    const dbName = getMongoDbName();
    const target = describeMongoUriTarget(uri);

    logMongoConfigOnce(uri, dbName);

    const authSourceEnv = process.env.MONGODB_AUTH_SOURCE?.trim() || undefined;

    cached.promise = (async () => {
      try {
        const instance = await connectWithAuthFallback(uri, dbName, target, authSourceEnv);
        console.info("[mongodb] koneksi berhasil", {
          dbName,
          uriScheme: getMongoUriScheme(uri),
          authSource: authSourceEnv ?? target.authSource,
        });
        return instance;
      } catch (error) {
        cached.promise = null;
        throw error;
      }
    })();
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
