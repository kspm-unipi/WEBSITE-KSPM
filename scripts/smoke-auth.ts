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

function pass(condition: boolean, label: string) {
  console.log(`${condition ? "OK " : "GAGAL"} ${label}`);
  if (!condition) process.exitCode = 1;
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

  const sessionResponse = await fetch(`${base}/api/auth/session`, {
    headers: { cookie: cookieHeader() },
  });
  const session = (await sessionResponse.json()) as {
    user?: { email?: string; role?: string };
  };

  const unauthenticated = await fetch(`${base}/api/admin/stats`);

  const forgotResponse = await fetch(`${base}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({ email }),
  });

  const resetResponse = await fetch(`${base}/api/auth/reset-password`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({ token: "tidak-valid", password: process.env.SMOKE_TEST_PASSWORD ?? `Smoke-${Date.now()}-Aa1!` }),
  });

  const crossOriginForgot = await fetch(`${base}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://contoh-lain.test" },
    body: JSON.stringify({ email }),
  });

  pass(loginResponse.status === 302, "login kredensial valid (302)");
  pass(session.user?.email === email, "email sesi cocok");
  pass(session.user?.role === "super_admin", "role sesi super_admin");
  pass(
    [...cookieJar.keys()].some((key) => key.includes("session-token")),
    "cookie sesi terpasang",
  );
  pass(unauthenticated.status === 401, "API admin tanpa sesi ditolak (401)");
  pass(forgotResponse.status === 200, "forgot-password memberi respons generik (200)");
  pass(resetResponse.status >= 400, "token reset tidak valid ditolak");
  pass(crossOriginForgot.status === 403, "forgot-password lintas origin ditolak (403)");
}

main().catch((error: unknown) => {
  console.error(
    "smoke gagal:",
    error instanceof Error ? error.message : "kesalahan tidak diketahui",
  );
  process.exit(1);
});
