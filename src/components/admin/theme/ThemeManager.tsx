"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import {
  cloneTheme,
  contrastRatio,
  defaultTheme,
  fontOptions,
  themePaletteKeys,
  type ThemePaletteKey,
  type ThemeValues,
} from "@/lib/theme-defaults";

interface ThemeManagerProps {
  initial: ThemeValues;
}

const paletteLabels: { key: "navy" | "royal" | "gold"; label: string; note: string }[] = [
  { key: "navy", label: "Navy", note: "Warna utama latar gelap dan teks judul." },
  { key: "royal", label: "Royal", note: "Warna aksi utama (tombol dan tautan)." },
  { key: "gold", label: "Gold", note: "Warna aksen identitas KSPM." },
];

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string }
    | null;

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.error ?? "Permintaan gagal.");
  }

  return payload.data as T;
}

const inputClass =
  "w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-[12px] text-navy-900 outline-none transition focus:border-royal-400";

export function ThemeManager({ initial }: ThemeManagerProps) {
  const { showToast, toastView } = useToast();

  const [theme, setTheme] = useState<ThemeValues>(cloneTheme(initial));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  function setColor(palette: "navy" | "royal" | "gold", shade: ThemePaletteKey, value: string) {
    setTheme((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        [palette]: { ...prev.colors[palette], [shade]: value },
      },
    }));
    setDirty(true);
  }

  function setPlainColor(key: "ink" | "mist", value: string) {
    setTheme((prev) => ({ ...prev, colors: { ...prev.colors, [key]: value } }));
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    try {
      const result = await readJson<{ theme: ThemeValues }>(
        await fetch("/api/admin/theme", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(theme),
        }),
      );
      setTheme(cloneTheme(result.theme));
      setDirty(false);
      showToast("success", "Tema disimpan. Situs publik memakai palet terbaru.");
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan tema.");
    } finally {
      setSaving(false);
    }
  }

  const checks = [
    {
      label: "Teks krem pada latar navy gelap",
      ratio: contrastRatio(theme.colors.gold[400], theme.colors.navy[950]),
    },
    {
      label: "Tombol royal dengan teks putih",
      ratio: contrastRatio("#ffffff", theme.colors.royal[600]),
    },
    {
      label: "Teks navy pada latar mist",
      ratio: contrastRatio(theme.colors.navy[900], theme.colors.mist),
    },
  ];

  const paletteChanged =
    JSON.stringify(theme.colors) !== JSON.stringify(defaultTheme.colors);

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Tampilan
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Tema & Palet
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
            Ubah warna, tipografi, radius, dan bayangan. Pratinjau di bawah memperlihatkan hasilnya
            sebelum disimpan. Identitas navy-royal-gold tetap menjadi acuan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Kembalikan bawaan
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-600 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Simpan tema
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-royal-200 bg-royal-50 px-4 py-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-royal-600" />
        <p className="text-[11px] leading-relaxed text-royal-900">
          Identitas KSPM memakai navy sebagai dasar, royal untuk aksi, dan gold sebagai aksen. Jaga
          kontras teks minimal 4.5:1 agar situs tetap mudah dibaca.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-navy-100 shadow-sm">
        <div className="px-4 py-2 text-[10.5px] font-bold uppercase tracking-wide text-slate-500 bg-white">
          Pratinjau langsung
        </div>

        <div style={{ background: theme.colors.navy[950] }}>
          <div className="flex items-center gap-3 px-5 py-3">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold"
              style={{ background: theme.colors.navy[800], color: theme.colors.gold[300] }}
            >
              K
            </span>
            <span className="text-[13px] font-bold text-white">
              KSPM <span style={{ color: theme.colors.gold[400] }}>UNIPI</span>
            </span>
            <div className="ml-auto hidden items-center gap-3 text-[10.5px] text-white/60 sm:flex">
              <span>Beranda</span>
              <span>Tentang</span>
              <span>Artikel</span>
              <span
                className="rounded-full px-2.5 py-1 font-bold"
                style={{ background: theme.colors.gold[400], color: theme.colors.navy[950] }}
              >
                Bergabung
              </span>
            </div>
          </div>
        </div>

        <div
          className="px-5 py-8"
          style={{
            background: `linear-gradient(135deg, ${theme.colors.navy[900]}, ${theme.colors.navy[950]})`,
          }}
        >
          <p
            className="text-[9.5px] font-bold uppercase tracking-[0.18em]"
            style={{ color: theme.colors.gold[400] }}
          >
            Kelompok Studi Pasar Modal
          </p>
          <p
            className="mt-2 max-w-md font-display text-[22px] font-semibold leading-tight text-white"
            style={{
              fontFamily: theme.fonts.display.startsWith("var(")
                ? "var(--font-display), var(--font-sans), sans-serif"
                : theme.fonts.display,
            }}
          >
            Berani Investasi, Berani Sukses.
          </p>
          <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-white/65">
            Ruang belajar investasi yang kolaboratif untuk mahasiswa UNIPI.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span
              className="px-3 py-1.5 text-[10.5px] font-bold text-white"
              style={{ background: theme.colors.royal[600], borderRadius: theme.radius.xl }}
            >
              Mulai belajar
            </span>
            <span
              className="border px-3 py-1.5 text-[10.5px] font-semibold"
              style={{
                borderColor: theme.colors.gold[400],
                color: theme.colors.gold[300],
                borderRadius: theme.radius.xl,
              }}
            >
              Lihat program
            </span>
          </div>
        </div>

        <div className="p-4" style={{ background: theme.colors.mist }}>
          <div
            className="border p-4"
            style={{
              background: "#ffffff",
              borderColor: theme.colors.navy[100],
              borderRadius: theme.radius["2xl"],
              boxShadow: theme.shadows.card,
            }}
          >
            <p
              className="text-[12px] font-bold"
              style={{ color: theme.colors.navy[900], fontFamily: theme.fonts.sans.startsWith("var(") ? "var(--font-sans), system-ui, sans-serif" : theme.fonts.sans }}
            >
              Edukasi pasar modal
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed" style={{ color: theme.colors.navy[700] }}>
              Kelas rutin, riset bersama, dan kompetisi untuk anggota KSPM UNIPI.
            </p>
            <span
              className="mt-2 inline-block px-2 py-1 text-[9.5px] font-bold"
              style={{ background: theme.colors.royal[50], color: theme.colors.royal[700], borderRadius: theme.radius.xl }}
            >
              Edukasi
            </span>
          </div>
        </div>
      </div>

      {checks.some((check) => check.ratio < 4.5) ? (
        <div className="rounded-xl border border-gold-300 bg-gold-50 px-4 py-3">
          <p className="flex items-center gap-2 text-[11.5px] font-bold text-gold-900">
            <AlertTriangle className="h-3.5 w-3.5" />
            Peringatan kontras
          </p>
          <ul className="mt-1.5 space-y-0.5 text-[11px] text-gold-900">
            {checks
              .filter((check) => check.ratio < 4.5)
              .map((check) => (
                <li key={check.label}>
                  {check.label}: {check.ratio.toFixed(2)}:1 (disarankan ≥ 4.5:1)
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[11px] font-semibold text-emerald-800">
          Semua kombinasi teks utama lolos kontras minimum 4.5:1.
        </div>
      )}

      <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12px] font-bold text-navy-950">Identitas tema</p>
            <p className="text-[10.5px] text-slate-500">
              {paletteChanged
                ? "Palet sudah berbeda dari bawaan. Pastikan tetap sesuai identitas."
                : "Palet sesuai identitas bawaan KSPM UNIPI."}
            </p>
          </div>
          <label className="flex items-center gap-2 text-[11.5px] font-semibold text-navy-800">
            <input
              type="checkbox"
              checked={theme.active}
              onChange={(event) => {
                setTheme((prev) => ({ ...prev, active: event.target.checked }));
                setDirty(true);
              }}
              className="h-4 w-4 rounded border-navy-300 text-royal-600"
            />
            Aktifkan tema ini
          </label>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Nama tema</span>
            <input
              type="text"
              value={theme.name}
              onChange={(event) => {
                setTheme((prev) => ({ ...prev, name: event.target.value }));
                setDirty(true);
              }}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Deskripsi</span>
            <input
              type="text"
              value={theme.description}
              onChange={(event) => {
                setTheme((prev) => ({ ...prev, description: event.target.value }));
                setDirty(true);
              }}
              className={inputClass}
            />
          </label>
        </div>
      </div>

      {paletteLabels.map((palette) => (
        <div key={palette.key} className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-bold text-navy-950">Palet {palette.label}</p>
              <p className="text-[10.5px] text-slate-500">{palette.note}</p>
            </div>
            <div className="flex overflow-hidden rounded-lg border border-navy-100">
              {(["100", "300", "500", "700", "900"] as ThemePaletteKey[]).map((shade) => (
                <span
                  key={shade}
                  className="h-6 w-6"
                  style={{ background: theme.colors[palette.key][shade] }}
                  title={`${palette.key}-${shade}`}
                />
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {themePaletteKeys.map((shade) => (
              <div key={shade} className="flex items-center gap-2">
                <input
                  type="color"
                  value={theme.colors[palette.key][shade]}
                  onChange={(event) => setColor(palette.key, shade, event.target.value)}
                  aria-label={`${palette.label} ${shade}`}
                  className="h-8 w-8 cursor-pointer rounded border border-navy-200 bg-white p-0.5"
                />
                <span className="w-8 text-[10px] font-semibold text-slate-500">{shade}</span>
                <input
                  type="text"
                  value={theme.colors[palette.key][shade]}
                  onChange={(event) => setColor(palette.key, shade, event.target.value)}
                  className="w-full rounded-md border border-navy-200 px-2 py-1 font-mono text-[10.5px] uppercase outline-none focus:border-royal-400"
                  maxLength={7}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
          <p className="text-[12px] font-bold text-navy-950">Warna dasar teks & latar</p>
          <div className="mt-3 space-y-2">
            {(
              [
                { key: "ink", label: "Ink" },
                { key: "mist", label: "Mist" },
              ] as const
            ).map((item) => (
              <div key={item.key} className="flex items-center gap-2">
                <input
                  type="color"
                  value={theme.colors[item.key]}
                  onChange={(event) => setPlainColor(item.key, event.target.value)}
                  aria-label={item.label}
                  className="h-8 w-8 cursor-pointer rounded border border-navy-200 bg-white p-0.5"
                />
                <span className="w-10 text-[10.5px] font-semibold text-slate-500">{item.label}</span>
                <input
                  type="text"
                  value={theme.colors[item.key]}
                  onChange={(event) => setPlainColor(item.key, event.target.value)}
                  className="w-full rounded-md border border-navy-200 px-2 py-1 font-mono text-[10.5px] uppercase outline-none focus:border-royal-400"
                  maxLength={7}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
          <p className="text-[12px] font-bold text-navy-950">Tipografi</p>
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font isi (sans)</span>
              <select
                value={fontOptions.sans.some((option) => option.value === theme.fonts.sans) ? theme.fonts.sans : "__custom"}
                onChange={(event) => {
                  if (event.target.value === "__custom") return;
                  setTheme((prev) => ({ ...prev, fonts: { ...prev.fonts, sans: event.target.value } }));
                  setDirty(true);
                }}
                className={inputClass}
              >
                {fontOptions.sans.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
                {!fontOptions.sans.some((option) => option.value === theme.fonts.sans) ? (
                  <option value="__custom">Khusus: {theme.fonts.sans}</option>
                ) : null}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font judul (display)</span>
              <select
                value={
                  fontOptions.display.some((option) => option.value === theme.fonts.display)
                    ? theme.fonts.display
                    : "__custom"
                }
                onChange={(event) => {
                  if (event.target.value === "__custom") return;
                  setTheme((prev) => ({
                    ...prev,
                    fonts: { ...prev.fonts, display: event.target.value },
                  }));
                  setDirty(true);
                }}
                className={inputClass}
              >
                {fontOptions.display.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
                {!fontOptions.display.some((option) => option.value === theme.fonts.display) ? (
                  <option value="__custom">Khusus: {theme.fonts.display}</option>
                ) : null}
              </select>
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
          <p className="text-[12px] font-bold text-navy-950">Radius sudut</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["xl", "2xl", "3xl", "4xl"] as const).map((key) => (
              <label key={key} className="block">
                <span className="mb-1 block text-[10px] font-semibold text-slate-500">{key}</span>
                <input
                  type="text"
                  value={theme.radius[key]}
                  onChange={(event) => {
                    setTheme((prev) => ({ ...prev, radius: { ...prev.radius, [key]: event.target.value } }));
                    setDirty(true);
                  }}
                  className="w-full rounded-md border border-navy-200 px-2 py-1.5 text-[11px] outline-none focus:border-royal-400"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
          <p className="text-[12px] font-bold text-navy-950">Bayangan</p>
          <div className="mt-3 space-y-2">
            {(["soft", "card", "glow"] as const).map((key) => (
              <label key={key} className="block">
                <span className="mb-1 block text-[10px] font-semibold text-slate-500">{key}</span>
                <input
                  type="text"
                  value={theme.shadows[key]}
                  onChange={(event) => {
                    setTheme((prev) => ({
                      ...prev,
                      shadows: { ...prev.shadows, [key]: event.target.value },
                    }));
                    setDirty(true);
                  }}
                  className="w-full rounded-md border border-navy-200 px-2 py-1.5 font-mono text-[10px] outline-none focus:border-royal-400"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        tone="default"
        title="Kembalikan tema bawaan?"
        description="Palet navy-royal-gold, tipografi, radius, dan bayangan akan diisi kembali dengan nilai bawaan KSPM UNIPI. Perubahan belum tersimpan ke database sampai Anda menekan Simpan tema."
        confirmLabel="Isi nilai bawaan"
        onConfirm={() => {
          setTheme(cloneTheme(defaultTheme));
          setDirty(true);
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
