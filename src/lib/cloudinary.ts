import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import {
  resolveCloudinaryCredentials,
  type CloudinaryCredentials,
} from "./cloudinary-settings";

let configuredFingerprint: string | null = null;
let configLock: Promise<void> = Promise.resolve();

function applyConfig(creds: CloudinaryCredentials) {
  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
  });
  configuredFingerprint = `${creds.cloudName}|${creds.apiKey}|${creds.apiSecret}`;
}

async function resolveCompleteCredentials(): Promise<CloudinaryCredentials> {
  const creds = await resolveCloudinaryCredentials();

  if (!creds.cloudName || !creds.apiKey || !creds.apiSecret) {
    throw new Error(
      "Cloudinary belum dikonfigurasi. Isi kredensial pada menu Pengaturan Integrasi.",
    );
  }

  return creds;
}

/**
 * Konfigurasi Cloudinary terpusat: environment (CLOUDINARY_*) adalah sumber
 * kebenaran; record database terenkripsi hanya cadangan bila env belum lengkap.
 * Nilai di-cache per fingerprint agar perubahan env langsung dipakai.
 *
 * SDK hanya punya satu konfigurasi global, jadi permintaan yang menandatangani
 * upload/hapus/rename diserialkan lewat `configLock`. Tes Koneksi menulis
 * konfigurasi sementara, dan tanpa lock itu bisa menimpa kredensial milik
 * upload yang sedang berjalan (penyebab 401 acak di produksi).
 */
function withConfigLock<T>(task: () => Promise<T>): Promise<T> {
  const run = configLock.then(task, task);
  configLock = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function ensureConfigured() {
  const creds = await resolveCompleteCredentials();
  const fingerprint = `${creds.cloudName}|${creds.apiKey}|${creds.apiSecret}`;
  if (configuredFingerprint !== fingerprint) applyConfig(creds);
  return cloudinary;
}

/** Jalankan operasi SDK dengan kredensial terkunci agar tidak tertimpa tes. */
export async function withCloudinary<T>(
  task: (api: typeof cloudinary) => Promise<T>,
): Promise<T> {
  return withConfigLock(async () => {
    const api = await ensureConfigured();
    return task(api);
  });
}

export async function hasCloudinaryConfig(): Promise<boolean> {
  try {
    const creds = await resolveCloudinaryCredentials();
    return Boolean(creds.cloudName && creds.apiKey && creds.apiSecret);
  } catch {
    return false;
  }
}

/** PNG 1x1 minimal yang valid agar Cloudinary memeriksa izin `create`. */
const PERMISSION_PROBE_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

/**
 * Verifikasi izin upload tanpa membuat aset. Cloudinary mengecek izin `create`
 * sebelum menyimpan; dengan PNG valid, akun tanpa izin mengembalikan 403
 * "missing permissions (actions=[\"create\"])" dan tidak ada aset tercipta.
 */
async function assertUploadPermission(): Promise<void> {
  const config = cloudinary.config();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "kspm-unipi/__permission_probe__";
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    config.api_secret ?? "",
  );
  const form = new FormData();
  form.set("file", `data:image/png;base64,${PERMISSION_PROBE_PNG}`);
  form.set("api_key", config.api_key ?? "");
  form.set("timestamp", String(timestamp));
  form.set("signature", signature);
  form.set("folder", folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloud_name}/image/upload`;
  const response = await fetch(endpoint, { method: "POST", body: form });

  // 2xx = unggahan sungguhan berhasil (izin ada). 403/401 = izin/kredensial
  // ditolak. Status lain (mis. 400) tidak membuktikan izin; abaikan sebagai
  // gangguan sementara agar tes tidak menghasilkan positif/negatif palsu.
  if (response.ok || (response.status !== 401 && response.status !== 403)) return;

  const payload = (await response.json().catch(() => null)) as
    | { error?: { message?: string } }
    | null;
  const message = payload?.error?.message ?? "Cloudinary menolak permintaan.";
  const error = new Error(message) as Error & {
    http_code?: number;
    error?: { message?: string; http_code?: number };
  };
  error.http_code = response.status;
  error.error = { message, http_code: response.status };
  throw error;
}

/**
 * Ping Cloudinary dengan kredensial kandidat. Berjalan di bawah lock yang sama
 * dengan upload sehingga kredensial sementara tidak pernah tertukar dengan
 * permintaan lain; setelah selesai konfigurasi aktif selalu dipulihkan.
 */
export async function testCloudinaryCredentials(
  creds: CloudinaryCredentials,
): Promise<void> {
  await withConfigLock(async () => {
    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
      secure: true,
    });

    try {
      await cloudinary.api.ping();
      await assertUploadPermission();
    } finally {
      // null memaksa applyConfig berikutnya menulis ulang kredensial aktif.
      configuredFingerprint = null;
    }
  });
}

export type CloudinaryFailureKind =
  | "config"
  | "auth"
  | "permission"
  | "signature"
  | "rate_limit"
  | "network"
  | "unknown";

export interface CloudinaryFailureInfo {
  kind: CloudinaryFailureKind;
  httpCode: number | null;
  name: string;
  message: string;
}

export const CLOUDINARY_FAILURE_MESSAGES: Record<CloudinaryFailureKind, string> = {
  config:
    "Konfigurasi Cloudinary belum lengkap. Isi Cloud Name, API Key, dan API Secret pada Pengaturan Integrasi.",
  auth: "Kredensial Cloudinary ditolak (HTTP 401/403). Periksa API Key dan API Secret pada Pengaturan Integrasi.",
  permission:
    "Kredensial Cloudinary valid, tetapi API Key tidak punya izin yang dibutuhkan (upload butuh izin create). Periksa Cloudinary Console → Settings → Access Keys (izin/role API Key) atau pastikan akun masih aktif & tidak dibatasi.",
  signature:
    "Tanda tangan permintaan Cloudinary tidak valid. Periksa kembali API Key dan API Secret.",
  rate_limit:
    "Kuota atau batas permintaan Cloudinary tercapai. Coba lagi beberapa saat lagi.",
  network: "Server tidak dapat menjangkau Cloudinary. Periksa koneksi jaringan.",
  unknown: "Cloudinary menolak permintaan. Periksa konfigurasi integrasi.",
};

export function cloudinaryFailureStatus(kind: CloudinaryFailureKind): number {
  switch (kind) {
    case "config":
    case "permission":
      return 503;
    case "rate_limit":
      return 429;
    case "network":
      return 504;
    default:
      return 502;
  }
}

/**
 * Klasifikasi error Cloudinary untuk pesan yang spesifik. Pesan asli hanya
 * dipakai untuk log setelah kredensial disamarkan. SDK membungkus detail di
 * `error.error` ({ message, http_code }), bukan di properti teratas.
 */
export function describeCloudinaryFailure(error: unknown): CloudinaryFailureInfo {
  const record = (error ?? {}) as {
    message?: unknown;
    name?: unknown;
    http_code?: unknown;
    error?: { message?: unknown; http_code?: unknown };
  };

  const nestedMessage = record.error?.message;
  const topMessage = record.message;
  const message =
    typeof topMessage === "string" && topMessage && topMessage !== "[object Object]"
      ? topMessage
      : typeof nestedMessage === "string"
        ? nestedMessage
        : error instanceof Error
          ? error.message
          : String(error ?? "");

  const httpCode =
    typeof record.http_code === "number"
      ? record.http_code
      : typeof record.error?.http_code === "number"
        ? record.error.http_code
        : null;

  const name = typeof record.name === "string" ? record.name : "CloudinaryError";
  const haystack = message.toLowerCase();

  let kind: CloudinaryFailureKind = "unknown";

  if (/belum dikonfigurasi/i.test(haystack)) {
    kind = "config";
  } else if (/missing permissions|not allowed|forbidden due to/.test(haystack)) {
    // 403 izin (mis. action "create" untuk upload). Kredensial valid, jadi
    // jangan disamakan dengan "API Key/Secret salah".
    kind = "permission";
  } else if (/invalid signature/.test(haystack)) {
    kind = "signature";
  } else if (
    httpCode === 401 ||
    /invalid credential|unknown api key|api.?key.*(invalid|disabled)|api_secret|api secret|cloud_name|must supply/.test(
      haystack,
    )
  ) {
    kind = "auth";
  } else if (httpCode === 403) {
    // 403 tanpa detail body (SDK menulis "Server returned unexpected status
    // code - 403"). Kredensial sudah tervalidasi lewat ping, jadi penyebab
    // paling mungkin adalah izin API Key, bukan kredensial salah.
    kind = "permission";
  } else if (
    httpCode === 420 ||
    httpCode === 429 ||
    /rate limit|too many requests/.test(haystack)
  ) {
    kind = "rate_limit";
  } else if (
    /econnrefused|econnreset|econnaborted|enotfound|eai_again|etimedout|socket hang up|network|timedout/.test(
      haystack,
    )
  ) {
    kind = "network";
  }

  return { kind, httpCode, name, message };
}

/** Samarkan nilai kredensial bila SDK/API memantulkannya pada pesan error. */
export function sanitizeCloudinaryMessage(message: string): string {
  const active = cloudinary.config() as {
    cloud_name?: string;
    api_key?: string;
    api_secret?: string;
  };
  const values = [
    process.env.CLOUDINARY_API_SECRET,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_CLOUD_NAME,
    active.api_secret,
    active.api_key,
    active.cloud_name,
  ];

  let sanitized = message;
  for (const value of values) {
    if (value && value.length >= 3) sanitized = sanitized.split(value).join("[redacted]");
  }
  return sanitized.split("\n")[0].slice(0, 240);
}

export function normalizeFolder(folder: string): string {
  const cleaned = folder
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9/_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\/+|\/+$/g, "")
    .slice(0, 200);

  return cleaned || "kspm-unipi";
}

export function buildPublicId(folder: string, originalName: string): string {
  const base = originalName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "gambar";
  const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  return `${normalizeFolder(folder)}/${base}-${unique}`;
}

export interface UploadedAsset {
  publicId: string;
  secureUrl: string;
  filename: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  folder: string;
}

export async function uploadImage(options: {
  buffer: Buffer;
  folder: string;
  originalName: string;
  /** Konversi paksa saat unggah, mis. SVG menjadi PNG. */
  format?: "png";
}): Promise<UploadedAsset> {
  const folder = normalizeFolder(options.folder);
  const publicId = buildPublicId(folder, options.originalName);

  const result = await withCloudinary(
    (api) =>
      new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = api.uploader.upload_stream(
          {
            folder,
            public_id: publicId.slice(folder.length + 1),
            resource_type: "image",
            quality: "auto:good",
            fetch_format: "auto",
            overwrite: false,
            ...(options.format ? { format: options.format } : {}),
          },
          (error, response) => {
            if (error || !response) {
              // Pertahankan objek error asli (http_code, name) agar bisa
              // diklasifikasikan; jangan hanya mengambil message.
              reject(error ?? new Error("Unggah ke Cloudinary gagal."));
              return;
            }
            resolve(response);
          },
        );

        stream.end(options.buffer);
      }),
  );

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    filename: result.public_id.split("/").pop() ?? result.public_id,
    format: result.format ?? "jpg",
    width: result.width,
    height: result.height,
    bytes: result.bytes,
    folder: result.folder ?? folder,
  };
}

export async function destroyAsset(publicId: string): Promise<void> {
  try {
    await withCloudinary((api) =>
      api.uploader.destroy(publicId, { resource_type: "image", invalidate: true }),
    );
  } catch (error) {
    const failure = describeCloudinaryFailure(error);
    console.error("[cloudinary] gagal menghapus aset:", {
      kind: failure.kind,
      httpCode: failure.httpCode,
      message: sanitizeCloudinaryMessage(failure.message),
    });
    throw tagCloudinaryError("Gagal menghapus aset dari Cloudinary.", failure);
  }
}

/** Error ber-tag agar lapisan atas bisa memetakan pesan/status tanpa nilai rahasia. */
function tagCloudinaryError(
  message: string,
  failure: CloudinaryFailureInfo,
): Error {
  const err = new Error(message) as Error & {
    cloudinaryKind?: CloudinaryFailureKind;
    httpCode?: number | null;
  };
  err.cloudinaryKind = failure.kind;
  err.httpCode = failure.httpCode;
  return err;
}

/** Mengambil public ID dari URL Cloudinary milik akun ini. */
export function cloudinaryPublicIdFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "res.cloudinary.com") return null;

    const marker = "/image/upload/";
    const markerIndex = parsed.pathname.indexOf(marker);
    if (markerIndex === -1) return null;

    const segments = parsed.pathname
      .slice(markerIndex + marker.length)
      .split("/")
      .filter(Boolean);

    if (segments[0] && /^v\d+$/.test(segments[0])) segments.shift();

    // Lewati segmen transformasi seperti f_auto,q_auto atau w_400.
    while (segments.length > 1 && /^[a-z]{1,3}_[^/]+$/i.test(segments[0])) {
      segments.shift();
    }

    const publicId = segments.join("/").replace(/\.[a-z0-9]+$/i, "");
    return publicId || null;
  } catch {
    return null;
  }
}

export async function renameAsset(options: {
  currentPublicId: string;
  folder: string;
  newName: string;
}): Promise<{ publicId: string; secureUrl: string; filename: string }> {
  const folder = normalizeFolder(options.folder);
  const base = options.newName
    .trim()
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  if (!base) throw new Error("Nama berkas tidak valid.");

  const target = `${folder}/${base}`;

  if (target === options.currentPublicId) {
    return {
      publicId: options.currentPublicId,
      secureUrl: "",
      filename: base,
    };
  }

  const result = await withCloudinary((api) =>
    api.uploader.rename(options.currentPublicId, target, {
      overwrite: false,
      invalidate: true,
      resource_type: "image",
    }),
  ).catch((error: unknown) => {
      const failure = describeCloudinaryFailure(error);
      console.error("[cloudinary] gagal mengganti nama aset:", {
        kind: failure.kind,
        httpCode: failure.httpCode,
        message: sanitizeCloudinaryMessage(failure.message),
      });
      if (failure.kind === "auth" || failure.kind === "signature" || failure.kind === "config") {
        throw tagCloudinaryError(CLOUDINARY_FAILURE_MESSAGES[failure.kind], failure);
      }
      if (/already exists/i.test(failure.message)) {
        const conflict = new Error(
          "Nama berkas sudah dipakai aset lain. Gunakan nama berbeda.",
        ) as Error & { cloudinaryStatus?: number };
        conflict.cloudinaryStatus = 409;
        throw conflict;
      }
      throw tagCloudinaryError("Gagal mengganti nama aset di Cloudinary.", failure);
    });

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    filename: result.public_id.split("/").pop() ?? base,
  };
}

export async function listCloudinaryFolders(): Promise<string[]> {
  if (!(await hasCloudinaryConfig())) return [];

  try {
    return await withCloudinary(async (api) => {
      const root = (await api.api.root_folders()) as { folders?: { name: string }[] };
      const rootNames = (root.folders ?? []).map((folder) => folder.name);
      const container = rootNames.includes("kspm-unipi") ? "kspm-unipi" : rootNames[0];
      if (!container) return [];

      const sub = (await api.api.sub_folders(container)) as {
        folders?: { path: string }[];
      };
      return [container, ...(sub.folders ?? []).map((folder) => folder.path)];
    });
  } catch (error) {
    const failure = describeCloudinaryFailure(error);
    const message = sanitizeCloudinaryMessage(failure.message);
    // Kesalahan autentikasi/kredensial harus terlihat (bukan disembunyikan
    // sebagai daftar folder kosong); gangguan lain cukup dicatat.
    if (failure.kind === "auth" || failure.kind === "signature" || failure.kind === "config") {
      console.error("[cloudinary] gagal membaca folder (kredensial):", {
        kind: failure.kind,
        httpCode: failure.httpCode,
        message,
      });
      throw tagCloudinaryError(CLOUDINARY_FAILURE_MESSAGES[failure.kind], failure);
    }

    console.warn("[cloudinary] gagal membaca folder:", { kind: failure.kind, message });
    return [];
  }
}

export async function createCloudinaryFolder(folder: string): Promise<string> {
  const normalized = normalizeFolder(folder);

  await withCloudinary((api) => api.api.create_folder(normalized)).catch(
    (error: unknown) => {
      const failure = describeCloudinaryFailure(error);
      if (/already exists/i.test(failure.message)) return;

      const message = sanitizeCloudinaryMessage(failure.message);
      console.error("[cloudinary] gagal membuat folder:", {
        kind: failure.kind,
        httpCode: failure.httpCode,
        message,
      });

      throw tagCloudinaryError(
        failure.kind === "auth" || failure.kind === "signature" || failure.kind === "config"
          ? CLOUDINARY_FAILURE_MESSAGES[failure.kind]
          : "Gagal membuat folder di Cloudinary.",
        failure,
      );
    },
  );

  return normalized;
}
