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

  const unauth = await fetch(`${base}/api/admin/pages/000000000000000000000000/sections`);
  pass(unauth.status === 401, "API builder tanpa sesi ditolak (401)");

  const pagesApi = await fetch(`${base}/api/admin/content/halaman?perPage=20`, { headers: headers() });
  const pagesBody = (await pagesApi.json()) as {
    data?: { items?: { id: string; slug: string; status: string }[] };
  };
  const home = pagesBody.data?.items?.find((item) => item.slug === "home");
  pass(pagesApi.status === 200 && Boolean(home?.id), "halaman home terbaca dari database");
  if (!home) return;

  const listPage = await fetch(`${base}/admin/halaman`, { headers: headers() });
  const listHtml = await listPage.text();
  pass(listPage.status === 200 && listHtml.includes("Builder"), "daftar halaman menampilkan aksi Builder");

  const builderPage = await fetch(`${base}/admin/halaman/${home.id}/seksi`, { headers: headers() });
  const builderHtml = await builderPage.text();
  pass(builderPage.status === 200, "halaman builder 200");
  pass(
    builderHtml.includes("Website builder") && builderHtml.includes("Tambah seksi terdaftar"),
    "builder menampilkan panel seksi terdaftar",
  );

  const sectionsApi = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    headers: headers(),
  });
  const sectionsBody = (await sectionsApi.json()) as {
    data?: { sections?: { id: string; key: string; type: string; order: number }[] };
  };
  const sections = sectionsBody.data?.sections ?? [];
  pass(sectionsApi.status === 200 && sections.length > 0, "seksi homepage terbaca");
  const originalOrder = sections.map((section) => section.id);

  const crossOrigin = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://contoh-lain.com", ...headers() },
    body: JSON.stringify({ type: "about", title: "Uji lintas situs" }),
  });
  pass(crossOrigin.status === 403, "tambah seksi lintas origin ditolak (403)");

  const badType = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ type: "html-bebas", title: "HTML bebas" }),
  });
  pass(badType.status === 422, "tipe seksi tidak terdaftar ditolak (422)");

  const invalidContent = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      type: "about",
      title: "Seksi Uji Builder",
      content: { eyebrow: "Uji", title: "x", highlight: "", description: "pendek" },
    }),
  });
  pass(invalidContent.status === 422, "validasi konten seksi oleh server (422)");

  const created = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      type: "about",
      title: "Seksi Uji Builder",
      content: {
        eyebrow: "Pengujian",
        title: "Seksi uji website builder",
        highlight: "",
        description: "Deskripsi seksi uji yang memenuhi panjang minimal skema.",
      },
    }),
  });
  const createdBody = (await created.json()) as {
    ok: boolean;
    error?: string;
    data?: { section?: { id: string; status: string; key: string } };
  };
  const sectionId = createdBody.data?.section?.id ?? "";
  pass(created.status === 201 && Boolean(sectionId), `tambah seksi 201 (${createdBody.error ?? "ok"})`);
  pass(createdBody.data?.section?.status === "draft", "seksi baru berstatus draft");

  if (!sectionId) return;

  const heroCreated = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      type: "hero",
      title: "Hero Uji Builder",
      content: {
        eyebrow: "Pengujian",
        title: "Hero builder teruji",
        highlight: "KSPM",
        description: "Deskripsi hero dari pengujian website builder.",
        imageAlt: "Gambar uji hero",
        primaryCta: { label: "Gabung", href: "/bergabung" },
        secondaryCta: { label: "Kontak", href: "/kontak" },
        label: "KSPM UNIPI",
        badgeText: "Terbuka",
        showEyebrow: true,
        showBadge: true,
        showBadgeDot: false,
        showTitle: true,
        showDescription: true,
        showPrimaryCta: true,
        showSecondaryCta: false,
        showStats: true,
        stats: ["120|+|Anggota Aktif", "12||Program Kerja"],
        showPortfolioCard: true,
        portfolioLabel: "Portofolio",
        portfolioRows: ["BBCA|9.725", "IHSG|7.310"],
        showWorkshopCard: false,
        showYearBadge: true,
        yearBadgeText: "2018",
        showMediaLabel: true,
        mediaLabel: "Kelas",
        mediaTitle: "Workshop pasar modal",
        showMediaIcon: true,
        backgroundOverlay: 40,
        imageOverlay: 20,
        backgroundPosition: "top",
        showGrid: false,
        showGlows: true,
      },
      design: {
        preset: "floating",
        mediaAspect: "portrait",
        mediaRadius: "xl",
        mediaObjectX: 30,
        mediaObjectY: 70,
        mediaZoom: 150,
        imageOverlay: 10,
        zIndex: 5,
        floatingPosition: "top-right",
        hideOn: { tablet: true },
        responsive: { mobile: { mediaZoom: 120, mediaAspect: "square", paddingTop: 16 } },
      },
    }),
  });
  const heroBody = (await heroCreated.json()) as {
    ok: boolean;
    error?: string;
    data?: {
      section?: {
        id: string;
        status: string;
        content?: {
          showSecondaryCta?: boolean;
          backgroundPosition?: string;
          backgroundOverlay?: number;
          stats?: string[];
          portfolioRows?: string[];
        };
        design?: {
          preset: string;
          mediaAspect: string;
          floatingPosition: string;
          hideOn: { tablet: boolean };
          responsive: { mobile: { mediaZoom?: number } };
        };
      };
    };
  };
  const heroId = heroBody.data?.section?.id ?? "";
  pass(heroCreated.status === 201 && Boolean(heroId), `tambah seksi hero 201 (${heroBody.error ?? "ok"})`);
  const heroContent = heroBody.data?.section?.content;
  pass(
    heroContent?.showSecondaryCta === false &&
      heroContent?.backgroundPosition === "top" &&
      heroContent?.backgroundOverlay === 40 &&
      (heroContent?.stats ?? []).length === 2 &&
      (heroContent?.portfolioRows ?? []).length === 2,
    "konten hero per elemen tersimpan",
  );
  const heroDesign = heroBody.data?.section?.design;
  pass(
    heroDesign?.preset === "floating" &&
      heroDesign?.mediaAspect === "portrait" &&
      heroDesign?.floatingPosition === "top-right" &&
      heroDesign?.hideOn.tablet === true &&
      heroDesign?.responsive.mobile.mediaZoom === 120,
    "desain hero dan override mobile tersimpan",
  );

  const crossDesign = await fetch(`${base}/api/admin/pages/${home.id}/sections/${sectionId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin: "https://contoh-lain.com", ...headers() },
    body: JSON.stringify({ design: { preset: "full" } }),
  });
  pass(crossDesign.status === 403, "ubah desain lintas origin ditolak (403)");

  const designPatch = await fetch(`${base}/api/admin/pages/${home.id}/sections/${sectionId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      design: {
        preset: "centered",
        align: "center",
        width: "narrow",
        spacing: "spacious",
        ctaPosition: "center",
        background: { type: "color", color: "#F5F7FB", position: "top", size: "contain" },
        textColor: "#123456",
        imageSize: "lg",
        floatingPosition: "bottom-right",
        mediaAspect: "wide",
        mediaRadius: "lg",
        mediaObjectX: 25,
        mediaObjectY: 140,
        mediaZoom: 250,
        imageOverlay: 45,
        paddingTop: 48,
        paddingBottom: 48,
        marginTop: 24,
        marginBottom: 24,
        zIndex: 99,
        hideOn: { mobile: true },
        responsive: {
          tablet: {
            minHeight: 480,
            align: "center",
            mediaAspect: "square",
            mediaZoom: 120,
            mediaObjectX: 20,
            mediaObjectY: 80,
            paddingTop: 32,
            marginBottom: 16,
          },
          mobile: { mediaAspect: "portrait", paddingBottom: 24 },
        },
        presetTidakDikenal: "abaikan",
      },
    }),
  });
  const designBody = (await designPatch.json()) as {
    data?: {
      section?: {
        design?: {
          preset: string;
          width: string;
          floatingPosition: string;
          mediaAspect: string;
          mediaRadius: string;
          mediaObjectX: number;
          mediaObjectY: number;
          mediaZoom: number;
          imageOverlay: number;
          paddingTop: number;
          paddingBottom: number;
          marginTop: number;
          marginBottom: number;
          zIndex: number;
          background: { type: string; color: string; position: string; size: string };
          textColor: string;
          hideOn: { mobile: boolean; tablet: boolean; desktop: boolean };
          responsive: {
            tablet: {
              minHeight?: number;
              mediaAspect?: string;
              mediaZoom?: number;
              mediaObjectX?: number;
              paddingTop?: number;
              marginBottom?: number;
            };
            mobile: { mediaAspect?: string; paddingBottom?: number };
          };
        };
      };
    };
  };
  const design = designBody.data?.section?.design;
  pass(designPatch.status === 200, "simpan desain seksi 200");
  pass(
    design?.preset === "centered" &&
      design?.width === "narrow" &&
      design?.background.type === "color" &&
      design?.background.color === "#f5f7fb" &&
      design?.textColor === "#123456",
    "desain tersimpan dan dinormalkan (preset, lebar, warna)",
  );
  pass(
    design?.responsive.tablet.minHeight === 480 &&
      design?.hideOn.mobile === true &&
      design?.hideOn.tablet === false,
    "override tablet dan aturan sembunyikan tersimpan",
  );
  pass(
    design?.background.position === "top" &&
      design?.background.size === "contain" &&
      design?.floatingPosition === "bottom-right",
    "posisi latar dan posisi kartu tersimpan",
  );
  pass(
    design?.mediaAspect === "wide" &&
      design?.mediaRadius === "lg" &&
      design?.mediaObjectX === 25 &&
      design?.imageOverlay === 45 &&
      design?.paddingTop === 48 &&
      design?.marginBottom === 24,
    "kontrol gambar dan jarak seksi tersimpan",
  );
  pass(
    design?.mediaObjectY === 100 && design?.mediaZoom === 200 && design?.zIndex === 50,
    "nilai gambar dan z-index di luar batas dipotong (clamp)",
  );
  pass(
    design?.responsive.tablet.mediaAspect === "square" &&
      design?.responsive.tablet.mediaZoom === 120 &&
      design?.responsive.tablet.mediaObjectX === 20 &&
      design?.responsive.tablet.paddingTop === 32 &&
      design?.responsive.mobile.mediaAspect === "portrait" &&
      design?.responsive.mobile.paddingBottom === 24,
    "override responsif gambar dan jarak tersimpan",
  );

  const designReload = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    headers: headers(),
  });
  const designReloadBody = (await designReload.json()) as {
    data?: {
      sections?: {
        id: string;
        design?: {
          preset: string;
          mediaAspect: string;
          mediaZoom: number;
          zIndex: number;
          background: { color: string };
        };
      }[];
    };
  };
  const reloaded = (designReloadBody.data?.sections ?? []).find((row) => row.id === sectionId);
  pass(
    reloaded?.design?.preset === "centered" &&
      reloaded?.design?.background.color === "#f5f7fb" &&
      reloaded?.design?.mediaAspect === "wide" &&
      reloaded?.design?.mediaZoom === 200 &&
      reloaded?.design?.zIndex === 50,
    "desain baru terbaca kembali dari database",
  );

  const previewAnon = await fetch(`${base}/admin/preview/${home.id}`, { redirect: "manual" });
  pass(
    previewAnon.status === 307 || previewAnon.status === 302 || previewAnon.status === 200,
    `pratinjau builder tanpa sesi dialihkan (${previewAnon.status})`,
  );
  pass(previewAnon.status !== 200, "pratinjau builder tidak dapat diakses publik");

  const previewAdmin = await fetch(`${base}/admin/preview/${home.id}`, {
    headers: headers(),
    redirect: "manual",
  });
  const previewHtml = previewAdmin.status === 200 ? await previewAdmin.text() : "";
  pass(
    previewAdmin.status === 200 &&
      previewHtml.includes("Pratinjau draft") &&
      previewHtml.includes("section-layout-centered"),
    "pratinjau admin menampilkan draft dan desain seksi",
  );
  pass(
    previewHtml.includes("Hero builder teruji") &&
      previewHtml.includes("section-layout-floating") &&
      previewHtml.includes("section-media-aspect") &&
      previewHtml.includes("section-media-radius") &&
      previewHtml.includes("section-hide-tablet"),
    "pratinjau merender hero draft beserta kontrol gambar dan responsif",
  );

  const update = await fetch(`${base}/api/admin/pages/${home.id}/sections/${sectionId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({
      title: "Seksi Uji Builder Diperbarui",
      content: {
        eyebrow: "Pengujian",
        title: "Seksi uji diperbarui",
        highlight: "",
        description: "Deskripsi seksi uji yang diperbarui dari skrip pengujian.",
      },
      visible: false,
    }),
  });
  const updatedBody = (await update.json()) as {
    data?: { section?: { title: string; visible: boolean } };
  };
  pass(update.status === 200, "perbarui seksi 200");
  pass(
    updatedBody.data?.section?.visible === false &&
      updatedBody.data?.section?.title === "Seksi Uji Builder Diperbarui",
    "judul dan visibilitas tersimpan",
  );

  const publish = await fetch(`${base}/api/admin/pages/${home.id}/sections/${sectionId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ status: "published" }),
  });
  const publishBody = (await publish.json()) as { data?: { section?: { status: string } } };
  pass(publish.status === 200 && publishBody.data?.section?.status === "published", "seksi dapat diterbitkan");

  const revisionsGet = await fetch(
    `${base}/api/admin/pages/${home.id}/sections/${sectionId}/revisions`,
    { headers: headers() },
  );
  const revisionsBody = (await revisionsGet.json()) as {
    data?: { revisions?: { id: string; action: string; title: string }[] };
  };
  const revisions = revisionsBody.data?.revisions ?? [];
  pass(revisionsGet.status === 200 && revisions.length >= 3, "riwayat revisi seksi terbaca");
  pass(
    ["create", "update", "workflow"].every((action) =>
      revisions.some((revision) => revision.action === action),
    ),
    "riwayat memuat aksi create, update, dan workflow",
  );

  const restoreCrossOrigin = await fetch(
    `${base}/api/admin/pages/${home.id}/sections/${sectionId}/revisions`,
    {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://contoh-lain.com", ...headers() },
      body: JSON.stringify({ revisionId: revisions[revisions.length - 1]?.id ?? "" }),
    },
  );
  pass(restoreCrossOrigin.status === 403, "pulihkan revisi lintas origin ditolak (403)");

  const restoreInvalid = await fetch(
    `${base}/api/admin/pages/${home.id}/sections/${sectionId}/revisions`,
    {
      method: "POST",
      headers: { "content-type": "application/json", origin, ...headers() },
      body: JSON.stringify({ revisionId: "bukan-object-id" }),
    },
  );
  pass(restoreInvalid.status === 400, "ID revisi tidak valid ditolak (400)");

  const createRevision = [...revisions].reverse().find((revision) => revision.action === "create");
  const restoreRevision = await fetch(
    `${base}/api/admin/pages/${home.id}/sections/${sectionId}/revisions`,
    {
      method: "POST",
      headers: { "content-type": "application/json", origin, ...headers() },
      body: JSON.stringify({ revisionId: createRevision?.id ?? "" }),
    },
  );
  const restoreBody = (await restoreRevision.json()) as {
    data?: {
      section?: {
        status: string;
        content?: { title?: string };
        design?: { preset: string };
      };
    };
  };
  pass(restoreRevision.status === 200, "pulihkan revisi seksi 200");
  pass(
    restoreBody.data?.section?.content?.title === "Seksi uji website builder" &&
      restoreBody.data?.section?.design?.preset === "default",
    "konten dan desain seksi dipulihkan dari revisi",
  );
  pass(
    restoreBody.data?.section?.status === "published",
    "status terbit tidak berubah setelah pemulihan",
  );

  const allIds = [...originalOrder, sectionId, heroId];
  const reordered = [...allIds].reverse();
  const reorder = await fetch(`${base}/api/admin/pages/${home.id}/sections/reorder`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ids: reordered }),
  });
  pass(reorder.status === 200, "urutan seksi tersimpan (200)");

  const afterReorder = await fetch(`${base}/api/admin/pages/${home.id}/sections`, {
    headers: headers(),
  });
  const afterBody = (await afterReorder.json()) as {
    data?: { sections?: { id: string }[] };
  };
  pass(
    (afterBody.data?.sections ?? []).map((section) => section.id).join(",") === reordered.join(","),
    "urutan baru terbaca dari database",
  );

  const restore = await fetch(`${base}/api/admin/pages/${home.id}/sections/reorder`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ids: allIds }),
  });
  pass(restore.status === 200, "urutan asli dipulihkan");

  const invalidReorder = await fetch(`${base}/api/admin/pages/${home.id}/sections/reorder`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ ids: ["000000000000000000000000"] }),
  });
  pass(invalidReorder.status === 422, "urutan dengan ID asing ditolak (422)");

  const remove = await fetch(`${base}/api/admin/pages/${home.id}/sections/${sectionId}`, {
    method: "DELETE",
    headers: { origin, ...headers() },
  });
  pass(remove.status === 200, "hapus seksi 200");

  const heroRemove = await fetch(`${base}/api/admin/pages/${home.id}/sections/${heroId}`, {
    method: "DELETE",
    headers: { origin, ...headers() },
  });
  pass(heroRemove.status === 200, "hapus seksi hero 200");

  const missing = await fetch(`${base}/api/admin/pages/${home.id}/sections/${sectionId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ title: "Tidak ada" }),
  });
  pass(missing.status === 404, "seksi terhapus tidak dapat diubah (404)");

  const unknownPage = await fetch(`${base}/api/admin/pages/000000000000000000000000/sections`, {
    headers: headers(),
  });
  pass(unknownPage.status === 404, "halaman tidak dikenal 404");
}

main().catch((error: unknown) => {
  console.error("smoke builder gagal:", error instanceof Error ? error.message : "unknown");
  if (error instanceof Error && error.cause) console.error("penyebab:", error.cause);
  process.exit(1);
});
