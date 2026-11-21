"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (!response.ok) {
        setError("Permintaan gagal diproses. Coba lagi beberapa saat lagi.");
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-[12.5px] leading-relaxed text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Jika email tersebut terdaftar, instruksi reset password akan
            dikirim. Periksa inbox dan folder spam. Tautan berlaku 1 jam.
          </span>
        </div>
        <p className="text-[12px] leading-relaxed text-slate-500">
          Belum menerima email? Hubungi Super Admin untuk mendapatkan tautan
          reset satu kali melalui menu Pengguna.
        </p>
        <Link
          href="/admin/login"
          className="inline-flex w-full items-center justify-center rounded-full bg-navy-950 px-5 py-3.5 text-[13px] font-bold text-white transition hover:bg-navy-900"
        >
          Kembali ke halaman login
        </Link>
      </div>
    );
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
        <label htmlFor="email" className="field-label">
          Email akun administrator
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input-field"
          placeholder="nama@kspmunipi.id"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-950 px-5 py-3.5 text-[13px] font-bold text-white transition hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Mengirim permintaan...
          </>
        ) : (
          <>
            Kirim instruksi reset
            <Mail className="h-4 w-4" />
          </>
        )}
      </button>

      <Link
        href="/admin/login"
        className="block text-center text-[12px] font-semibold text-royal-700 transition hover:text-royal-800"
      >
        Kembali ke login
      </Link>
    </form>
  );
}
