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

async function json<T>(path: string): Promise<T> {
  const response = await fetch(`${base}${path}`, { headers: headers() });
  return (await response.json()) as T;
}

async function patch(path: string, body: unknown): Promise<Response> {
  return fetch(`${base}${path}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify(body),
  });
}

async function html(path: string): Promise<string> {
  const response = await fetch(`${base}${path}`);
  return response.text();
}

interface SiteSettingsPayload {
  tagline: string;
  [key: string]: unknown;
}

interface ThemePayload {
  key: string;
  colors: { navy: Record<string, string>; [key: string]: unknown };
  [key: string]: unknown;
}

interface ContentList {
  data?: { items?: { id: string; slug?: string; title?: string; status?: string }[] };
}

interface ContentRecord {
  id: string;
  record?: {
    seo?: Record<string, unknown>;
    items?: { label: string; href: string; order: number; visible: boolean }[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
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

  const session = await json<{ user?: { email?: string } }>("/api/auth/session");
  pass(Boolean(session.user?.email), "sesi login aktif");

  /* ---------------- pengaturan tampil di website publik ---------------- */
  const settingsEnvelope = await json<{ data?: { settings?: SiteSettingsPayload } }>(
    "/api/admin/site-settings",
  );
  const settings = settingsEnvelope.data?.settings;
  pass(Boolean(settings), "pengaturan terbaca");
  if (!settings) return;

  const probeTagline = `${settings.tagline} (Uji Publik)`.slice(0, 240);
  const taglineSaved = await patch("/api/admin/site-settings", {
    ...settings,
    tagline: probeTagline,
  });
  pass(taglineSaved.status === 200, "tagline CMS tersimpan");

  const homeWithProbe = await html("/");
  pass(homeWithProbe.includes(probeTagline), "tagline CMS tampil di beranda");

  await patch("/api/admin/site-settings", { ...settings, tagline: settings.tagline });
  const homeRestored = await html("/");
  pass(!homeRestored.includes(probeTagline), "tagline asli dipulihkan di beranda");

  /* ---------------- tema tersimpan memengaruhi CSS publik ---------------- */
  const themeEnvelope = await json<{ data?: { theme?: ThemePayload } }>("/api/admin/theme");
  const theme = themeEnvelope.data?.theme;
  pass(Boolean(theme?.colors?.navy), "tema aktif terbaca");
  if (!theme) return;

  const originalNavy = theme.colors.navy["950"];
  const probeTheme = {
    ...theme,
    colors: {
      ...theme.colors,
      navy: { ...theme.colors.navy, "950": "#111213" },
    },
  };
  const themeSaved = await patch("/api/admin/theme", probeTheme);
  pass(themeSaved.status === 200, "tema uji tersimpan");

  const homeTheme = await html("/");
  pass(homeTheme.includes("--color-navy-950:17 18 19"), "warna tema diterapkan ke CSS publik");

  await patch("/api/admin/theme", theme);
  const homeThemeRestored = await html("/");
  pass(!homeThemeRestored.includes("--color-navy-950:17 18 19"), "tema asli dipulihkan");
  pass(
    homeThemeRestored.includes(
      `--color-navy-950:${[
        parseInt(originalNavy.slice(1, 3), 16),
        parseInt(originalNavy.slice(3, 5), 16),
        parseInt(originalNavy.slice(5, 7), 16),
      ].join(" ")}`,
    ),
    "warna navy asli kembali tampil",
  );

  /* ---------------- navigasi dari database ---------------- */
  const navList = await json<ContentList>("/api/admin/content/navigasi?perPage=5");
  const navId = navList.data?.items?.[0]?.id;
  pass(Boolean(navId), "data navigasi tersedia");
  if (navId) {
    const navRecord = await json<{ data?: ContentRecord }>(`/api/admin/content/navigasi/${navId}`);
    const record = navRecord.data?.record;
    const items = record?.items ?? [];
    if (record && items.length > 0) {
      const originalLabel = items[0].label;
      const probeItems = items.map((item, index) =>
        index === 0 ? { ...item, label: "Uji Navigasi" } : item,
      );

      const navSaved = await patch(`/api/admin/content/navigasi/${navId}`, { items: probeItems });
      pass(navSaved.status === 200, "label navigasi tersimpan");

      const homeNav = await html("/");
      pass(homeNav.includes("Uji Navigasi"), "navigasi CMS tampil di navbar publik");

      const navRestore = await patch(`/api/admin/content/navigasi/${navId}`, { items });
      pass(navRestore.status === 200, "label navigasi asli dipulihkan");
      const homeNavRestored = await html("/");
      pass(!homeNavRestored.includes("Uji Navigasi"), "navbar kembali normal");
      pass(homeNavRestored.includes(originalLabel), "label navigasi asli tampil lagi");
    }
  }

  /* ---------------- SEO per halaman ---------------- */
  const pageList = await json<ContentList>("/api/admin/content/halaman?perPage=20");
  const aboutPage = pageList.data?.items?.find((item) => item.slug === "tentang");
  pass(Boolean(aboutPage?.id), "halaman tentang tersedia");
  if (aboutPage) {
    const pageRecord = await json<{ data?: ContentRecord }>(
      `/api/admin/content/halaman/${aboutPage.id}`,
    );
    const seo = (pageRecord.data?.record?.seo ?? {}) as Record<string, unknown>;
    const saved = await patch(`/api/admin/content/halaman/${aboutPage.id}`, {
      seo: { ...seo, noIndex: true },
    });
    pass(saved.status === 200, "SEO halaman tersimpan");

    const aboutHtml = await html("/tentang");
    pass(
      /<meta[^>]+name="robots"[^>]+noindex/i.test(aboutHtml),
      "meta robots noindex muncul di halaman tentang",
    );

    await patch(`/api/admin/content/halaman/${aboutPage.id}`, {
      seo: { ...seo, noIndex: false },
    });
    const aboutRestored = await html("/tentang");
    pass(!/content="noindex/i.test(aboutRestored), "meta robots kembali normal");
  }

  /* ---------------- konten database tampil di halaman publik ---------------- */
  const articleList = await json<ContentList>("/api/admin/content/artikel?perPage=20");
  const article = articleList.data?.items?.find((item) => item.status === "published");
  if (article?.slug) {
    const articleHtml = await html(`/artikel/${article.slug}`);
    pass(
      articleHtml.includes('"@type":"Article"') && Boolean(article.title && articleHtml.includes(article.title)),
      `artikel database tampil (${article.slug})`,
    );
  } else {
    pass(false, "artikel terbit tidak ditemukan");
  }

  const eventList = await json<ContentList>("/api/admin/content/kegiatan?perPage=20");
  const event = eventList.data?.items?.find((item) => item.status === "published");
  if (event?.slug) {
    const eventHtml = await html(`/kegiatan/${event.slug}`);
    pass(
      eventHtml.includes('"@type":"Event"') && Boolean(event.title && eventHtml.includes(event.title)),
      `kegiatan database tampil (${event.slug})`,
    );
  } else {
    pass(false, "kegiatan terbit tidak ditemukan");
  }

  const galleryList = await json<ContentList>("/api/admin/content/galeri?perPage=10");
  const album = galleryList.data?.items?.find((item) => item.status === "published");
  if (album?.title) {
    const galleryHtml = await html("/galeri");
    pass(galleryHtml.includes(album.title), "album galeri database tampil");
  } else {
    pass(false, "album galeri terbit tidak ditemukan");
  }

  const programList = await json<ContentList>("/api/admin/content/program-kerja?perPage=10");
  const program = programList.data?.items?.find((item) => item.status === "published");
  if (program?.title) {
    const programHtml = (await html("/program-kerja")).replaceAll("&amp;", "&");
    pass(programHtml.includes(program.title), "program kerja database tampil");
  } else {
    pass(false, "program terbit tidak ditemukan");
  }

  const leaderList = await json<ContentList>("/api/admin/content/pengurus?perPage=10");
  const leader = leaderList.data?.items?.find((item) => item.status === "published");
  if (leader?.title) {
    const leaderHtml = await html("/pengurus");
    const name = String(leader.title);
    pass(leaderHtml.includes(name), "pengurus database tampil");
  } else {
    pass(false, "pengurus terbit tidak ditemukan");
  }

  /* ---------------- endpoint revalidasi aman ---------------- */
  const revalidateNoSecret = await fetch(`${base}/api/revalidate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ paths: ["/"] }),
  });
  const revalidateWrong = await fetch(`${base}/api/revalidate`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": "salah-secret-panjang-123" },
    body: JSON.stringify({ paths: ["/"] }),
  });
  pass(
    [401, 503].includes(revalidateNoSecret.status) && [401, 503].includes(revalidateWrong.status),
    "endpoint revalidasi menolak tanpa secret yang benar",
  );
}

main().catch((error: unknown) => {
  console.error("smoke publik gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
