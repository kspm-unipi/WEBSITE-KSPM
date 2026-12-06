"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";

const loginErrorMessages: Record<string, string> = {
  invalid_credentials:
    "Email atau password salah. Pastikan memakai password terbaru.",
  inactive_account:
    "Akun admin ditemukan tetapi tidak aktif atau belum dipublikasikan. Hubungi Super Admin.",
  rate_limited:
    "Terlalu banyak percobaan gagal. Tunggu sekitar 15 menit lalu coba lagi.",
  server_config:
    "Konfigurasi server di hosting belum lengkap (environment variable), sehingga login belum bisa diproses.",
  db_dns:
    "Host MongoDB Atlas tidak ditemukan (DNS/SRV). Pastikan cluster Atlas aktif dan MONGODB_URI benar.",
  db_network:
    "Server Netlify tidak bisa menjangkau MongoDB Atlas (koneksi ditolak/timeout). Tambahkan IP keluar Netlify ke Atlas Network Access, lalu redeploy.",
  db_auth:
    "Autentikasi ke MongoDB Atlas gagal. Periksa username/password pada MONGODB_URI di environment Netlify; bila password memuat karakter khusus, gunakan bentuk percent-encoded.",
  db_authorization:
    "Login database berhasil tetapi akses ditolak. Periksa peran database user dan nama database pada MONGODB_URI/MONGODB_DB di Netlify.",
  db_unavailable:
    "Server tidak dapat terhubung ke database MongoDB. Periksa MONGODB_URI dan Network Access Atlas untuk Netlify.",
};

export function LoginForm({
  callbackUrl,
  configIssues = [],
}: {
  callbackUrl: string;
  configIssues?: string[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        const code = result?.code ?? "";
        setError(
          loginErrorMessages[code] ??
            "Email atau password salah, atau akun sedang dinonaktifkan. Coba lagi.",
        );
        setLoading(false);
        return;
      }

      router.replace(callbackUrl);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {configIssues.length ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800"
        >
          <strong className="font-semibold">
            Konfigurasi server belum lengkap.
          </strong>{" "}
          Variabel berikut tidak tersedia saat runtime:{" "}
          <span className="font-semibold">{configIssues.join(", ")}</span>.
          Login tidak akan berhasil sampai variabel tersebut diset di
          environment hosting (scope Functions/runtime).
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] leading-relaxed text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="email" className="field-label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input-field"
          placeholder="nama@kspmunipi.id"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <Link
            href="/admin/lupa-password"
            className="mb-2 text-[11.5px] font-semibold text-royal-700 transition hover:text-royal-800"
          >
            Lupa password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input-field pr-12"
            placeholder="Password akun administrator"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition hover:text-navy-800"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-950 px-5 py-3.5 text-[13px] font-bold text-white transition hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Memeriksa akses...
          </>
        ) : (
          <>
            Masuk ke dashboard
            <LogIn className="h-4 w-4" />
          </>
        )}
      </button>

      <p className="text-center text-[11px] leading-relaxed text-slate-400">
        Akses hanya untuk pengurus yang terdaftar. Percobaan login dicatat
        untuk keamanan.
      </p>
    </form>
  );
}
