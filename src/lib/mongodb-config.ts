import "server-only";

export const DEFAULT_DB_NAME = "kspm_unipi";

const MONGO_URI_PATTERN = /^mongodb(\+srv)?:\/\//i;

/**
 * Nilai environment di dashboard hosting sering ikut menyertakan spasi atau
 * tanda kutip saat di-paste, sehingga connection string gagal dipakai.
 */
export function normalizeMongoUri(raw: string | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || DEFAULT_DB_NAME;
}

export function getMongoUriScheme(
  uri: string,
): "mongodb" | "mongodb+srv" | "unknown" {
  if (/^mongodb\+srv:\/\//i.test(uri)) return "mongodb+srv";
  if (/^mongodb:\/\//i.test(uri)) return "mongodb";
  return "unknown";
}

export function hasDbNameInUri(uri: string): boolean {
  return /^mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/i.test(uri);
}

export function getMongoAuthSource(uri: string): string {
  try {
    const parsed = new URL(uri.replace(/^mongodb(\+srv)?/i, "http"));
    return parsed.searchParams.get("authSource")?.trim() || "default";
  } catch {
    return "default";
  }
}

/**
 * Deskripsi target koneksi yang aman dicatat ke log. Tidak pernah memuat
 * password atau connection string utuh; hanya metadata yang cukup untuk
 * membedakan salah kredensial, salah host, atau salah database.
 */
export interface MongoUriTarget {
  present: boolean;
  scheme: "mongodb" | "mongodb+srv" | "unknown";
  host: string;
  username: string;
  usernameLength: number;
  passwordLength: number;
  passwordNeedsEncoding: boolean;
  database: string;
  authSource: string;
  paramKeys: string[];
  uriLength: number;
}

const EMPTY_TARGET: MongoUriTarget = {
  present: false,
  scheme: "unknown",
  host: "",
  username: "",
  usernameLength: 0,
  passwordLength: 0,
  passwordNeedsEncoding: false,
  database: "",
  authSource: "default",
  paramKeys: [],
  uriLength: 0,
};

function maskUsername(value: string): string {
  if (!value) return "(none)";
  if (value.length <= 2) return `${value[0] ?? ""}***`;
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}

export function describeMongoUriTarget(raw: string | undefined): MongoUriTarget {
  const uri = normalizeMongoUri(raw);
  if (!uri) return EMPTY_TARGET;

  try {
    const parsed = new URL(uri.replace(/^mongodb(\+srv)?/i, "http"));
    const password = decodeURIComponent(parsed.password ?? "");

    return {
      present: true,
      scheme: getMongoUriScheme(uri),
      host: parsed.host,
      username: maskUsername(parsed.username),
      usernameLength: parsed.username.length,
      passwordLength: password.length,
      // Karakter ini wajib di-encode (percent). Bila muncul literal pada
      // segmen password, nilai dari dashboard hosting kemungkinan belum
      // di-escape sehingga parsing userinfo salah.
      passwordNeedsEncoding: /[@:/?#[\]%]/.test(password),
      database: parsed.pathname.replace(/^\//, "") || "",
      authSource: parsed.searchParams.get("authSource")?.trim() || "default",
      paramKeys: [...parsed.searchParams.keys()],
      uriLength: uri.length,
    };
  } catch {
    return { ...EMPTY_TARGET, present: true, scheme: getMongoUriScheme(uri), uriLength: uri.length };
  }
}

// Token contoh yang lazim ikut tersalin dari dokumentasi/template
// (mis. `.env.example`). Dibandingkan case-insensitive.
const KNOWN_PLACEHOLDER_TOKENS = [
  "<user>",
  "<username>",
  "<password>",
  "<pass>",
  "<pwd>",
  "<cluster>",
  "<host>",
  "<dbname>",
  "<database>",
  "<db>",
];

/**
 * Nama token placeholder yang terdeteksi pada URI. Aman dicatat karena hanya
 * mengembalikan label seperti "<password>", bukan nilai rahasianya.
 */
export function findPlaceholderTokens(uri: string): string[] {
  const lower = uri.toLowerCase();

  const known = KNOWN_PLACEHOLDER_TOKENS.filter((token) => lower.includes(token));
  if (known.length) return [...new Set(known)];

  // Token generik apa pun berbentuk <...>.
  const generic = uri.match(/<[a-z0-9_.-]+>/gi);
  return generic ? [...new Set(generic.map((token) => token.toLowerCase()))] : [];
}

/** Daftar masalah nama/format variabel; hanya nama, tanpa nilai rahasia. */
export function mongoUriIssues(raw: string | undefined = process.env.MONGODB_URI): string[] {
  const uri = normalizeMongoUri(raw);

  if (!uri) return ["MONGODB_URI"];
  if (!MONGO_URI_PATTERN.test(uri)) return ["MONGODB_URI (format tidak valid)"];

  const placeholders = findPlaceholderTokens(uri);
  if (placeholders.length) {
    return [`MONGODB_URI (masih berisi placeholder: ${placeholders.join(", ")})`];
  }

  // Ada tanda < atau > tetapi bukan token placeholder yang dikenal: biasanya
  // karakter pada username/password yang belum di-percent-encode.
  if (/[<>]/.test(uri)) {
    return ["MONGODB_URI (tanda < atau > pada kredensial belum di-encode)"];
  }

  return [];
}
