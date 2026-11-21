"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { roleLabels } from "@/lib/auth/permissions";
import { actionLabels } from "@/lib/admin/activity-labels";
import { adminRoles } from "@/lib/validation/common";

type AdminRole = (typeof adminRoles)[number];

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  avatar: string;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserPage {
  items: AdminUserItem[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
}

interface UserManagerProps {
  initial: AdminUserPage;
  currentUserId: string;
  canManageSuperAdmin: boolean;
}

const roleTone: Record<AdminRole, string> = {
  super_admin: "border-gold-300 bg-gold-50 text-gold-800",
  admin: "border-royal-200 bg-royal-50 text-royal-700",
  editor: "border-navy-200 bg-navy-50 text-navy-700",
  viewer: "border-slate-200 bg-slate-50 text-slate-600",
};

function formatDate(value: string): string {
  if (!value) return "Belum pernah";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string; details?: { fieldErrors?: Record<string, string[]> } }
    | null;

  if (!response.ok || !payload?.ok) {
    const detail = payload?.details?.fieldErrors
      ? Object.values(payload.details.fieldErrors).flat()[0]
      : "";
    const error = new Error(detail || payload?.error || "Permintaan gagal.") as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  return payload.data as T;
}

interface AdminActivityItem {
  id: string;
  action: string;
  entityType: string;
  description: string;
  ip: string;
  createdAt: string;
}

interface AdminActivityPage {
  items: AdminActivityItem[];
  total: number;
  page: number;
  pageCount: number;
}

const emptyCreate = {
  name: "",
  email: "",
  role: "editor" as AdminRole,
  isActive: true,
  avatar: "",
  password: "",
};

function formatDateTime(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function UserManager({ initial, currentUserId, canManageSuperAdmin }: UserManagerProps) {
  const { showToast, toastView } = useToast();

  const [data, setData] = useState<AdminUserPage>(initial);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreate);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState("");

  const [editing, setEditing] = useState<AdminUserItem | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "viewer" as AdminRole,
    isActive: true,
    avatar: "",
  });
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");

  const [resetting, setResetting] = useState<AdminUserItem | null>(null);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetLink, setResetLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [resetCopied, setResetCopied] = useState(false);

  const [toggling, setToggling] = useState<AdminUserItem | null>(null);
  const [toggleBusy, setToggleBusy] = useState(false);

  const [deleting, setDeleting] = useState<AdminUserItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [activityUser, setActivityUser] = useState<AdminUserItem | null>(null);
  const [activityItems, setActivityItems] = useState<AdminActivityItem[]>([]);
  const [activityPage, setActivityPage] = useState(1);
  const [activityPageCount, setActivityPageCount] = useState(1);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);

    try {
      const params = new URLSearchParams({
        q: debouncedQ,
        role,
        status,
        page: String(page),
      });
      const result = await readJson<AdminUserPage>(
        await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" }),
      );
      if (id === requestId.current) setData(result);
    } catch (error) {
      if (id === requestId.current) {
        showToast("error", error instanceof Error ? error.message : "Gagal memuat pengguna.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedQ, role, status, page, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const roleChoices = canManageSuperAdmin ? adminRoles : adminRoles.filter((item) => item !== "super_admin");

  function openEdit(user: AdminUserItem) {
    setEditing(user);
    setEditError("");
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      avatar: user.avatar,
    });
  }

  async function submitCreate(event: FormEvent) {
    event.preventDefault();
    setCreateError("");
    setCreateBusy(true);

    try {
      await readJson<AdminUserItem>(
        await fetch("/api/admin/users", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...createForm,
            avatar: createForm.avatar.trim() || undefined,
          }),
        }),
      );
      showToast("success", `Pengguna ${createForm.email} berhasil ditambahkan.`);
      setCreateOpen(false);
      setCreateForm(emptyCreate);
      await load();
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : "Gagal menambah pengguna.");
    } finally {
      setCreateBusy(false);
    }
  }

  async function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setEditError("");
    setEditBusy(true);

    try {
      await readJson<AdminUserItem>(
        await fetch(`/api/admin/users/${editing.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...editForm,
            avatar: editForm.avatar.trim(),
          }),
        }),
      );
      showToast("success", "Perubahan pengguna tersimpan.");
      setEditing(null);
      await load();
    } catch (error) {
      setEditError(error instanceof Error ? error.message : "Gagal menyimpan perubahan.");
    } finally {
      setEditBusy(false);
    }
  }

  async function confirmToggle() {
    if (!toggling) return;
    setToggleBusy(true);

    try {
      await readJson<AdminUserItem>(
        await fetch(`/api/admin/users/${toggling.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ isActive: !toggling.isActive }),
        }),
      );
      showToast("success", toggling.isActive ? "Akun dinonaktifkan." : "Akun diaktifkan kembali.");
      setToggling(null);
      await load();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal mengubah status akun.");
    } finally {
      setToggleBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);

    try {
      await readJson<{ id: string }>(
        await fetch(`/api/admin/users/${deleting.id}`, { method: "DELETE" }),
      );
      showToast("success", `Akun ${deleting.email} telah dihapus.`);
      setDeleting(null);
      await load();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menghapus akun.");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function loadActivity(user: AdminUserItem, nextPage: number, append: boolean) {
    setActivityLoading(true);
    setActivityError("");

    try {
      const result = await readJson<AdminActivityPage>(
        await fetch(`/api/admin/users/${user.id}/activity?page=${nextPage}&perPage=20`, {
          cache: "no-store",
        }),
      );
      setActivityItems((prev) => (append ? [...prev, ...result.items] : result.items));
      setActivityPage(result.page);
      setActivityPageCount(result.pageCount);
      setActivityTotal(result.total);
    } catch (error) {
      setActivityError(error instanceof Error ? error.message : "Gagal memuat aktivitas.");
    } finally {
      setActivityLoading(false);
    }
  }

  function openActivity(user: AdminUserItem) {
    setActivityUser(user);
    setActivityItems([]);
    setActivityPage(1);
    setActivityPageCount(1);
    setActivityTotal(0);
    void loadActivity(user, 1, false);
  }

  async function generateReset(user: AdminUserItem) {
    setResetting(user);
    setResetLink(null);
    setResetCopied(false);
    setResetBusy(true);

    try {
      const result = await readJson<{ url: string; expiresAt: string }>(
        await fetch(`/api/admin/users/${user.id}/reset-link`, { method: "POST" }),
      );
      setResetLink(result);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal membuat tautan reset.");
      setResetting(null);
    } finally {
      setResetBusy(false);
    }
  }

  async function copyReset() {
    if (!resetLink) return;
    try {
      await navigator.clipboard.writeText(resetLink.url);
      setResetCopied(true);
      showToast("success", "Tautan disalin ke clipboard.");
    } catch {
      showToast("error", "Clipboard tidak tersedia. Salin tautan secara manual.");
    }
  }

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Sistem
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Pengguna dashboard
          </h1>
          <p className="mt-1.5 text-[12px] text-slate-500">
            Kelola akun, role, status aktif, dan tautan reset kata sandi. Role menentukan izin akses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreateOpen(true);
            setCreateError("");
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-royal-600"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Tambah pengguna
        </button>
      </div>

      <section className="rounded-2xl border border-navy-100 bg-white">
        <div className="flex flex-col gap-3 border-b border-navy-50 p-4 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Cari pengguna</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau email…"
              className="w-full rounded-lg border border-navy-100 bg-white py-2.5 pl-9 pr-3 text-[12px] text-navy-950 outline-none transition focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
            />
          </label>

          <select
            value={role}
            onChange={(event) => {
              setRole(event.target.value);
              setPage(1);
            }}
            aria-label="Filter role"
            className="rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-[12px] font-medium text-navy-800"
          >
            <option value="all">Semua role</option>
            {adminRoles.map((item) => (
              <option key={item} value={item}>
                {roleLabels[item]}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter status"
            className="rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-[12px] font-medium text-navy-800"
          >
            <option value="all">Semua status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-navy-50 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Login terakhir</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {data.items.map((user) => {
                const isSelf = user.id === currentUserId;
                const isSuperTarget = user.role === "super_admin";
                const protectedFromActor = isSuperTarget && !canManageSuperAdmin;

                return (
                  <tr key={user.id} className="text-[12px] text-navy-900">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-navy-950 text-[10.5px] font-bold text-gold-300">
                          {user.avatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={user.avatar}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            initials(user.name)
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-950">
                            {user.name}
                            {isSelf ? (
                              <span className="ml-2 rounded bg-royal-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-royal-700">
                                Anda
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${roleTone[user.role]}`}
                      >
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={
                          user.isActive
                            ? "inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700"
                            : "inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500"
                        }
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${user.isActive ? "bg-emerald-500" : "bg-slate-400"}`}
                          aria-hidden="true"
                        />
                        {user.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-500">
                      {formatDate(user.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openActivity(user)}
                          title="Lihat aktivitas pengguna"
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-mist hover:text-navy-900"
                        >
                          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="sr-only">Aktivitas {user.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(user)}
                          disabled={protectedFromActor}
                          title={protectedFromActor ? "Hanya Super Admin dapat mengelola akun ini" : "Edit pengguna"}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-mist hover:text-navy-900 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="sr-only">Edit {user.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void generateReset(user)}
                          disabled={protectedFromActor || !user.isActive}
                          title="Buat tautan reset kata sandi"
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-mist hover:text-navy-900 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="sr-only">Reset kata sandi {user.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setToggling(user)}
                          disabled={protectedFromActor || isSelf || isSuperTarget}
                          title={
                            isSelf
                              ? "Tidak dapat menonaktifkan akun sendiri"
                              : isSuperTarget
                                ? "Akun Super Admin tidak dapat dinonaktifkan"
                                : user.isActive
                                  ? "Nonaktifkan akun"
                                  : "Aktifkan akun"
                          }
                          className={`grid h-8 w-8 place-items-center rounded-lg transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-30 ${
                            user.isActive ? "text-red-500 hover:text-red-700" : "text-emerald-600 hover:text-emerald-800"
                          }`}
                        >
                          {user.isActive ? (
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span className="sr-only">
                            {user.isActive ? "Nonaktifkan" : "Aktifkan"} {user.name}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(user)}
                          disabled={protectedFromActor || isSelf || isSuperTarget}
                          title={
                            isSelf
                              ? "Tidak dapat menghapus akun sendiri"
                              : isSuperTarget
                                ? "Akun Super Admin tidak dapat dihapus"
                                : "Hapus akun"
                          }
                          className="grid h-8 w-8 place-items-center rounded-lg text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="sr-only">Hapus {user.name}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center">
                    <ShieldCheck className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
                    <p className="mt-2 text-[12px] font-semibold text-navy-900">
                      Tidak ada pengguna yang cocok
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Ubah kata kunci atau filter, atau tambahkan pengguna baru.
                    </p>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-navy-50 px-4 py-3">
          <p className="text-[11px] text-slate-500">
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Memuat…
              </span>
            ) : (
              `${data.total.toLocaleString("id-ID")} pengguna · halaman ${data.page} dari ${data.pageCount}`
            )}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-100 px-2.5 py-1.5 text-[11px] font-semibold text-navy-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(data.pageCount, value + 1))}
              disabled={page >= data.pageCount || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-100 px-2.5 py-1.5 text-[11px] font-semibold text-navy-800 disabled:opacity-40"
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Modal tambah pengguna */}
      {createOpen ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-navy-950/50 p-4 backdrop-blur-sm sm:items-center">
          <form
            onSubmit={submitCreate}
            className="w-full max-w-lg rounded-2xl border border-navy-100 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
              <div>
                <h2 className="text-[14px] font-bold text-navy-950">Tambah pengguna</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Akun baru langsung dapat login dengan password yang Anda tetapkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-mist hover:text-navy-900"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-5 py-4">
              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">Nama lengkap</span>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={createForm.name}
                  onChange={(event) => setCreateForm((form) => ({ ...form, name: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">Email</span>
                <input
                  required
                  type="email"
                  value={createForm.email}
                  onChange={(event) => setCreateForm((form) => ({ ...form, email: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">
                  Foto profil (opsional)
                </span>
                <input
                  type="text"
                  inputMode="url"
                  placeholder="https://res.cloudinary.com/... atau /images/..."
                  value={createForm.avatar}
                  onChange={(event) => setCreateForm((form) => ({ ...form, avatar: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-semibold text-navy-900">Role</span>
                  <select
                    value={createForm.role}
                    onChange={(event) =>
                      setCreateForm((form) => ({ ...form, role: event.target.value as AdminRole }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px]"
                  >
                    {roleChoices.map((item) => (
                      <option key={item} value={item}>
                        {roleLabels[item]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-end gap-2 pb-2.5">
                  <input
                    type="checkbox"
                    checked={createForm.isActive}
                    onChange={(event) =>
                      setCreateForm((form) => ({ ...form, isActive: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-navy-200"
                  />
                  <span className="text-[11.5px] font-medium text-navy-900">Akun aktif</span>
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">Password awal</span>
                <input
                  required
                  type="password"
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                  value={createForm.password}
                  onChange={(event) =>
                    setCreateForm((form) => ({ ...form, password: event.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                />
                <span className="mt-1 block text-[10.5px] text-slate-500">
                  Minimal 12 karakter dengan huruf kecil, huruf besar, dan angka. Mintalah pengguna
                  mengganti password setelah login pertama.
                </span>
              </label>

              {createError ? (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                  {createError}
                </p>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 border-t border-navy-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-navy-100 px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-mist"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={createBusy}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2 text-[11.5px] font-semibold text-white hover:bg-royal-600 disabled:opacity-60"
              >
                {createBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                Simpan pengguna
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Modal edit pengguna */}
      {editing ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-navy-950/50 p-4 backdrop-blur-sm sm:items-center">
          <form
            onSubmit={submitEdit}
            className="w-full max-w-lg rounded-2xl border border-navy-100 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
              <div>
                <h2 className="text-[14px] font-bold text-navy-950">Edit pengguna</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">{editing.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-mist hover:text-navy-900"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-5 py-4">
              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">Nama lengkap</span>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={editForm.name}
                  onChange={(event) => setEditForm((form) => ({ ...form, name: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">Email</span>
                <input
                  required
                  type="email"
                  value={editForm.email}
                  onChange={(event) => setEditForm((form) => ({ ...form, email: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                />
                <span className="mt-1 block text-[10.5px] text-slate-500">
                  Mengubah email akan mengakhiri sesi aktif pengguna tersebut.
                </span>
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-navy-900">
                  Foto profil (opsional)
                </span>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-navy-950 text-[10px] font-bold text-gold-300">
                    {editForm.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={editForm.avatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initials(editForm.name || editing.name)
                    )}
                  </span>
                  <input
                    type="text"
                    inputMode="url"
                    placeholder="https://res.cloudinary.com/... atau /images/..."
                    value={editForm.avatar}
                    onChange={(event) =>
                      setEditForm((form) => ({ ...form, avatar: event.target.value }))
                    }
                    className="w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] outline-none focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
                  />
                </div>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-semibold text-navy-900">Role</span>
                  <select
                    value={editForm.role}
                    disabled={editing.id === currentUserId || editing.role === "super_admin"}
                    onChange={(event) =>
                      setEditForm((form) => ({ ...form, role: event.target.value as AdminRole }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-navy-100 px-3 py-2.5 text-[12px] disabled:bg-mist disabled:text-slate-500"
                  >
                    {roleChoices.map((item) => (
                      <option key={item} value={item}>
                        {roleLabels[item]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-end gap-2 pb-2.5">
                  <input
                    type="checkbox"
                    checked={editForm.isActive}
                    disabled={editing.id === currentUserId || editing.role === "super_admin"}
                    onChange={(event) =>
                      setEditForm((form) => ({ ...form, isActive: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-navy-200"
                  />
                  <span className="text-[11.5px] font-medium text-navy-900">Akun aktif</span>
                </label>
              </div>

              {editing.role === "super_admin" ? (
                <p className="rounded-lg border border-gold-200 bg-gold-50 px-3 py-2 text-[10.5px] text-gold-800">
                  Role dan status akun Super Admin dikunci oleh kebijakan keamanan. Nama, email,
                  dan foto profil masih dapat diperbarui.
                </p>
              ) : null}

              {editForm.role !== editing.role || editForm.isActive !== editing.isActive ? (
                <p className="rounded-lg border border-gold-200 bg-gold-50 px-3 py-2 text-[10.5px] text-gold-800">
                  Perubahan role atau status akan mengakhiri semua sesi aktif pengguna ini.
                </p>
              ) : null}

              {editError ? (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                  {editError}
                </p>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 border-t border-navy-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-navy-100 px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-mist"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={editBusy}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2 text-[11.5px] font-semibold text-white hover:bg-royal-600 disabled:opacity-60"
              >
                {editBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                Simpan perubahan
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Modal tautan reset */}
      {resetting ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-navy-950/50 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-lg rounded-2xl border border-navy-100 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
              <div>
                <h2 className="text-[14px] font-bold text-navy-950">Tautan reset kata sandi</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">{resetting.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setResetting(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-mist hover:text-navy-900"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-5 py-5">
              {resetBusy ? (
                <p className="inline-flex items-center gap-2 text-[12px] text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Membuat tautan aman…
                </p>
              ) : resetLink ? (
                <>
                  <p className="text-[11.5px] leading-relaxed text-slate-600">
                    Tautan hanya ditampilkan sekali di layar ini dan tidak disimpan dalam bentuk
                    terbuka. Kirimkan kepada pengguna melalui kanal internal yang aman.
                  </p>
                  <div className="rounded-lg border border-navy-100 bg-mist px-3 py-2.5">
                    <p className="break-all font-mono text-[10.5px] leading-relaxed text-navy-900">
                      {resetLink.url}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyReset()}
                      className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-royal-600"
                    >
                      {resetCopied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {resetCopied ? "Tersalin" : "Salin tautan"}
                    </button>
                    <span className="text-[10.5px] text-slate-500">
                      Berlaku sampai{" "}
                      {new Date(resetLink.expiresAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      .
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            <div className="flex justify-end border-t border-navy-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setResetting(null)}
                className="rounded-lg border border-navy-100 px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-mist"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal aktivitas pengguna */}
      {activityUser ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-navy-950/50 p-4 backdrop-blur-sm sm:items-center">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-navy-100 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-[14px] font-bold text-navy-950">Aktivitas pengguna</h2>
                <p className="truncate text-[11px] text-slate-500">
                  {activityUser.name} · {activityUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivityUser(null)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-mist hover:text-navy-900"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-[160px] flex-1 overflow-y-auto px-5 py-4">
              {activityLoading && activityItems.length === 0 ? (
                <p className="inline-flex items-center gap-2 text-[12px] text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Memuat aktivitas…
                </p>
              ) : activityError ? (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                  {activityError}
                </p>
              ) : activityItems.length === 0 ? (
                <div className="py-10 text-center">
                  <Activity className="mx-auto h-6 w-6 text-slate-300" aria-hidden="true" />
                  <p className="mt-2 text-[12px] font-semibold text-navy-900">Belum ada aktivitas</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Aktivitas akan muncul setelah pengguna ini melakukan tindakan di dashboard.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {activityItems.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-xl border border-navy-50 bg-mist/50 px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-navy-100 bg-white px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-navy-700">
                          {actionLabels[entry.action] ?? entry.action}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {formatDateTime(entry.createdAt)}
                        </span>
                        {entry.ip ? (
                          <span className="text-[10px] text-slate-400">IP {entry.ip}</span>
                        ) : null}
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-navy-900">
                        {entry.description}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-navy-50 px-5 py-3.5">
              <p className="text-[10.5px] text-slate-500">
                {activityItems.length.toLocaleString("id-ID")} dari{" "}
                {activityTotal.toLocaleString("id-ID")} aktivitas
              </p>
              <div className="flex items-center gap-2">
                {activityPage < activityPageCount ? (
                  <button
                    type="button"
                    disabled={activityLoading}
                    onClick={() => void loadActivity(activityUser, activityPage + 1, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-navy-100 px-3 py-2 text-[11px] font-semibold text-navy-800 hover:bg-mist disabled:opacity-50"
                  >
                    {activityLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : null}
                    Muat lebih banyak
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setActivityUser(null)}
                  className="rounded-lg border border-navy-100 px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-mist"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus akun pengguna?"
        description={`Akun ${deleting?.email ?? ""} akan dihapus permanen dan tidak dapat lagi login. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus akun"
        tone="danger"
        busy={deleteBusy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />

      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.isActive ? "Nonaktifkan akun?" : "Aktifkan akun?"}
        description={
          toggling?.isActive
            ? `Akun ${toggling?.email ?? ""} tidak akan bisa login sampai diaktifkan kembali. Semua sesi aktifnya juga diakhiri.`
            : `Akun ${toggling?.email ?? ""} akan dapat login kembali.`
        }
        confirmLabel={toggling?.isActive ? "Nonaktifkan" : "Aktifkan"}
        tone={toggling?.isActive ? "danger" : "default"}
        busy={toggleBusy}
        onConfirm={() => void confirmToggle()}
        onCancel={() => setToggling(null)}
      />
    </div>
  );
}
