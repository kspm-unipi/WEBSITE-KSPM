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

interface ContentResponse {
  ok: boolean;
  data?: { id: string; status?: string; record?: Record<string, unknown> };
}

interface PublicPage {
  status: number;
  html: string;
}

async function publicPage(path: string): Promise<PublicPage> {
  const response = await fetch(`${base}${path}`, { headers: { "cache-control": "no-cache" } });
  return { status: response.status, html: await response.text() };
}

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const stamp = Date.now();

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

  async function createBanner(title: string, body: Record<string, unknown>): Promise<string> {
    const response = await fetch(`${base}/api/admin/content/banner`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, ...headers() },
      body: JSON.stringify({
        title,
        image: "/images/programs/sekolah-pasar-modal.jpg",
        order: 0,
        active: true,
        ...body,
      }),
    });
    const payload = (await response.json()) as ContentResponse;
    pass(response.status === 201 && Boolean(payload.data?.id), `create banner 201 (${title})`);
    pass(payload.data?.status === "draft", `banner baru berstatus draft (${title})`);
    return payload.data?.id ?? "";
  }

  async function publish(id: string): Promise<number> {
    const response = await fetch(`${base}/api/admin/content/banner/${id}/workflow`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, ...headers() },
      body: JSON.stringify({ action: "publish" }),
    });
    return response.status;
  }

  async function remove(id: string): Promise<number> {
    const response = await fetch(`${base}/api/admin/content/banner/${id}`, {
      method: "DELETE",
      headers: { origin, ...headers() },
    });
    return response.status;
  }

  /* ---------------- validasi tautan ---------------- */
  const unauth = await fetch(`${base}/api/admin/content/banner`);
  pass(unauth.status === 401, "API banner tanpa sesi ditolak (401)");

  const badScript = await fetch(`${base}/api/admin/content/banner`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      title: "SMOKE BANNER tautan javascript",
      image: "/images/programs/sekolah-pasar-modal.jpg",
      link: "javascript:alert(1)",
      placement: "homepage",
      order: 0,
      active: true,
    }),
  });
  pass(badScript.status === 422, "tautan javascript: ditolak (422)");

  const badRelative = await fetch(`${base}/api/admin/content/banner`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      title: "SMOKE BANNER tautan protocol-relative",
      image: "/images/programs/sekolah-pasar-modal.jpg",
      link: "//contoh.test/masuk",
      placement: "homepage",
      order: 0,
      active: true,
    }),
  });
  pass(badRelative.status === 422, "tautan //host asing ditolak (422)");

  const badImage = await fetch(`${base}/api/admin/content/banner`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      title: "SMOKE BANNER gambar tidak valid",
      image: "javascript:alert(1)",
      placement: "homepage",
      order: 0,
      active: true,
    }),
  });
  pass(badImage.status === 422, "aset gambar tidak valid ditolak (422)");

  /* ---------------- banner homepage ---------------- */
  const homeTitle = `SMOKE BANNER homepage ${stamp}`;
  const homeId = await createBanner(homeTitle, {
    placement: "homepage",
    link: "/program-kerja",
  });

  const draftHome = await publicPage("/");
  pass(!draftHome.html.includes(homeTitle), "banner draft belum tampil di homepage");

  pass((await publish(homeId)) === 200, "publish banner homepage 200");

  const publishedHome = await publicPage("/");
  pass(publishedHome.html.includes(homeTitle), "banner homepage tampil setelah publish");
  pass(publishedHome.html.includes('href="/program-kerja"'), "tautan internal banner memakai <Link>");

  const badPatch = await fetch(`${base}/api/admin/content/banner/${homeId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ link: "javascript:alert(1)" }),
  });
  pass(badPatch.status === 422, "PATCH tautan tidak aman ditolak (422)");

  pass((await remove(homeId)) === 200, "hapus banner homepage 200");
  const afterRemove = await publicPage("/");
  pass(!afterRemove.html.includes(homeTitle), "banner hilang dari homepage setelah dihapus");

  /* ---------------- banner halaman tertentu ---------------- */
  const pageTitle = `SMOKE BANNER halaman ${stamp}`;
  const pageId = await createBanner(pageTitle, {
    placement: "page",
    pageSlug: "tentang",
    link: "https://contoh.test/informasi",
  });
  pass((await publish(pageId)) === 200, "publish banner halaman 200");

  const tentang = await publicPage("/tentang");
  pass(tentang.html.includes(pageTitle), "banner tampil di halaman /tentang");
  pass(
    tentang.html.includes('href="https://contoh.test/informasi"') &&
      tentang.html.includes('rel="noopener noreferrer"'),
    "tautan eksternal banner memakai rel aman",
  );

  const galeri = await publicPage("/galeri");
  pass(!galeri.html.includes(pageTitle), "banner pageSlug tidak bocor ke halaman lain");

  pass((await remove(pageId)) === 200, "hapus banner halaman 200");

  /* ---------------- banner global ---------------- */
  const globalTitle = `SMOKE BANNER global ${stamp}`;
  const globalId = await createBanner(globalTitle, { placement: "global" });
  pass((await publish(globalId)) === 200, "publish banner global 200");

  const kontak = await publicPage("/kontak");
  pass(kontak.html.includes(globalTitle), "banner global tampil di /kontak");
  pass(!kontak.html.includes("Selengkapnya"), "banner tanpa tautan tidak merender tombol");

  pass((await remove(globalId)) === 200, "hapus banner global 200");

  /* ---------------- jadwal tayang ---------------- */
  const futureTitle = `SMOKE BANNER jadwal ${stamp}`;
  const futureId = await createBanner(futureTitle, {
    placement: "hero",
    startDate: "2099-01-01",
    endDate: "2099-12-31",
  });
  pass((await publish(futureId)) === 200, "publish banner terjadwal 200");
  const scheduledHome = await publicPage("/");
  pass(!scheduledHome.html.includes(futureTitle), "banner di luar rentang tanggal tidak tampil");
  pass((await remove(futureId)) === 200, "hapus banner terjadwal 200");

  /* ---------------- nonaktif ---------------- */
  const inactiveTitle = `SMOKE BANNER nonaktif ${stamp}`;
  const inactiveId = await createBanner(inactiveTitle, {
    placement: "homepage",
    active: false,
  });
  pass((await publish(inactiveId)) === 200, "publish banner nonaktif 200");
  const inactiveHome = await publicPage("/");
  pass(!inactiveHome.html.includes(inactiveTitle), "banner nonaktif tidak tampil");
  pass((await remove(inactiveId)) === 200, "hapus banner nonaktif 200");

  /* ---------------- pembersihan ---------------- */
  const { default: mongoose } = await import("mongoose");
  const { BannerModel } = await import("../src/models/Banner.ts");
  await mongoose.connect(process.env.MONGODB_URI!);
  const cleanup = await BannerModel.deleteMany({ title: { $regex: "^SMOKE BANNER " } });
  await mongoose.disconnect();
  pass(cleanup.acknowledged, `pembersihan data uji banner (${cleanup.deletedCount} dokumen)`);

  const finalHome = await publicPage("/");
  pass(!finalHome.html.includes("SMOKE BANNER "), "tidak ada sisa banner uji di homepage");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
