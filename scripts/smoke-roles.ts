import { loadLocalEnv } from "./load-env.ts";

loadLocalEnv();

const base = (process.env.SMOKE_BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const origin = base;

function pass(condition: boolean, label: string) {
  console.log(`${condition ? "OK " : "GAGAL"} ${label}`);
  if (!condition) process.exitCode = 1;
}

interface SessionJar {
  cookies: Map<string, string>;
}

function jar(): SessionJar {
  return { cookies: new Map() };
}

function headers(session: SessionJar): Record<string, string> {
  return {
    cookie: [...session.cookies].map(([key, value]) => `${key}=${value}`).join("; "),
  };
}

function capture(session: SessionJar, response: Response): void {
  const cookies =
    typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  for (const cookie of cookies) {
    const [pair] = cookie.split(";");
    const index = pair.indexOf("=");
    if (index > 0) session.cookies.set(pair.slice(0, index), pair.slice(index + 1));
  }
}

async function login(email: string, password: string): Promise<{ session: SessionJar; ok: boolean }> {
  const session = jar();
  const csrfResponse = await fetch(`${base}/api/auth/csrf`, { headers: headers(session) });
  capture(session, csrfResponse);
  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };

  const response = await fetch(`${base}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", ...headers(session) },
    body: new URLSearchParams({
      csrfToken,
      email,
      password,
      callbackUrl: `${base}/admin`,
      json: "true",
    }),
  });
  capture(session, response);

  const check = await fetch(`${base}/api/auth/session`, { headers: headers(session) });
  const payload = (await check.json().catch(() => null)) as { user?: { email?: string } } | null;
  return { session, ok: Boolean(payload?.user?.email) };
}

async function api<T>(
  session: SessionJar,
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...headers(session),
      ...(init?.method && init.method !== "GET" ? { origin } : {}),
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => ({}))) as T;
  return { status: response.status, body };
}

async function createUser(
  root: SessionJar,
  payload: { name: string; email: string; role: string; password: string },
): Promise<string> {
  const response = await api<{ data?: { id?: string } }>(root, "/api/admin/users", {
    method: "POST",
    body: JSON.stringify({ ...payload, isActive: true }),
  });
  return response.body.data?.id ?? "";
}

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const stamp = Date.now();
  const strongPassword = process.env.SMOKE_TEST_PASSWORD ?? `Smoke-${stamp}-Aa1!`;
  const editorEmail = `smoke.editor.${stamp}@contoh.test`;
  const adminEmail = `smoke.admin.${stamp}@contoh.test`;
  const viewerEmail = `smoke.viewer2.${stamp}@contoh.test`;
  const articleSlug = `artikel-peran-${stamp}`;

  const root = await login(email, password);
  pass(root.ok, "sesi Super Admin aktif");

  const editorId = await createUser(root.session, {
    name: "Editor Peran",
    email: editorEmail,
    role: "editor",
    password: strongPassword,
  });
  const adminId = await createUser(root.session, {
    name: "Admin Peran",
    email: adminEmail,
    role: "admin",
    password: strongPassword,
  });
  const viewerId = await createUser(root.session, {
    name: "Viewer Peran",
    email: viewerEmail,
    role: "viewer",
    password: strongPassword,
  });
  pass(
    Boolean(editorId && adminId && viewerId),
    "akun editor, admin, dan viewer dibuat",
  );

  const editor = await login(editorEmail, strongPassword);
  const admin = await login(adminEmail, strongPassword);
  const viewer = await login(viewerEmail, strongPassword);
  pass(editor.ok && admin.ok && viewer.ok, "ketiga akun dapat login");

  const create = await api<{ ok: boolean; data?: { id?: string; status?: string } }>(
    editor.session,
    "/api/admin/content/artikel",
    {
      method: "POST",
      body: JSON.stringify({
        title: "Artikel Uji Peran",
        slug: articleSlug,
        category: "Edukasi",
        thumbnail: "/images/articles/edukasi-pasar-modal.jpg",
        date: new Date().toISOString().slice(0, 10),
        excerpt: "Artikel ini menguji pembatasan hak akses antar peran admin.",
        author: "Tim Uji",
        authorRole: "Penguji",
        readMinutes: 2,
        content: "Paragraf uji peran.",
        tags: [],
        featured: false,
        seo: { title: "SEO peran", description: "Deskripsi SEO peran", image: "", noIndex: false },
      }),
    },
  );
  const articleId = create.body.data?.id ?? "";
  pass(create.status === 201 && Boolean(articleId), "editor dapat membuat artikel");

  const editorPublish = await api(editor.session, `/api/admin/content/artikel/${articleId}/workflow`, {
    method: "POST",
    body: JSON.stringify({ action: "publish" }),
  });
  pass(editorPublish.status === 403, "editor tidak boleh menerbitkan langsung (403)");

  const editorReview = await api(editor.session, `/api/admin/content/artikel/${articleId}/workflow`, {
    method: "POST",
    body: JSON.stringify({ action: "submit_review" }),
  });
  pass(editorReview.status === 200, "editor dapat mengirim artikel untuk review");

  const editorDelete = await api(editor.session, `/api/admin/content/artikel/${articleId}`, {
    method: "DELETE",
  });
  pass(editorDelete.status === 403, "editor tidak boleh menghapus konten (403)");

  const editorUsers = await api(editor.session, "/api/admin/users");
  pass(editorUsers.status === 403, "editor tidak boleh mengelola pengguna (403)");

  const editorActivity = await api(editor.session, "/api/admin/activity");
  pass(editorActivity.status === 403, "editor tidak boleh membaca log aktivitas (403)");

  const editorSettingsPage = await fetch(`${base}/admin/pengaturan`, {
    headers: headers(editor.session),
    redirect: "manual",
  });
  pass(editorSettingsPage.status === 307, "halaman pengaturan dialihkan untuk editor (307)");

  const editorArticlePage = await fetch(`${base}/admin/artikel`, {
    headers: headers(editor.session),
  });
  pass(editorArticlePage.status === 200, "editor dapat membuka daftar artikel");

  const settingsSave = await api(editor.session, "/api/admin/site-settings", {
    method: "PATCH",
    body: JSON.stringify({ period: "2025/2026" }),
  });
  pass(settingsSave.status === 403, "editor tidak boleh mengubah pengaturan situs (403)");

  const publish = await api(admin.session, `/api/admin/content/artikel/${articleId}/workflow`, {
    method: "POST",
    body: JSON.stringify({ action: "publish" }),
  });
  pass(publish.status === 200, "admin dapat menerbitkan artikel");

  const adminSettingsPage = await fetch(`${base}/admin/pengaturan`, {
    headers: headers(admin.session),
  });
  pass(adminSettingsPage.status === 200, "admin dapat membuka pengaturan situs");

  const adminDelete = await api(admin.session, `/api/admin/content/artikel/${articleId}`, {
    method: "DELETE",
  });
  pass(adminDelete.status === 200, "admin dapat menghapus konten");

  const viewerList = await api(viewer.session, "/api/admin/content/artikel");
  pass(viewerList.status === 200, "viewer dapat membaca daftar artikel");

  const viewerCreate = await api(viewer.session, "/api/admin/content/artikel", {
    method: "POST",
    body: JSON.stringify({
      title: "Artikel Viewer",
      slug: `${articleSlug}-viewer`,
      category: "Edukasi",
      thumbnail: "/images/articles/edukasi-pasar-modal.jpg",
      date: new Date().toISOString().slice(0, 10),
      excerpt: "Viewer seharusnya tidak dapat membuat artikel baru.",
      author: "Tim Uji",
      authorRole: "Penguji",
      readMinutes: 2,
      content: "Paragraf uji viewer.",
      featured: false,
    }),
  });
  pass(viewerCreate.status === 403, "viewer tidak boleh membuat konten (403)");

  const viewerArticlePage = await fetch(`${base}/admin/artikel`, {
    headers: headers(viewer.session),
  });
  pass(viewerArticlePage.status === 200, "viewer dapat membuka daftar artikel");

  const viewerNewPage = await fetch(`${base}/admin/artikel/baru`, {
    headers: headers(viewer.session),
    redirect: "manual",
  });
  pass(viewerNewPage.status === 307, "halaman tambah artikel dialihkan untuk viewer (307)");

  const forged = await fetch(`${base}/api/admin/content/artikel`, {
    headers: { cookie: "authjs.session-token=palsu-tidak-valid" },
  });
  pass(forged.status === 401, "cookie sesi palsu ditolak (401)");

  const { default: mongoose } = await import("mongoose");
  const { AdminModel } = await import("../src/models/Admin.ts");
  const { ArticleModel } = await import("../src/models/Article.ts");
  await mongoose.connect(process.env.MONGODB_URI!);
  await AdminModel.deleteMany({
    email: { $in: [editorEmail, adminEmail, viewerEmail] },
  });
  await ArticleModel.deleteMany({ slug: { $regex: `^${articleSlug}` } });
  await mongoose.disconnect();
  pass(true, "akun & artikel uji peran dibersihkan");
}

main().catch((error: unknown) => {
  console.error("smoke peran gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
