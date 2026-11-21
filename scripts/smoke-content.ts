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

  const unauth = await fetch(`${base}/api/admin/content/artikel`);
  pass(unauth.status === 401, "API konten tanpa sesi ditolak (401)");

  const listPage = await fetch(`${base}/admin/artikel`, {
    headers: headers(),
    redirect: "manual",
  });
  pass(listPage.status === 200, "halaman daftar artikel 200");

  const slug = `uji-crud-${Date.now()}`;
  const payload = {
    title: "Artikel Uji CRUD Otomatis",
    slug,
    category: "Edukasi",
    thumbnail: "/images/articles/edukasi-pasar-modal.jpg",
    date: new Date().toISOString().slice(0, 10),
    excerpt: "Artikel ini dibuat oleh skrip pengujian untuk memverifikasi alur CRUD." as string,
    author: "Tim Uji",
    authorRole: "Penguji",
    readMinutes: 3,
    content: "Paragraf pertama uji coba.\n\nParagraf kedua uji coba.",
    featured: false,
    seo: { title: "SEO uji", description: "Deskripsi SEO uji", image: "", noIndex: false },
  };

  const create = await fetch(`${base}/api/admin/content/artikel`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify(payload),
  });
  const createRaw = await create.text();
  const created = JSON.parse(createRaw || "{}") as { ok: boolean; data?: { id: string; status: string } };
  pass(create.status === 201 && Boolean(created.data?.id), "create artikel 201");
  pass(created.data?.status === "draft", "artikel baru berstatus draft");

  const id = created.data?.id ?? "";

  const searchPage = await fetch(
    `${base}/admin/artikel?q=${encodeURIComponent("Uji CRUD")}`,
    { headers: headers() },
  );
  const searchHtml = await searchPage.text();
  pass(searchHtml.includes("Artikel Uji CRUD Otomatis"), "pencarian daftar menemukan konten baru");

  const invalid = await fetch(`${base}/api/admin/content/artikel`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ...payload, slug: `${slug}-x`, title: "a" }),
  });
  pass(invalid.status === 422, "validasi server menolak judul terlalu pendek (422)");

  const update = await fetch(`${base}/api/admin/content/artikel/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ title: "Artikel Uji CRUD Diperbarui", excerpt: payload.excerpt }),
  });
  const updated = (await update.json()) as { ok: boolean; data?: { record?: { title?: string } } };
  pass(update.status === 200, "update artikel 200");
  pass(
    updated.data?.record?.title === "Artikel Uji CRUD Diperbarui",
    "judul tersimpan di database",
  );

  const editPage = await fetch(`${base}/admin/artikel/${id}`, { headers: headers() });
  pass(editPage.status === 200, "halaman edit artikel 200");

  const revisions = await fetch(`${base}/api/admin/content/artikel/${id}/revisions`, {
    headers: headers(),
  });
  const revisionBody = (await revisions.json()) as {
    ok: boolean;
    data?: { revisions?: { id: string; action: string }[] };
  };
  const revisionList = revisionBody.data?.revisions ?? [];
  pass(revisionList.length >= 2, "revisi tercatat minimal create + update");

  const editHtmlEarly = await editPage.text();
  pass(
    editHtmlEarly.includes("Workflow") && editHtmlEarly.includes("Riwayat revisi"),
    "editor menampilkan panel workflow dan revisi",
  );

  const createRevision = revisionList.find((revision) => revision.action === "create");
  if (createRevision) {
    const restore = await fetch(
      `${base}/api/admin/content/artikel/${id}/revisions/${createRevision.id}/restore`,
      { method: "POST", headers: { origin, ...headers() } },
    );
    const restoreBody = (await restore.json()) as {
      ok: boolean;
      data?: { record?: { title?: string } };
    };
    pass(restore.status === 200, "restore revisi 200");
    pass(
      restoreBody.data?.record?.title === "Artikel Uji CRUD Otomatis",
      "judul kembali ke versi revisi",
    );
  }

  const review = await fetch(`${base}/api/admin/content/artikel/${id}/workflow`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ action: "submit_review" }),
  });
  const reviewed = (await review.json()) as { ok: boolean; data?: { status?: string } };
  pass(review.status === 200 && reviewed.data?.status === "review", "workflow draft → review");

  const publish = await fetch(`${base}/api/admin/content/artikel/${id}/workflow`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ action: "publish" }),
  });
  const published = (await publish.json()) as {
    ok: boolean;
    data?: { status?: string; record?: { published?: boolean } };
  };
  pass(publish.status === 200 && published.data?.status === "published", "workflow review → published");
  pass(published.data?.record?.published === true, "flag published tersinkron untuk website publik");

  const badTransition = await fetch(`${base}/api/admin/content/artikel/${id}/workflow`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ action: "submit_review" }),
  });
  pass(badTransition.status === 409, "transisi workflow tidak valid ditolak (409)");

  const csrfBlocked = await fetch(`${base}/api/admin/content/artikel/${id}`, {
    method: "DELETE",
    headers: { "content-type": "application/json", origin: "https://contoh-lain.com", ...headers() },
  });
  pass(csrfBlocked.status === 403, "hapus lintas origin ditolak (403)");

  const remove = await fetch(`${base}/api/admin/content/artikel/${id}`, {
    method: "DELETE",
    headers: { origin, ...headers() },
  });
  pass(remove.status === 200, "hapus artikel 200");

  const gone = await fetch(`${base}/api/admin/content/artikel/${id}`, { headers: headers() });
  pass(gone.status === 404, "artikel terhapus tidak bisa dibuka (404)");

  const otherModules: number[] = [];
  for (const moduleKey of [
    "kegiatan",
    "program-kerja",
    "pengurus",
    "galeri",
    "testimoni",
    "banner",
    "halaman",
    "navigasi",
    "kategori",
    "tag",
  ]) {
    const response = await fetch(`${base}/admin/${moduleKey}`, { headers: headers() });
    otherModules.push(response.status);
  }
  pass(
    otherModules.every((status) => status === 200),
    `10 modul admin konten lain merespons 200 (${otherModules.join(",")})`,
  );

  const navApi = await fetch(`${base}/api/admin/content/navigasi`, { headers: headers() });
  const navBody = (await navApi.json()) as { ok: boolean; data?: { total?: number } };
  pass(navApi.status === 200 && (navBody.data?.total ?? 0) > 0, "navigasi terbaca dari database");

  const weirdModule = await fetch(`${base}/api/admin/content/tidak-ada`, { headers: headers() });
  pass(weirdModule.status === 404, "modul tidak dikenal 404");
}

main().catch((error: unknown) => {
  console.error("smoke konten gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
