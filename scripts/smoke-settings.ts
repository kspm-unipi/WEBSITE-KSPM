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

type SettingsPayload = Record<string, unknown> & { tagline?: string };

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

  /* ---------------- akses tanpa sesi ---------------- */
  const unauth = await fetch(`${base}/api/admin/site-settings`);
  pass(unauth.status === 401, "pengaturan tanpa sesi ditolak (401)");

  const unauthTheme = await fetch(`${base}/api/admin/theme`);
  pass(unauthTheme.status === 401, "tema tanpa sesi ditolak (401)");

  /* ---------------- baca pengaturan ---------------- */
  const getRes = await fetch(`${base}/api/admin/site-settings`, { headers: headers() });
  const getJson = (await getRes.json()) as {
    data?: { settings?: SettingsPayload; seo?: Record<string, unknown> };
  };
  const settings = getJson.data?.settings;
  const seo = getJson.data?.seo;
  pass(getRes.status === 200 && Boolean(settings?.organizationName), "GET pengaturan 200");
  pass(Boolean(seo?.title) && Array.isArray(seo?.keywords), "GET pengaturan menyertakan SEO global");

  const rawSettings = JSON.stringify(getJson);
  const leaked = ["apiSecret", "api_secret", "MONGODB_URI", "mongodb+srv", "password"].filter(
    (needle) => rawSettings.toLowerCase().includes(needle.toLowerCase()),
  );
  pass(leaked.length === 0, `respons pengaturan bebas rahasia (${leaked.join(", ") || "bersih"})`);

  if (!settings || !seo) return;

  /* ---------------- validasi skema ---------------- */
  const crossOrigin = await fetch(`${base}/api/admin/site-settings`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin: "https://contoh-lain.com", ...headers() },
    body: JSON.stringify(settings),
  });
  pass(crossOrigin.status === 403, "simpan pengaturan lintas origin ditolak (403)");

  const badEmail = await fetch(`${base}/api/admin/site-settings`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ...settings, email: "bukan-email" }),
  });
  pass(badEmail.status === 422, "email tidak valid ditolak (422)");

  const badWhatsapp = await fetch(`${base}/api/admin/site-settings`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ...settings, whatsapp: "0812-3456" }),
  });
  pass(badWhatsapp.status === 422, "nomor WhatsApp tidak valid ditolak (422)");

  const partial = await fetch(`${base}/api/admin/site-settings`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ organizationName: "Hanya nama" }),
  });
  pass(partial.status === 422, "payload parsial ditolak (422)");

  /* ---------------- simpan + pulihkan pengaturan ---------------- */
  const originalTagline = String(settings.tagline ?? "");
  const probeTagline = `${originalTagline} (uji)`.slice(0, 240);

  const changed = await fetch(`${base}/api/admin/site-settings`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ...settings, tagline: probeTagline }),
  });
  pass(changed.status === 200, "simpan pengaturan 200");

  const afterChange = await fetch(`${base}/api/admin/site-settings`, { headers: headers() });
  const afterChangeJson = (await afterChange.json()) as {
    data?: { settings?: SettingsPayload };
  };
  pass(
    afterChangeJson.data?.settings?.tagline === probeTagline,
    "tagline baru tersimpan di database",
  );

  const restore = await fetch(`${base}/api/admin/site-settings`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ...settings, tagline: originalTagline }),
  });
  pass(restore.status === 200, "tagline asli dipulihkan");

  /* ---------------- SEO global ---------------- */
  const seoBad = await fetch(`${base}/api/admin/site-settings/seo`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ...seo, themeColor: "biru" }),
  });
  pass(seoBad.status === 422, "themeColor SEO tidak valid ditolak (422)");

  const seoSave = await fetch(`${base}/api/admin/site-settings/seo`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify(seo),
  });
  const seoSaveJson = (await seoSave.json()) as {
    data?: { seo?: { title?: string; robots?: { index?: boolean } } };
  };
  pass(seoSave.status === 200 && seoSaveJson.data?.seo?.title === seo.title, "simpan SEO 200");

  /* ---------------- tema ---------------- */
  const themeRes = await fetch(`${base}/api/admin/theme`, { headers: headers() });
  const themeJson = (await themeRes.json()) as {
    data?: {
      theme?: {
        key: string;
        colors: Record<string, Record<string, string>>;
        fonts: Record<string, string>;
        radius: Record<string, string>;
        shadows: Record<string, string>;
        active: boolean;
      };
    };
  };
  const theme = themeJson.data?.theme;
  pass(themeRes.status === 200 && Boolean(theme), "GET tema 200");
  pass(
    Boolean(theme?.colors?.navy?.["950"] && theme?.colors?.royal?.["600"] && theme?.colors?.gold?.["400"]),
    "tema memuat palet navy/royal/gold",
  );
  if (!theme) return;

  const badHex = await fetch(`${base}/api/admin/theme`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      ...theme,
      colors: { ...theme.colors, navy: { ...theme.colors.navy, "950": "biru-tua" } },
    }),
  });
  pass(badHex.status === 422, "warna hex tidak valid ditolak (422)");

  const themeSave = await fetch(`${base}/api/admin/theme`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify(theme),
  });
  const themeSaveJson = (await themeSave.json()) as {
    data?: { theme?: { active?: boolean; status?: string } };
  };
  pass(
    themeSave.status === 200 &&
      themeSaveJson.data?.theme?.active === theme.active &&
      themeSaveJson.data?.theme?.status === "published",
    "simpan tema 200 dan tetap aktif",
  );

  /* ---------------- halaman admin ---------------- */
  const settingsPage = await fetch(`${base}/admin/pengaturan`, { headers: headers() });
  const settingsHtml = await settingsPage.text();
  pass(settingsPage.status === 200, "halaman admin pengaturan 200");
  pass(
    settingsHtml.includes("Kontak &amp; Sosial") || settingsHtml.includes("Kontak & Sosial"),
    "tab pengaturan dirender",
  );

  const themePage = await fetch(`${base}/admin/tampilan`, { headers: headers() });
  const themeHtml = await themePage.text();
  pass(themePage.status === 200, "halaman admin tampilan 200");
  pass(themeHtml.includes("Identitas tema"), "panel tema dirender");

  /* ---------------- SEO publik ---------------- */
  const sitemap = await fetch(`${base}/sitemap.xml`);
  const sitemapText = await sitemap.text();
  pass(sitemap.status === 200 && sitemapText.includes("<urlset"), "sitemap.xml 200");
  pass(sitemapText.includes("/artikel/") && sitemapText.includes("/kegiatan/"), "sitemap memuat artikel dan kegiatan");

  const robots = await fetch(`${base}/robots.txt`);
  const robotsText = await robots.text();
  pass(robots.status === 200 && robotsText.includes("Sitemap:"), "robots.txt memuat sitemap");

  const articlePath = sitemapText.match(/<loc>[^<]*?(\/artikel\/[^<]+)<\/loc>/)?.[1];
  if (articlePath) {
    const articlePage = await fetch(`${base}${articlePath}`);
    const articleHtml = await articlePage.text();
    pass(
      articlePage.status === 200 && articleHtml.includes('"@type":"Article"'),
      `JSON-LD Article pada ${articlePath}`,
    );
  } else {
    pass(false, "artikel tidak ditemukan di sitemap");
  }

  const eventPath = sitemapText.match(/<loc>[^<]*?(\/kegiatan\/[^<]+)<\/loc>/)?.[1];
  if (eventPath) {
    const eventPage = await fetch(`${base}${eventPath}`);
    const eventHtml = await eventPage.text();
    pass(
      eventPage.status === 200 && eventHtml.includes('"@type":"Event"'),
      `JSON-LD Event pada ${eventPath}`,
    );
  } else {
    pass(false, "kegiatan tidak ditemukan di sitemap");
  }
}

main().catch((error: unknown) => {
  console.error("smoke settings gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
