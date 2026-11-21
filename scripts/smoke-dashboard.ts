import { loadLocalEnv } from "./load-env.ts";

loadLocalEnv();

const base = (process.env.SMOKE_BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const cookieJar = new Map<string, string>();

function captureCookies(response: Response): void {
  const cookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];

  for (const cookie of cookies) {
    const [pair] = cookie.split(";");
    const index = pair.indexOf("=");
    if (index > 0) cookieJar.set(pair.slice(0, index), pair.slice(index + 1));
  }
}

function cookieHeader(): string {
  return [...cookieJar].map(([key, value]) => `${key}=${value}`).join("; ");
}

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";

  if (!email || !password) {
    console.error("ADMIN_EMAIL / ADMIN_PASSWORD belum diisi.");
    process.exit(1);
  }

  const csrfResponse = await fetch(`${base}/api/auth/csrf`, {
    headers: { cookie: cookieHeader() },
  });
  captureCookies(csrfResponse);
  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };

  const form = new URLSearchParams({
    csrfToken,
    email,
    password,
    callbackUrl: `${base}/admin`,
    json: "true",
  });

  const loginResponse = await fetch(`${base}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      cookie: cookieHeader(),
    },
    body: form,
  });
  captureCookies(loginResponse);

  const dashboard = await fetch(`${base}/admin`, {
    headers: { cookie: cookieHeader() },
  });
  const html = await dashboard.text();

  const checks: [string, boolean][] = [
    ["halaman dashboard 200", dashboard.status === 200],
    ["salam pengguna tampil", html.includes("Selamat datang")],
    ["kartu statistik tampil", html.includes("Total artikel")],
    ["workflow tampil", html.includes("Alur publikasi konten")],
    ["grafik artikel tampil", html.includes("Artikel per bulan")],
    ["pencarian admin tampil", html.includes("Cari konten") || html.includes("Cari")],
    ["sidebar navigasi tampil", html.includes("Ringkasan")],
    ["kartu kategori tampil", html.includes("Kategori")],
    ["kartu tag tampil", html.includes(">Tag<")],
  ];

  for (const [label, ok] of checks) console.log(`${ok ? "OK " : "GAGAL"} ${label}`);
  console.log("status /admin:", dashboard.status);

  if (checks.some(([, ok]) => !ok)) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(
    "smoke dashboard gagal:",
    error instanceof Error ? error.message : "kesalahan tidak diketahui",
  );
  process.exit(1);
});
