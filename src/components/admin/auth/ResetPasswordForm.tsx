"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";

const rules = [
  { label: "Minimal 12 karakter", test: (value: string) => value.length >= 12 },
  { label: "Mengandung huruf besar", test: (value: string) => /[A-Z]/.test(value) },
  { label: "Mengandung huruf kecil", test: (value: string) => /[a-z]/.test(value) },
  { label: "Mengandung angka", test: (value: string) => /[0-9]/.test(value) },
];

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[12.5px] leading-relaxed text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          Tautan reset tidak lengkap. Gunakan tautan terbaru dari email atau
          minta Super Admin membuatkan tautan baru.
        </div>
        <Link
          href="/admin/lupa-password"
          className="inline-flex w-full items-center justify-center rounded-full bg-navy-950 px-5 py-3.5 text-[13px] font-bold text-white transition hover:bg-navy-900"
        >
          Minta tautan reset
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-[12.5px] leading-relaxed text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          Password berhasil diperbarui. Semua sesi lama otomatis berakhir.
        </div>
        <Link
          href="/admin/login"
          className="inline-flex w-full items-center justify-center rounded-full bg-navy-950 px-5 py-3.5 text-[13px] font-bold text-white transition hover:bg-navy-900"
        >
          Login dengan password baru
        </Link>
      </div>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirmation) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    if (!rules.every((rule) => rule.test(password))) {
      setError("Password belum memenuhi seluruh persyaratan.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setError(payload.error ?? "Tautan tidak valid atau sudah kedaluwarsa.");
        return;
      }

      setDone(true);
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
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
        <label htmlFor="password" className="field-label">
          Password baru
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="input-field"
          placeholder="Buat password baru"
        />
      </div>

      <div>
        <label htmlFor="confirmation" className="field-label">
          Ulangi password baru
        </label>
        <input
          id="confirmation"
          type="password"
          required
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          className="input-field"
          placeholder="Ulangi password baru"
        />
      </div>

      <ul className="grid gap-2 rounded-xl bg-mist p-4 text-[11.5px] text-slate-600 sm:grid-cols-2">
        {rules.map((rule) => {
          const passed = rule.test(password);
          return (
            <li key={rule.label} className="flex items-center gap-2">
              <span
                className={
                  passed
                    ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
                    : "h-1.5 w-1.5 rounded-full bg-slate-300"
                }
              />
              {rule.label}
            </li>
          );
        })}
      </ul>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-950 px-5 py-3.5 text-[13px] font-bold text-white transition hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyimpan password...
          </>
        ) : (
          <>
            Simpan password baru
            <LockKeyhole className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
