import { loadLocalEnv } from "./load-env.ts";

loadLocalEnv();

const base = (process.env.SMOKE_BASE_URL ?? "http://localhost:3102").replace(/\/$/, "");
const origin = base;
const TEST_PASSWORD = process.env.SMOKE_TEST_PASSWORD ?? `Smoke-${Date.now()}-Aa1!`;

function pass(condition: boolean, label: string) {
  console.log(`${condition ? "OK " : "GAGAL"} ${label}`);
  if (!condition) process.exitCode = 1;
}

class Client {
  private jar = new Map<string, string>();

  private capture(response: Response): void {
    const cookies =
      typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
    for (const cookie of cookies) {
      const [pair] = cookie.split(";");
      const index = pair.indexOf("=");
      if (index > 0) this.jar.set(pair.slice(0, index), pair.slice(index + 1));
    }
  }

  headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "),
      ...extra,
    };
  }

  async fetch(path: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers: { ...this.headers((init?.headers as Record<string, string>) ?? {}) },
    });
    this.capture(response);
    return response;
  }

  async json<T>(path: string, init?: RequestInit): Promise<{ status: number; body: T }> {
    const response = await this.fetch(path, init);
    const body = (await response.json().catch(() => null)) as T;
    return { status: response.status, body };
  }

  async login(email: string, password: string): Promise<string | null> {
    const csrfResponse = await this.fetch("/api/auth/csrf");
    const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };

    const loginResponse = await this.fetch("/api/auth/callback/credentials", {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        csrfToken,
        email,
        password,
        callbackUrl: `${base}/admin`,
        json: "true",
      }),
    });
    this.capture(loginResponse);

    const session = await this.json<{ user?: { email?: string } }>("/api/auth/session");
    return session.body?.user?.email ?? null;
  }
}

interface ApiEnvelope<T> {
  ok?: boolean;
  data?: T;
  error?: string;
  details?: { fieldErrors?: Record<string, string[]> };
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  avatar: string;
  lastLoginAt: string;
}

interface AdminUserList {
  items: AdminUserRow[];
  total: number;
  page: number;
  pageCount: number;
}

interface ActivityList {
  items: { action: string; description: string; createdAt: string }[];
  total: number;
}

function mutationHeaders(client: Client, extra: Record<string, string> = {}): Record<string, string> {
  return client.headers({ origin, "content-type": "application/json", ...extra });
}

async function main(): Promise<void> {
  const superEmail = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
  const superPassword = process.env.ADMIN_PASSWORD ?? "";
  const superClient = new Client();

  const loggedEmail = await superClient.login(superEmail, superPassword);
  pass(loggedEmail === superEmail || Boolean(loggedEmail), "login Super Admin aktif");

  const baseline = await superClient.json<ApiEnvelope<AdminUserList>>(
    "/api/admin/users?perPage=100",
  );
  pass(baseline.status === 200 && Boolean(baseline.body.data), "daftar pengguna terbaca");
  pass(
    JSON.stringify(baseline.body).includes("passwordHash") === false &&
      JSON.stringify(baseline.body).includes("$2") === false,
    "API tidak membocorkan hash kata sandi",
  );

  const superUser = baseline.body.data?.items.find(
    (item) => item.email.toLowerCase() === superEmail,
  );
  pass(
    Boolean(superUser) && superUser?.role === "super_admin",
    "akun environment adalah Super Admin",
  );
  if (!superUser) return;

  const page = await superClient.fetch("/admin/pengguna");
  const pageHtml = await page.text();
  pass(page.status === 200, "halaman /admin/pengguna 200");
  pass(
    pageHtml.includes("Tambah pengguna") && pageHtml.includes("Pengguna dashboard"),
    "halaman pengguna menampilkan manajemen akun",
  );

  const crossOrigin = await fetch(`${base}/api/admin/users`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://contoh-lain.com" },
    body: JSON.stringify({}),
  });
  pass(crossOrigin.status === 401 || crossOrigin.status === 403, "POST lintas origin ditolak");

  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const fixtures = [
    { key: "admin", role: "admin", email: `smoke.admin.${stamp}@example.com`, name: "Smoke Admin" },
    { key: "editor", role: "editor", email: `smoke.editor.${stamp}@example.com`, name: "Smoke Editor" },
    { key: "viewer", role: "viewer", email: `smoke.viewer.${stamp}@example.com`, name: "Smoke Viewer" },
  ] as const;

  const createdIds: Record<string, string> = {};

  try {
    const invalidEmail = await superClient.json<ApiEnvelope<AdminUserRow>>(
      "/api/admin/users",
      {
        method: "POST",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({
          name: "Email Salah",
          email: "bukan-email",
          role: "editor",
          isActive: true,
          password: TEST_PASSWORD,
        }),
      },
    );
    pass(invalidEmail.status === 422, "email tidak valid ditolak (422)");

    const weakPassword = await superClient.json<ApiEnvelope<AdminUserRow>>(
      "/api/admin/users",
      {
        method: "POST",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({
          name: "Sandi Lemah",
          email: `smoke.weak.${stamp}@example.com`,
          role: "editor",
          isActive: true,
          password: "x".repeat(6),
        }),
      },
    );
    pass(weakPassword.status === 422, "password lemah ditolak (422)");

    for (const fixture of fixtures) {
      const created = await superClient.json<ApiEnvelope<AdminUserRow>>(
        "/api/admin/users",
        {
          method: "POST",
          headers: mutationHeaders(superClient),
          body: JSON.stringify({
            name: fixture.name,
            email: fixture.email,
            role: fixture.role,
            isActive: true,
            avatar: "",
            password: TEST_PASSWORD,
          }),
        },
      );
      const row = created.body.data;
      if (row) createdIds[fixture.key] = row.id;
      pass(
        created.status === 201 && row?.role === fixture.role,
        `buat akun ${fixture.role} (201)`,
      );
      pass(
        Boolean(row) &&
          JSON.stringify(created.body).includes("passwordHash") === false &&
          JSON.stringify(created.body).includes("$2") === false,
        `respons tambah ${fixture.role} tidak memuat hash`,
      );
    }

    const editorId = createdIds.editor;
    const viewerId = createdIds.viewer;
    const adminId = createdIds.admin;

    const duplicate = await superClient.json<ApiEnvelope<AdminUserRow>>(
      "/api/admin/users",
      {
        method: "POST",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({
          name: "Duplikat",
          email: fixtures[1].email,
          role: "editor",
          isActive: true,
          password: TEST_PASSWORD,
        }),
      },
    );
    pass(duplicate.status === 409, "email duplikat ditolak (409)");

    const search = await superClient.json<ApiEnvelope<AdminUserList>>(
      `/api/admin/users?q=${encodeURIComponent(stamp)}&perPage=50`,
    );
    pass(
      search.status === 200 && (search.body.data?.total ?? 0) >= 3,
      "pencarian pengguna berfungsi",
    );

    const roleFilter = await superClient.json<ApiEnvelope<AdminUserList>>(
      "/api/admin/users?role=viewer&perPage=50",
    );
    pass(
      roleFilter.status === 200 &&
        (roleFilter.body.data?.items ?? []).every((item) => item.role === "viewer"),
      "filter role berfungsi",
    );

    const updated = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${viewerId}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({
          name: "Smoke Viewer Diperbarui",
          role: "editor",
          avatar: "/images/logo/kspm-unipi-original.png",
        }),
      },
    );
    pass(
      updated.status === 200 &&
        updated.body.data?.name === "Smoke Viewer Diperbarui" &&
        updated.body.data?.role === "editor" &&
        updated.body.data?.avatar === "/images/logo/kspm-unipi-original.png",
      "edit nama, profil, dan role tersimpan",
    );

    const clearedAvatar = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${viewerId}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({ avatar: "" }),
      },
    );
    pass(
      clearedAvatar.status === 200 && clearedAvatar.body.data?.avatar === "",
      "avatar dapat dikosongkan kembali",
    );

    const deactivated = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${editorId}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({ isActive: false }),
      },
    );
    pass(
      deactivated.status === 200 && deactivated.body.data?.isActive === false,
      "akun dapat dinonaktifkan",
    );

    const inactiveLogin = new Client();
    const inactiveSession = await inactiveLogin.login(fixtures[1].email, TEST_PASSWORD);
    pass(!inactiveSession, "akun nonaktif tidak dapat login");

    const inactiveFilter = await superClient.json<ApiEnvelope<AdminUserList>>(
      `/api/admin/users?status=inactive&q=${encodeURIComponent(fixtures[1].email)}`,
    );
    pass(
      inactiveFilter.status === 200 && (inactiveFilter.body.data?.total ?? 0) === 1,
      "filter status nonaktif berfungsi",
    );

    const reactivated = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${editorId}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({ isActive: true }),
      },
    );
    pass(
      reactivated.status === 200 && reactivated.body.data?.isActive === true,
      "akun dapat diaktifkan kembali",
    );

    const resetLink = await superClient.json<ApiEnvelope<{ url: string; expiresAt: string }>>(
      `/api/admin/users/${editorId}/reset-link`,
      { method: "POST", headers: mutationHeaders(superClient) },
    );
    const resetUrl = resetLink.body.data?.url ?? "";
    pass(
      resetLink.status === 200 &&
        resetUrl.includes("/admin/reset-password?token=") &&
        Boolean(resetLink.body.data?.expiresAt),
      "tautan reset kata sandi dibuat aman",
    );

    const resetPath = resetUrl.replace(/^https?:\/\/[^/]+/i, "");
    const resetPage = await fetch(`${base}${resetPath}`);
    const resetHtml = await resetPage.text();
    pass(
      resetPage.status === 200 && /password baru|kata sandi/i.test(resetHtml),
      "halaman reset terbuka (200)",
    );

    const roleClients: { key: string; email: string; id: string; client: Client }[] = [];
    for (const fixture of [
      { key: "admin", id: adminId, email: fixtures[0].email },
      { key: "editor", id: editorId, email: fixtures[1].email },
      { key: "viewer", id: viewerId, email: fixtures[2].email },
    ]) {
      const client = new Client();
      const session = await client.login(fixture.email, TEST_PASSWORD);
      pass(Boolean(session), `akun ${fixture.key} dapat login`);
      roleClients.push({ ...fixture, client });
    }

    for (const entry of roleClients) {
      const listDenied = await entry.client.json<ApiEnvelope<AdminUserList>>("/api/admin/users");
      pass(listDenied.status === 403, `${entry.key} tidak dapat membaca daftar pengguna (403)`);

      const createDenied = await entry.client.json<ApiEnvelope<AdminUserRow>>(
        "/api/admin/users",
        {
          method: "POST",
          headers: mutationHeaders(entry.client),
          body: JSON.stringify({
            name: "Tidak Boleh",
            email: `denied.${entry.key}.${stamp}@example.com`,
            role: "super_admin",
            isActive: true,
            password: TEST_PASSWORD,
          }),
        },
      );
      pass(
        createDenied.status === 403,
        `${entry.key} tidak dapat membuat akun Super Admin (403)`,
      );

      const patchDenied = await entry.client.json<ApiEnvelope<AdminUserRow>>(
        `/api/admin/users/${editorId}`,
        {
          method: "PATCH",
          headers: mutationHeaders(entry.client),
          body: JSON.stringify({ role: "admin" }),
        },
      );
      pass(patchDenied.status === 403, `${entry.key} tidak dapat mengubah role (403)`);

      const deleteDenied = await entry.client.json<ApiEnvelope<{ id: string }>>(
        `/api/admin/users/${viewerId}`,
        { method: "DELETE", headers: mutationHeaders(entry.client) },
      );
      pass(deleteDenied.status === 403, `${entry.key} tidak dapat menghapus akun (403)`);

      const activityDenied = await entry.client.json<ApiEnvelope<ActivityList>>(
        `/api/admin/users/${editorId}/activity`,
      );
      pass(
        activityDenied.status === 403,
        `${entry.key} tidak dapat melihat aktivitas pengguna (403)`,
      );

      const pageDenied = await entry.client.fetch("/admin/pengguna", { redirect: "manual" });
      pass(
        pageDenied.status === 307 || pageDenied.status === 308,
        `${entry.key} dialihkan dari halaman pengguna`,
      );
    }

    const editorActivity = await superClient.json<ApiEnvelope<ActivityList>>(
      `/api/admin/users/${editorId}/activity?perPage=50`,
    );
    const activityActions = (editorActivity.body.data?.items ?? []).map((item) => item.action);
    pass(
      editorActivity.status === 200 && activityActions.includes("login"),
      "aktivitas per pengguna tercatat (login)",
    );

    const superRoleChange = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${superUser.id}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({ role: "admin" }),
      },
    );
    pass(superRoleChange.status === 403, "role Super Admin tidak dapat diubah (403)");

    const superDeactivate = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${superUser.id}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({ isActive: false }),
      },
    );
    pass(superDeactivate.status === 403, "Super Admin tidak dapat dinonaktifkan (403)");

    const selfDeactivate = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${superUser.id}`,
      {
        method: "PATCH",
        headers: mutationHeaders(superClient),
        body: JSON.stringify({ isActive: false }),
      },
    );
    pass(selfDeactivate.status === 403, "Super Admin terakhir tetap aktif (403)");

    const superDelete = await superClient.json<ApiEnvelope<{ id: string }>>(
      `/api/admin/users/${superUser.id}`,
      { method: "DELETE", headers: mutationHeaders(superClient) },
    );
    pass(superDelete.status === 403, "akun Super Admin tidak dapat dihapus (403)");

    const crossOriginDelete = await fetch(`${base}/api/admin/users/${viewerId}`, {
      method: "DELETE",
      headers: { origin: "https://contoh-lain.com", ...superClient.headers() },
    });
    pass(crossOriginDelete.status === 403, "DELETE lintas origin ditolak (403)");

    for (const fixture of fixtures) {
      const id = createdIds[fixture.key];
      const deleted = await superClient.json<ApiEnvelope<{ id: string }>>(
        `/api/admin/users/${id}`,
        { method: "DELETE", headers: mutationHeaders(superClient) },
      );
      pass(deleted.status === 200, `hapus akun ${fixture.role} (200)`);

      const gone = await superClient.json<ApiEnvelope<AdminUserRow>>(`/api/admin/users/${id}`);
      pass(gone.status === 404, `akun ${fixture.role} tidak ditemukan setelah dihapus (404)`);
    }

    const finalSuper = await superClient.json<ApiEnvelope<AdminUserRow>>(
      `/api/admin/users/${superUser.id}`,
    );
    pass(
      finalSuper.status === 200 &&
        finalSuper.body.data?.role === "super_admin" &&
        finalSuper.body.data?.isActive === true,
      "akun Super Admin existing tetap utuh",
    );

    const deleteActivity = await superClient.json<ApiEnvelope<ActivityList>>(
      `/api/admin/users/${superUser.id}/activity?perPage=100`,
    );
    const superActions = (deleteActivity.body.data?.items ?? []).map((item) => item.action);
    pass(
      superActions.includes("create") &&
        superActions.includes("role_change") &&
        superActions.includes("status_change") &&
        superActions.includes("password_reset_request") &&
        superActions.includes("delete"),
      "activity_logs mencatat tambah, role, status, reset, dan hapus",
    );
  } finally {
    for (const fixture of fixtures) {
      const id = createdIds[fixture.key];
      if (!id) continue;
      await superClient
        .fetch(`/api/admin/users/${id}`, { method: "DELETE", headers: superClient.headers() })
        .catch(() => undefined);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
