import { loadLocalEnv } from "./load-env.ts";

loadLocalEnv();

const base = (process.env.SMOKE_BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const cookieJar = new Map<string, string>();
const origin = base;

const HERO_TEST_IMAGE = "/images/banners/smoke-key-image-hero.jpg";
const ABOUT_TEST_IMAGE = "/images/banners/smoke-key-image-about.jpg";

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

interface ImageState {
  image: string;
  publicId: string;
  alt: string;
  caption: string;
  objectX: number;
  objectY: number;
  zoom: number;
  aspect: string;
  objectFit: string;
  size: string;
  sectionId: string | null;
  sectionStatus: string;
  updatedAt: string;
}

interface KeyImagesState {
  hero: ImageState;
  about: ImageState;
  homePageId: string | null;
  aboutPageId: string | null;
}

function encodedUrl(path: string): string {
  return encodeURIComponent(path);
}

async function fetchHtml(path: string): Promise<string> {
  const response = await fetch(`${base}${path}`, { headers: headers() });
  return response.text();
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

  const unauth = await fetch(`${base}/api/admin/key-images`);
  pass(unauth.status === 401, "API gambar utama tanpa sesi ditolak (401)");

  const initialResponse = await fetch(`${base}/api/admin/key-images`, { headers: headers() });
  const initialBody = (await initialResponse.json()) as {
    ok?: boolean;
    data?: KeyImagesState;
    error?: string;
  };
  const initial = initialBody.data;
  pass(initialResponse.status === 200 && Boolean(initial), "state gambar utama terbaca dari database");
  if (!initial) return;

  pass(Boolean(initial.hero.image), `gambar hero aktif: ${initial.hero.image}`);
  pass(Boolean(initial.about.image), `gambar tentang aktif: ${initial.about.image}`);
  pass(initial.hero.sectionStatus !== "missing", "seksi hero homepage tersedia");
  pass(initial.about.sectionStatus !== "missing", "seksi about homepage tersedia");

  const adminPage = await fetch(`${base}/admin/gambar-utama`, { headers: headers() });
  const adminHtml = await adminPage.text();
  pass(adminPage.status === 200, "halaman /admin/gambar-utama 200");
  pass(
    adminHtml.includes("Gambar Hero Homepage") && adminHtml.includes("Gambar Section Tentang"),
    "halaman admin menampilkan kedua kartu gambar",
  );
  pass(
    adminHtml.includes("Unggah dari komputer") && adminHtml.includes("Media Library"),
    "kontrol unggah dan media library tampil",
  );
  pass(
    adminHtml.includes("Simpan &amp; terbitkan") || adminHtml.includes("Simpan & terbitkan"),
    "tombol simpan & terbitkan tampil",
  );

  const crossOrigin = await fetch(`${base}/api/admin/key-images`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      origin: "https://contoh-lain.com",
      ...headers(),
    },
    body: JSON.stringify({ hero: { image: HERO_TEST_IMAGE, publish: true } }),
  });
  pass(crossOrigin.status === 403, "PUT lintas origin ditolak (403)");

  const invalid = await fetch(`${base}/api/admin/key-images`, {
    method: "PUT",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ hero: { image: "", publish: true } }),
  });
  pass(invalid.status === 422, "URL gambar kosong ditolak (422)");

  const heroLabels = {
    image: HERO_TEST_IMAGE,
    publicId: "smoke/key-image-hero",
    alt: "Uji gambar hero",
    objectX: 30,
    objectY: 65,
    zoom: 140,
    aspect: "wide",
    objectFit: "contain",
    size: "lg",
    publish: true,
  };
  const aboutLabels = {
    image: ABOUT_TEST_IMAGE,
    publicId: "smoke/key-image-about",
    alt: "Uji gambar tentang",
    caption: "Uji caption tentang",
    objectX: 70,
    objectY: 20,
    zoom: 115,
    aspect: "square",
    objectFit: "cover",
    size: "md",
    publish: true,
  };

  const update = await fetch(`${base}/api/admin/key-images`, {
    method: "PUT",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ hero: heroLabels, about: aboutLabels }),
  });
  const updateBody = (await update.json()) as {
    ok?: boolean;
    data?: KeyImagesState;
    error?: string;
  };
  pass(update.status === 200 && updateBody.ok === true, "simpan + terbitkan kedua gambar (200)");
  pass(updateBody.data?.hero.image === HERO_TEST_IMAGE, "hero tersimpan dengan URL baru");
  pass(updateBody.data?.hero.publicId === "smoke/key-image-hero", "public_id hero tersimpan");
  pass(updateBody.data?.about.image === ABOUT_TEST_IMAGE, "tentang tersimpan dengan URL baru");
  pass(updateBody.data?.about.publicId === "smoke/key-image-about", "public_id tentang tersimpan");
  pass(updateBody.data?.hero.objectFit === "contain", "object-fit hero tersimpan");
  pass(updateBody.data?.about.aspect === "square", "aspect ratio tentang tersimpan");
  pass(updateBody.data?.hero.size === "lg", "ukuran gambar hero tersimpan");
  pass(updateBody.data?.about.size === "md", "ukuran gambar tentang tersimpan");

  const homeHtml = await fetchHtml("/");
  pass(homeHtml.includes(encodedUrl(HERO_TEST_IMAGE)), "gambar hero baru tampil di homepage publik");
  pass(homeHtml.includes(encodedUrl(ABOUT_TEST_IMAGE)), "gambar tentang baru tampil di homepage publik");
  pass(/--sd-img-x:\s*30%/.test(homeHtml), "posisi X hero terkirim ke CSS publik (30%)");
  pass(/--sd-img-y:\s*65%/.test(homeHtml), "posisi Y hero terkirim ke CSS publik (65%)");
  pass(/--sd-img-zoom:\s*1\.4/.test(homeHtml), "zoom hero terkirim ke CSS publik (1.4)");
  pass(/--sd-img-fit:\s*contain/.test(homeHtml), "object-fit hero terkirim ke CSS publik (contain)");
  pass(/--sd-img-x:\s*70%/.test(homeHtml), "posisi X tentang terkirim ke CSS publik (70%)");

  const aboutHtml = await fetchHtml("/tentang");
  pass(aboutHtml.includes(encodedUrl(ABOUT_TEST_IMAGE)), "gambar tentang baru tampil di /tentang");
  pass(aboutHtml.includes("Uji caption tentang") || adminHtml.includes("Uji caption tentang"), "caption tentang tersimpan");

  const withoutPublish = await fetch(`${base}/api/admin/key-images`, {
    method: "PUT",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ hero: { image: initial.hero.image } }),
  });
  const withoutPublishBody = (await withoutPublish.json()) as { data?: KeyImagesState };
  pass(withoutPublish.status === 200, "simpan tanpa publikasi diterima (200)");
  pass(
    withoutPublishBody.data?.hero.image === initial.hero.image,
    "simpan tanpa publikasi mengembalikan gambar asli",
  );

  const restoreHero = {
    image: initial.hero.image,
    publicId: initial.hero.publicId,
    alt: initial.hero.alt,
    objectX: initial.hero.objectX,
    objectY: initial.hero.objectY,
    zoom: initial.hero.zoom,
    aspect: initial.hero.aspect,
    objectFit: initial.hero.objectFit,
    size: initial.hero.size,
    publish: initial.hero.sectionStatus === "published",
  };
  const restoreAbout = {
    image: initial.about.image,
    publicId: initial.about.publicId,
    alt: initial.about.alt,
    caption: initial.about.caption,
    objectX: initial.about.objectX,
    objectY: initial.about.objectY,
    zoom: initial.about.zoom,
    aspect: initial.about.aspect,
    objectFit: initial.about.objectFit,
    size: initial.about.size,
    publish: initial.about.sectionStatus === "published",
  };

  const restore = await fetch(`${base}/api/admin/key-images`, {
    method: "PUT",
    headers: { "content-type": "application/json", origin, ...headers() },
    body: JSON.stringify({ hero: restoreHero, about: restoreAbout }),
  });
  const restoreBody = (await restore.json()) as { ok?: boolean; data?: KeyImagesState };
  pass(restore.status === 200 && restoreBody.ok === true, "nilai asli berhasil dikembalikan");
  pass(restoreBody.data?.hero.image === initial.hero.image, "URL hero kembali ke aslinya");
  pass(restoreBody.data?.about.image === initial.about.image, "URL tentang kembali ke aslinya");
  pass(restoreBody.data?.hero.objectFit === initial.hero.objectFit, "object-fit hero kembali");
  pass(restoreBody.data?.about.aspect === initial.about.aspect, "aspect tentang kembali");
  pass(restoreBody.data?.hero.size === initial.hero.size, "ukuran gambar hero kembali");

  const finalHome = await fetchHtml("/");
  pass(!finalHome.includes(encodedUrl(HERO_TEST_IMAGE)), "gambar uji hero tidak tersisa di homepage");
  pass(!finalHome.includes(encodedUrl(ABOUT_TEST_IMAGE)), "gambar uji tentang tidak tersisa di homepage");
  pass(finalHome.includes(encodedUrl(initial.hero.image)), "gambar hero asli kembali tampil di homepage");

  const finalAbout = await fetchHtml("/tentang");
  pass(finalAbout.includes(encodedUrl(initial.about.image)), "gambar tentang asli kembali di /tentang");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
