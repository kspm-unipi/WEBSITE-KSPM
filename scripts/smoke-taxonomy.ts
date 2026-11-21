import { loadLocalEnv } from "./load-env.ts";

loadLocalEnv();

const base = (process.env.SMOKE_BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const origin = base;
const cookieJar = new Map<string, string>();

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

async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...headers(),
      ...(init?.method && init.method !== "GET" ? { origin } : {}),
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => ({}))) as T;
  return { status: response.status, body };
}

interface NavigationItem {
  label: string;
  href: string;
  visible: boolean;
  children?: { label: string; href: string; visible: boolean }[];
}

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const stamp = Date.now();
  const categoryName = `Kategori Uji ${stamp}`;
  const categoryRenamed = `${categoryName} Baru`;
  const tagName = `tag-uji-${stamp}`;
  const tagRenamed = `tag-uji-${stamp}-baru`;
  const articleSlug = `artikel-taksonomi-${stamp}`;
  const articleTitle = `Artikel Taksonomi ${stamp}`;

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
  pass(Boolean(sessionJson.user?.email), "sesi Super Admin aktif");

  const unauth = await fetch(`${base}/api/admin/taxonomy`);
  pass(unauth.status === 401, "API taksonomi tanpa sesi ditolak (401)");

  const category = await api<{ ok: boolean; data?: { id?: string; record?: { name?: string } } }>(
    "/api/admin/content/kategori",
    {
      method: "POST",
      body: JSON.stringify({
        name: categoryName,
        slug: `kategori-uji-${stamp}`,
        description: "Kategori dibuat oleh skrip uji.",
        order: 0,
      }),
    },
  );
  const categoryId = category.body.data?.id ?? "";
  pass(category.status === 201 && Boolean(categoryId), "create kategori 201");

  const duplicateCategory = await api("/api/admin/content/kategori", {
    method: "POST",
    body: JSON.stringify({
      name: `${categoryName} Duplikat`,
      slug: `kategori-uji-${stamp}`,
      description: "",
      order: 1,
    }),
  });
  pass(duplicateCategory.status === 409, "slug kategori ganda ditolak (409)");

  const tag = await api<{ ok: boolean; data?: { id?: string } }>(
    "/api/admin/content/tag",
    {
      method: "POST",
      body: JSON.stringify({
        name: tagName,
        slug: `tag-uji-${stamp}`,
        description: "",
        order: 0,
      }),
    },
  );
  const tagId = tag.body.data?.id ?? "";
  pass(tag.status === 201 && Boolean(tagId), "create tag 201");

  const taxonomy = await api<{
    ok: boolean;
    data?: { categories?: string[]; tags?: string[] };
  }>("/api/admin/taxonomy");
  pass(
    taxonomy.status === 200 &&
      (taxonomy.body.data?.categories ?? []).includes(categoryName) &&
      (taxonomy.body.data?.tags ?? []).includes(tagName),
    "API taksonomi memuat kategori & tag dari database",
  );

  const article = await api<{ ok: boolean; data?: { id?: string } }>(
    "/api/admin/content/artikel",
    {
      method: "POST",
      body: JSON.stringify({
        title: articleTitle,
        slug: articleSlug,
        category: categoryName,
        thumbnail: "/images/articles/edukasi-pasar-modal.jpg",
        date: new Date().toISOString().slice(0, 10),
        excerpt: "Artikel ini menguji integrasi kategori dan tag pada pipeline konten.",
        author: "Tim Uji",
        authorRole: "Penguji",
        readMinutes: 2,
        content: "Paragraf pertama.\n\nParagraf kedua.",
        tags: [tagName],
        featured: false,
        seo: { title: "SEO taksonomi", description: "Deskripsi SEO taksonomi", image: "", noIndex: false },
      }),
    },
  );
  const articleId = article.body.data?.id ?? "";
  pass(article.status === 201 && Boolean(articleId), "create artikel dengan kategori & tag (201)");

  const renameCategory = await api(`/api/admin/content/kategori/${categoryId}`, {
    method: "PATCH",
    body: JSON.stringify({ name: categoryRenamed }),
  });
  pass(renameCategory.status === 200, "rename kategori 200");

  const articleAfterCategory = await api<{
    data?: { record?: { category?: string } };
  }>(`/api/admin/content/artikel/${articleId}`);
  pass(
    articleAfterCategory.body.data?.record?.category === categoryRenamed,
    "rename kategori ikut memperbarui artikel",
  );

  const renameTag = await api(`/api/admin/content/tag/${tagId}`, {
    method: "PATCH",
    body: JSON.stringify({ name: tagRenamed }),
  });
  pass(renameTag.status === 200, "rename tag 200");

  const articleAfterTag = await api<{
    data?: { record?: { tags?: string[] } };
  }>(`/api/admin/content/artikel/${articleId}`);
  pass(
    (articleAfterTag.body.data?.record?.tags ?? []).includes(tagRenamed),
    "rename tag ikut memperbarui artikel",
  );

  const submit = await api(`/api/admin/content/artikel/${articleId}/workflow`, {
    method: "POST",
    body: JSON.stringify({ action: "submit_review" }),
  });
  pass(submit.status === 200, "artikel uji masuk review");

  const publish = await api(`/api/admin/content/artikel/${articleId}/workflow`, {
    method: "POST",
    body: JSON.stringify({ action: "publish" }),
  });
  pass(publish.status === 200, "artikel uji terbit");

  const publicCategory = await fetch(
    `${base}/artikel?kategori=${encodeURIComponent(categoryRenamed)}&q=${encodeURIComponent(String(stamp))}`,
  );
  const publicCategoryHtml = await publicCategory.text();
  pass(
    publicCategory.status === 200 && publicCategoryHtml.includes(articleTitle),
    "filter kategori berbasis URL menampilkan artikel",
  );

  const publicTag = await fetch(`${base}/artikel?tag=${encodeURIComponent(tagRenamed)}`);
  const publicTagHtml = await publicTag.text();
  pass(
    publicTag.status === 200 && publicTagHtml.includes(articleTitle),
    "filter tag berbasis URL menampilkan artikel",
  );

  const publicEmpty = await fetch(`${base}/artikel?q=${encodeURIComponent("tidak-ada-hasil-xyz")}`);
  const publicEmptyHtml = await publicEmpty.text();
  pass(
    publicEmpty.status === 200 &&
      (publicEmptyHtml.includes("Tidak ada artikel yang cocok") ||
        publicEmptyHtml.includes('type="search"')),
    "pencarian kosong tetap merender halaman artikel (status kosong/klien)",
  );

  const detail = await fetch(`${base}/artikel/${articleSlug}`);
  const detailHtml = await detail.text();
  pass(
    detail.status === 200 && detailHtml.includes(tagRenamed),
    "detail artikel publik menampilkan tag terbaru",
  );

  const navList = await api<{ data?: { items?: { id?: string }[] } }>(
    "/api/admin/content/navigasi",
  );
  const navId = navList.body.data?.items?.[0]?.id ?? "";
  const navRecord = await api<{
    data?: { record?: { items?: NavigationItem[]; cta?: unknown } };
  }>(`/api/admin/content/navigasi/${navId}`);
  const originalItems = navRecord.body.data?.record?.items ?? [];
  const originalCta = navRecord.body.data?.record?.cta;
  pass(navId.length > 0 && originalItems.length > 0, "navigasi awal terbaca");

  const childLabel = `Submenu Uji ${stamp}`;
  const withChild = originalItems.map((item, index) =>
    index === 0
      ? { ...item, children: [...(item.children ?? []), { label: childLabel, href: "/tentang", visible: true }] }
      : item,
  );

  const navUpdate = await api(`/api/admin/content/navigasi/${navId}`, {
    method: "PATCH",
    body: JSON.stringify({ items: withChild }),
  });
  pass(navUpdate.status === 200, "simpan submenu navigasi 200");

  const home = await fetch(`${base}/`);
  const homeHtml = await home.text();
  pass(home.status === 200 && homeHtml.includes(childLabel), "submenu tampil di navigasi publik");

  const navRestore = await api(`/api/admin/content/navigasi/${navId}`, {
    method: "PATCH",
    body: JSON.stringify({ items: originalItems, ...(originalCta ? { cta: originalCta } : {}) }),
  });
  pass(navRestore.status === 200, "navigasi dipulihkan ke kondisi awal");

  const restored = await api<{
    data?: { record?: { items?: NavigationItem[] } };
  }>(`/api/admin/content/navigasi/${navId}`);
  const restoredChildren = (restored.body.data?.record?.items ?? []).flatMap(
    (item) => item.children ?? [],
  );
  pass(
    !restoredChildren.some((child) => child.label === childLabel),
    "submenu uji tidak tertinggal di database",
  );

  const removeArticle = await api(`/api/admin/content/artikel/${articleId}`, {
    method: "DELETE",
  });
  const removeCategory = await api(`/api/admin/content/kategori/${categoryId}`, {
    method: "DELETE",
  });
  const removeTag = await api(`/api/admin/content/tag/${tagId}`, { method: "DELETE" });
  pass(
    removeArticle.status === 200 && removeCategory.status === 200 && removeTag.status === 200,
    "artikel, kategori, dan tag uji dihapus",
  );

  const { default: mongoose } = await import("mongoose");
  const { ArticleModel } = await import("../src/models/Article.ts");
  const { CategoryModel } = await import("../src/models/Category.ts");
  const { TagModel } = await import("../src/models/Tag.ts");
  await mongoose.connect(process.env.MONGODB_URI!);
  await ArticleModel.deleteMany({ slug: articleSlug });
  await CategoryModel.deleteMany({ slug: `kategori-uji-${stamp}` });
  await TagModel.deleteMany({ slug: `tag-uji-${stamp}` });
  await mongoose.disconnect();
  pass(true, "data uji taksonomi dibersihkan dari database");
}

main().catch((error: unknown) => {
  console.error("smoke taksonomi gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
