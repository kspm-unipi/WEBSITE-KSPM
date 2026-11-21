import type { ActivityAction } from "@/lib/validation/admin";

export const actionLabels: Record<string, string> = {
  create: "menambahkan",
  update: "memperbarui",
  delete: "menghapus",
  restore: "memulihkan",
  revert: "mengembalikan revisi",
  publish: "menerbitkan",
  unpublish: "menarik",
  login: "login",
  login_failed: "gagal login",
  login_blocked: "diblokir login",
  logout: "logout",
  password_reset_request: "meminta reset kata sandi",
  password_reset: "mengatur ulang kata sandi",
  password_reset_failed: "gagal reset kata sandi",
  role_change: "mengubah role",
  status_change: "mengubah status akun",
  upload: "mengunggah media",
  settings_update: "memperbarui pengaturan",
};

export const actionOptions: { value: ActivityAction; label: string }[] = [
  { value: "create", label: "Tambah konten" },
  { value: "update", label: "Perbarui" },
  { value: "delete", label: "Hapus" },
  { value: "restore", label: "Pulihkan" },
  { value: "revert", label: "Kembalikan revisi" },
  { value: "publish", label: "Terbitkan" },
  { value: "unpublish", label: "Tarik publikasi" },
  { value: "login", label: "Login" },
  { value: "login_failed", label: "Login gagal" },
  { value: "login_blocked", label: "Login diblokir" },
  { value: "logout", label: "Logout" },
  { value: "password_reset_request", label: "Permintaan reset sandi" },
  { value: "password_reset", label: "Reset sandi" },
  { value: "password_reset_failed", label: "Reset sandi gagal" },
  { value: "role_change", label: "Perubahan role" },
  { value: "status_change", label: "Perubahan status akun" },
  { value: "upload", label: "Unggah media" },
  { value: "settings_update", label: "Perbarui pengaturan" },
];

export const entityLabels: Record<string, string> = {
  article: "Artikel",
  category: "Kategori",
  tag: "Tag",
  event: "Kegiatan",
  program: "Program kerja",
  leadership: "Pengurus",
  testimonial: "Testimoni",
  gallery: "Galeri",
  banner: "Banner",
  page: "Halaman",
  section: "Seksi halaman",
  navigation: "Navigasi",
  settings: "Pengaturan",
  theme: "Tampilan",
  media: "Media",
  admin: "Pengguna",
  auth: "Autentikasi",
};

export function actionTone(action: string): string {
  if (
    action === "delete" ||
    action === "login_failed" ||
    action === "login_blocked" ||
    action === "password_reset_failed"
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (action === "publish" || action === "create" || action === "upload") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (action === "login" || action === "logout") {
    return "border-navy-100 bg-navy-50 text-navy-700";
  }
  return "border-gold-200 bg-gold-50 text-gold-800";
}
