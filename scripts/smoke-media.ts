import { readFileSync } from "node:fs";
import { loadLocalEnv } from "./load-env.ts";

loadLocalEnv();

const base = (process.env.SMOKE_BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const cookieJar = new Map<string, string>();
const origin = base;

function captureCookies(response: Response): void {
  const cookies =
    typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];

  for (const cookie of cookies) {
    const [pair] = cookie.split(";");
    const index = pair.indexOf("=");
    if (index > 0) cookieJar.set(pair.slice(0, index), pair.slice(index + 1));
  }
}

const headers = () => ({ cookie: [...cookieJar].map(([k, v]) => `${k}=${v}`).join("; ") });

function pass(condition: boolean, label: string) {
  console.log(`${condition ? "OK " : "GAGAL"} ${label}`);
  if (!condition) process.exitCode = 1;
}

function imageBlob(): Blob {
  const buffer = readFileSync("public/images/articles/ihsg.jpg");
  return new Blob([new Uint8Array(buffer)], { type: "image/jpeg" });
}

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";

  const csrfResponse = await fetch(`${base}/api/auth/csrf`, { headers: headers() });
  captureCookies(csrfResponse);
  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };

  const loginResponse = await fetch(`${base}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", ...headers() },
    body: new URLSearchParams({
      csrfToken,
      email,
      password,
      callbackUrl: `${base}/admin`,
      json: "true",
    }),
  });
  captureCookies(loginResponse);

  const sessionCheck = await fetch(`${base}/api/auth/session`, { headers: headers() });
  const sessionJson = (await sessionCheck.json()) as { user?: { email?: string } };
  pass(Boolean(sessionJson.user?.email), "sesi login aktif");

  const unauth = await fetch(`${base}/api/admin/media`);
  pass(unauth.status === 401, "API media tanpa sesi ditolak (401)");

  const mediaPage = await fetch(`${base}/admin/media`, { headers: headers() });
  const mediaHtml = await mediaPage.text();
  pass(mediaPage.status === 200, "halaman media 200");
  pass(mediaHtml.includes("Unggah media"), "halaman media menampilkan tombol unggah");

  const list = await fetch(`${base}/api/admin/media?perPage=12`, { headers: headers() });
  const listBody = (await list.json()) as {
    ok: boolean;
    data?: { items?: unknown[]; total?: number; folders?: string[] };
  };
  pass(list.status === 200, "daftar media 200");
  pass(Array.isArray(listBody.data?.items), "daftar media mengembalikan array item");

  const folders = await fetch(`${base}/api/admin/media/folders`, { headers: headers() });
  const folderBody = (await folders.json()) as { ok: boolean; data?: { folders?: string[] } };
  pass(folders.status === 200 && Array.isArray(folderBody.data?.folders), "endpoint folder 200");

  const stamp = Date.now();
  const fileName = `smoke-media-${stamp}.jpg`;
  const form = new FormData();
  form.set("folder", "kspm-unipi/pengujian");
  form.append("files", imageBlob(), fileName);

  const upload = await fetch(`${base}/api/admin/media/upload`, {
    method: "POST",
    headers: { origin, ...headers() },
    body: form,
  });
  const uploadBody = (await upload.json()) as {
    ok: boolean;
    error?: string;
    data?: { items?: { id: string; filename: string; secureUrl: string; publicId: string }[] };
  };
  const asset = uploadBody.data?.items?.[0];
  pass(upload.status === 201 && Boolean(asset?.id), `unggah media 201 (${uploadBody.error ?? "ok"})`);
  pass(
    Boolean(asset?.secureUrl?.startsWith("https://res.cloudinary.com/")),
    "URL aset berasal dari CDN Cloudinary",
  );

  if (!asset) return;

  const search = await fetch(`${base}/api/admin/media?q=${encodeURIComponent(`smoke-media-${stamp}`)}`, {
    headers: headers(),
  });
  const searchBody = (await search.json()) as { data?: { items?: { id: string }[]; total?: number } };
  pass(
    (searchBody.data?.items ?? []).some((item) => item.id === asset.id),
    "pencarian media menemukan aset baru",
  );

  const patch = await fetch(`${base}/api/admin/media/${asset.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ alt: "Ilustrasi pengujian media", caption: "Dibuat oleh smoke test" }),
  });
  const patchBody = (await patch.json()) as { ok: boolean; data?: { alt?: string } };
  pass(patch.status === 200 && patchBody.data?.alt === "Ilustrasi pengujian media", "metadata alt diperbarui");

  const refsEmpty = await fetch(`${base}/api/admin/media/${asset.id}/references`, {
    headers: headers(),
  });
  const refsEmptyBody = (await refsEmpty.json()) as { data?: { references?: unknown[] } };
  pass(
    refsEmpty.status === 200 && (refsEmptyBody.data?.references ?? []).length === 0,
    "aset baru belum dipakai konten lain",
  );

  const crossOrigin = await fetch(`${base}/api/admin/media/${asset.id}`, {
    method: "DELETE",
    headers: { origin: "https://contoh-lain.com", ...headers() },
  });
  pass(crossOrigin.status === 403, "hapus media lintas origin ditolak (403)");

  const remove = await fetch(`${base}/api/admin/media/${asset.id}`, {
    method: "DELETE",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ force: false }),
  });
  pass(remove.status === 200, "hapus media tanpa referensi 200");

  const gone = await fetch(`${base}/api/admin/media/${asset.id}/references`, { headers: headers() });
  pass(gone.status === 404, "media terhapus tidak ditemukan (404)");

  const form2 = new FormData();
  form2.set("folder", "kspm-unipi/pengujian");
  form2.append("files", imageBlob(), `smoke-ref-${stamp}.jpg`);
  const upload2 = await fetch(`${base}/api/admin/media/upload`, {
    method: "POST",
    headers: { origin, ...headers() },
    body: form2,
  });
  const upload2Body = (await upload2.json()) as {
    data?: { items?: { id: string; secureUrl: string }[] };
  };
  const referenced = upload2Body.data?.items?.[0];
  pass(upload2.status === 201 && Boolean(referenced?.id), "unggah aset kedua untuk uji referensi");

  if (!referenced) return;

  const articleCreate = await fetch(`${base}/api/admin/content/artikel`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      title: "Artikel Uji Referensi Media",
      slug: `uji-referensi-media-${stamp}`,
      category: "Edukasi",
      thumbnail: referenced.secureUrl,
      date: new Date().toISOString().slice(0, 10),
      excerpt: "Artikel sementara untuk menguji pengecekan referensi media.",
      author: "Tim Uji",
      authorRole: "Penguji",
      readMinutes: 1,
      content: "Konten uji referensi media.",
      featured: false,
    }),
  });
  const articleBody = (await articleCreate.json()) as { data?: { id?: string } };
  const articleId = articleBody.data?.id ?? "";
  pass(articleCreate.status === 201 && Boolean(articleId), "artikel memakai aset terunggah");

  const refsUsed = await fetch(`${base}/api/admin/media/${referenced.id}/references`, {
    headers: headers(),
  });
  const refsUsedBody = (await refsUsed.json()) as {
    data?: { references?: { module: string; title: string }[] };
  };
  const usedList = refsUsedBody.data?.references ?? [];
  pass(
    usedList.some((reference) => reference.module === "Artikel" && reference.title === "Artikel Uji Referensi Media"),
    "referensi artikel terdeteksi",
  );

  const blocked = await fetch(`${base}/api/admin/media/${referenced.id}`, {
    method: "DELETE",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ force: false }),
  });
  const blockedBody = (await blocked.json()) as { details?: { references?: unknown[] } };
  pass(blocked.status === 409, "hapus media yang masih dipakai ditolak (409)");
  pass((blockedBody.details?.references ?? []).length > 0, "respons 409 menyertakan daftar referensi");

  const forced = await fetch(`${base}/api/admin/media/${referenced.id}`, {
    method: "DELETE",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ force: true }),
  });
  pass(forced.status === 200, "hapus paksa dengan referensi disetujui 200");

  if (articleId) {
    const cleanup = await fetch(`${base}/api/admin/content/artikel/${articleId}`, {
      method: "DELETE",
      headers: { origin, ...headers() },
    });
    pass(cleanup.status === 200, "artikel uji referensi dibersihkan");
  }

  const badType = new FormData();
  badType.append("files", new Blob(["bukan gambar"], { type: "text/plain" }), "catatan.txt");
  const reject = await fetch(`${base}/api/admin/media/upload`, {
    method: "POST",
    headers: { origin, ...headers() },
    body: badType,
  });
  pass(reject.status === 415, "berkas non-gambar ditolak (415)");
}

main().catch((error: unknown) => {
  console.error("smoke media gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
