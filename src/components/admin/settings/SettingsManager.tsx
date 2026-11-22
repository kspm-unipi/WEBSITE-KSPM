"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { useToast } from "@/components/admin/Toast";
import type { SettingsData } from "@/lib/admin/settings-service";
import type { SeoContentInput } from "@/lib/validation/settings";

interface SettingsManagerProps {
  initial: { settings: SettingsData; seo: SeoContentInput };
}

type TabKey = "identitas" | "kontak" | "footer" | "label" | "seo";

const tabs: { key: TabKey; label: string }[] = [
  { key: "identitas", label: "Identitas" },
  { key: "kontak", label: "Kontak & Sosial" },
  { key: "footer", label: "Footer & CTA" },
  { key: "label", label: "Label Antarmuka" },
  { key: "seo", label: "SEO Global" },
];

const labelFields: { key: keyof SettingsData["labels"]; label: string }[] = [
  { key: "readMore", label: "Baca selengkapnya" },
  { key: "viewAll", label: "Lihat semua" },
  { key: "register", label: "Daftar" },
  { key: "viewDetail", label: "Lihat detail" },
  { key: "contactUs", label: "Hubungi kami" },
  { key: "joinCta", label: "Ajakan bergabung" },
  { key: "backHome", label: "Kembali ke beranda" },
  { key: "all", label: "Semua" },
  { key: "noResults", label: "Tidak ada hasil" },
  { key: "registrationClosed", label: "Pendaftaran ditutup" },
  { key: "activityFinished", label: "Kegiatan selesai" },
  { key: "viewGallery", label: "Lihat galeri" },
];

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string; details?: unknown }
    | null;

  if (!response.ok || !payload?.ok) {
    const error = new Error(payload?.error ?? "Permintaan gagal.") as Error & {
      status?: number;
      details?: unknown;
    };
    error.status = response.status;
    error.details = payload?.details;
    throw error;
  }

  return payload.data as T;
}

function errorSummary(details: unknown): string[] {
  const fieldErrors = (details as { fieldErrors?: Record<string, string[]> } | undefined)?.fieldErrors;
  if (!fieldErrors) return [];

  return Object.entries(fieldErrors).map(([field, messages]) => `${field}: ${messages[0]}`);
}

const inputClass =
  "w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100";

export function SettingsManager({ initial }: SettingsManagerProps) {
  const { showToast, toastView } = useToast();

  const [settings, setSettings] = useState<SettingsData>(initial.settings);
  const [seo, setSeo] = useState<SeoContentInput>(initial.seo);
  const [tab, setTab] = useState<TabKey>("identitas");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [problem, setProblem] = useState<string[]>([]);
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

  function update<K extends keyof SettingsData>(key: K, value: SettingsData[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function updateFooter(key: keyof SettingsData["footer"], value: string) {
    update("footer", { ...settings.footer, [key]: value });
  }

  function updateCta(key: keyof SettingsData["cta"], value: string) {
    update("cta", { ...settings.cta, [key]: value });
  }

  function updateLabel(key: keyof SettingsData["labels"], value: string) {
    update("labels", { ...settings.labels, [key]: value });
  }

  function updateStat(index: number, key: "value" | "suffix" | "label", value: string) {
    const stats = settings.stats.map((stat, statIndex) => {
      if (statIndex !== index) return stat;
      if (key === "value") return { ...stat, value: Number(value) || 0 };
      return { ...stat, [key]: value };
    });
    update("stats", stats);
  }

  function updateSeoField<K extends keyof SeoContentInput>(key: K, value: SeoContentInput[K]) {
    setSeo((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  async function saveSettings() {
    setSaving(true);
    setProblem([]);
    try {
      const result = await readJson<{ settings: SettingsData }>(
        await fetch("/api/admin/site-settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }),
      );
      setSettings(result.settings);
      setDirty(false);
      showToast("success", "Pengaturan situs disimpan dan situs publik direvalidasi.");
    } catch (error) {
      setProblem(errorSummary((error as Error & { details?: unknown }).details));
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  }

  async function saveSeo() {
    setSaving(true);
    setProblem([]);
    try {
      const result = await readJson<{ seo: SeoContentInput }>(
        await fetch("/api/admin/site-settings/seo", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(seo),
        }),
      );
      setSeo(result.seo);
      setDirty(false);
      showToast("success", "Pengaturan SEO global disimpan.");
    } catch (error) {
      setProblem(errorSummary((error as Error & { details?: unknown }).details));
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan SEO.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Konfigurasi situs
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Pengaturan
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
            Identitas organisasi, kontak, footer, label antarmuka, dan SEO global. Perubahan
            langsung dipakai situs publik setelah disimpan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((value) => !value)}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? "Tutup pratinjau" : "Pratinjau"}
          </button>
          <button
            type="button"
            onClick={() => void (tab === "seo" ? saveSeo() : saveSettings())}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-600 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Simpan {tab === "seo" ? "SEO" : "pengaturan"}
          </button>
        </div>
      </div>

      {problem.length > 0 ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="flex items-center gap-2 text-[11.5px] font-bold text-red-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            Periksa kolom berikut
          </p>
          <ul className="mt-1.5 list-inside list-disc text-[11px] text-red-700">
            {problem.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {showPreview ? (
        <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-navy-100 px-4 py-2">
            <p className="text-[11px] font-semibold text-navy-800">Pratinjau identitas (belum disimpan)</p>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="rounded p-1 text-slate-400 hover:text-navy-700"
              aria-label="Tutup pratinjau"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="bg-navy-950 px-5 py-6">
            <div className="flex items-center gap-3">
              {settings.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.logo} alt="Logo" className="h-12 w-12 rounded-xl bg-white/10 object-contain p-0" />
              ) : null}
              <div>
                <p className="font-display text-[18px] font-bold text-white">
                  {settings.organizationName || "Nama organisasi"}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300">
                  {settings.university || "Universitas"}
                </p>
              </div>
              <span className="ml-auto rounded-full bg-gold-400 px-3 py-1.5 text-[10px] font-bold text-navy-950">
                {settings.cta?.title?.slice(0, 22) || "Tombol CTA"}
              </span>
            </div>
            <p className="mt-4 max-w-xl text-[12px] leading-relaxed text-white/70">
              {settings.tagline}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[10.5px] text-white/55">
              <span className="rounded-full border border-white/15 px-2.5 py-1">{settings.email}</span>
              <span className="rounded-full border border-white/15 px-2.5 py-1">
                {settings.whatsappDisplay}
              </span>
              <span className="rounded-full border border-white/15 px-2.5 py-1">
                {settings.instagramHandle}
              </span>
            </div>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Footer</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
              {settings.footer.description}
            </p>
            <p className="mt-2 text-[10.5px] text-slate-400">
              {settings.footer.copyright} • {settings.footer.credit}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-navy-100 bg-white p-1.5">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-3 py-2 text-[11.5px] font-semibold transition ${
              tab === item.key
                ? "bg-navy-950 text-white"
                : "text-slate-600 hover:bg-mist hover:text-navy-900"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
        {tab === "identitas" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Nama organisasi</span>
              <input
                type="text"
                value={settings.organizationName}
                onChange={(event) => update("organizationName", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Nama singkat</span>
              <input
                type="text"
                value={settings.shortName}
                onChange={(event) => update("shortName", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Nama lengkap</span>
              <input
                type="text"
                value={settings.fullName}
                onChange={(event) => update("fullName", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Universitas</span>
              <input
                type="text"
                value={settings.university}
                onChange={(event) => update("university", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Periode kepengurusan</span>
              <input
                type="text"
                value={settings.period}
                onChange={(event) => update("period", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Tagline</span>
              <input
                type="text"
                value={settings.tagline}
                onChange={(event) => update("tagline", event.target.value)}
                className={inputClass}
              />
            </label>
            <div className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Logo</span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={settings.logo}
                  onChange={(event) => update("logo", event.target.value)}
                  className={`${inputClass} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => setShowPicker(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-royal-200 bg-royal-50 px-3 py-2.5 text-[11px] font-semibold text-royal-700 hover:bg-royal-100"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Pilih
                </button>
              </div>
              {settings.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logo}
                  alt="Pratinjau logo"
                  className="mt-2 h-14 w-14 rounded-lg border border-navy-100 bg-white object-contain p-1"
                />
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-slate-600">Statistik beranda</span>
                <button
                  type="button"
                  onClick={() =>
                    update("stats", [...settings.stats, { value: 0, suffix: "", label: "Statistik baru" }])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-royal-300 px-2.5 py-1.5 text-[10px] font-semibold text-royal-700 hover:bg-royal-50"
                >
                  <Plus className="h-3 w-3" />
                  Tambah
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {settings.stats.map((stat, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[100px_90px_1fr_auto]">
                    <input
                      type="number"
                      value={stat.value}
                      onChange={(event) => updateStat(index, "value", event.target.value)}
                      className={inputClass}
                      aria-label={`Nilai statistik ${index + 1}`}
                    />
                    <input
                      type="text"
                      value={stat.suffix ?? ""}
                      onChange={(event) => updateStat(index, "suffix", event.target.value)}
                      placeholder="+"
                      className={inputClass}
                      aria-label={`Sufiks statistik ${index + 1}`}
                    />
                    <input
                      type="text"
                      value={stat.label}
                      onChange={(event) => updateStat(index, "label", event.target.value)}
                      className={inputClass}
                      aria-label={`Label statistik ${index + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        settings.stats.length > 1 &&
                        update(
                          "stats",
                          settings.stats.filter((_, statIndex) => statIndex !== index),
                        )
                      }
                      disabled={settings.stats.length <= 1}
                      aria-label="Hapus statistik"
                      className="rounded-lg border border-red-100 p-2.5 text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "kontak" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Email</span>
              <input
                type="email"
                value={settings.email}
                onChange={(event) => update("email", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                WhatsApp (digit, 8–15, tanpa +)
              </span>
              <input
                type="text"
                value={settings.whatsapp}
                onChange={(event) => update("whatsapp", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">WhatsApp tampilan</span>
              <input
                type="text"
                value={settings.whatsappDisplay}
                onChange={(event) => update("whatsappDisplay", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Tautan grup WhatsApp (opsional)
              </span>
              <input
                type="url"
                value={settings.whatsappGroup}
                onChange={(event) => update("whatsappGroup", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Instagram (URL)</span>
              <input
                type="url"
                value={settings.instagram}
                onChange={(event) => update("instagram", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Instagram handle</span>
              <input
                type="text"
                value={settings.instagramHandle}
                onChange={(event) => update("instagramHandle", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Alamat lengkap</span>
              <textarea
                value={settings.address}
                onChange={(event) => update("address", event.target.value)}
                rows={2}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Alamat singkat</span>
              <input
                type="text"
                value={settings.addressShort}
                onChange={(event) => update("addressShort", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Jam operasional</span>
              <input
                type="text"
                value={settings.officeHours}
                onChange={(event) => update("officeHours", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">URL Google Maps</span>
              <input
                type="url"
                value={settings.mapsUrl}
                onChange={(event) => update("mapsUrl", event.target.value)}
                className={inputClass}
              />
            </label>
          </div>
        ) : null}

        {tab === "footer" ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Deskripsi footer</span>
                <textarea
                  value={settings.footer.description}
                  onChange={(event) => updateFooter("description", event.target.value)}
                  rows={3}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Copyright</span>
                <input
                  type="text"
                  value={settings.footer.copyright}
                  onChange={(event) => updateFooter("copyright", event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Kredit</span>
                <input
                  type="text"
                  value={settings.footer.credit}
                  onChange={(event) => updateFooter("credit", event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="border-t border-navy-100 pt-4">
              <p className="text-[11.5px] font-bold text-navy-950">Ajakan bergabung (CTA)</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow</span>
                  <input
                    type="text"
                    value={settings.cta.eyebrow}
                    onChange={(event) => updateCta("eyebrow", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Kata sorotan</span>
                  <input
                    type="text"
                    value={settings.cta.highlight}
                    onChange={(event) => updateCta("highlight", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Judul</span>
                  <input
                    type="text"
                    value={settings.cta.title}
                    onChange={(event) => updateCta("title", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Deskripsi</span>
                  <textarea
                    value={settings.cta.description}
                    onChange={(event) => updateCta("description", event.target.value)}
                    rows={2}
                    className={inputClass}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Pesan WhatsApp otomatis
                  </span>
                  <textarea
                    value={settings.cta.whatsappMessage}
                    onChange={(event) => updateCta("whatsappMessage", event.target.value)}
                    rows={2}
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "label" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {labelFields.map((field) => (
              <label key={field.key} className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">{field.label}</span>
                <input
                  type="text"
                  value={settings.labels[field.key] ?? ""}
                  onChange={(event) => updateLabel(field.key, event.target.value)}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        ) : null}

        {tab === "seo" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Judul SEO</span>
              <input
                type="text"
                value={seo.title}
                onChange={(event) => updateSeoField("title", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Template judul</span>
              <input
                type="text"
                value={seo.titleTemplate}
                onChange={(event) => updateSeoField("titleTemplate", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Locale</span>
              <input
                type="text"
                value={seo.locale}
                onChange={(event) => updateSeoField("locale", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Deskripsi SEO</span>
              <textarea
                value={seo.description}
                onChange={(event) => updateSeoField("description", event.target.value)}
                rows={2}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Kata kunci (satu per baris)
              </span>
              <textarea
                value={seo.keywords.join("\n")}
                onChange={(event) =>
                  updateSeoField(
                    "keywords",
                    event.target.value
                      .split("\n")
                      .map((line) => line.trim())
                      .filter(Boolean),
                  )
                }
                rows={3}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">URL gambar OG</span>
              <input
                type="text"
                value={seo.ogImage.url}
                onChange={(event) =>
                  updateSeoField("ogImage", { ...seo.ogImage, url: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">OG lebar (px)</span>
              <input
                type="number"
                value={seo.ogImage.width}
                onChange={(event) =>
                  updateSeoField("ogImage", { ...seo.ogImage, width: Number(event.target.value) || 0 })
                }
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">OG tinggi (px)</span>
              <input
                type="number"
                value={seo.ogImage.height}
                onChange={(event) =>
                  updateSeoField("ogImage", { ...seo.ogImage, height: Number(event.target.value) || 0 })
                }
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Alt gambar OG</span>
              <input
                type="text"
                value={seo.ogImage.alt}
                onChange={(event) =>
                  updateSeoField("ogImage", { ...seo.ogImage, alt: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Warna tema</span>
              <input
                type="text"
                value={seo.themeColor}
                onChange={(event) => updateSeoField("themeColor", event.target.value)}
                className={inputClass}
                placeholder="#050f24"
              />
            </label>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 text-[11.5px] font-medium text-navy-800">
                <input
                  type="checkbox"
                  checked={seo.robots.index}
                  onChange={(event) =>
                    updateSeoField("robots", { ...seo.robots, index: event.target.checked })
                  }
                  className="h-4 w-4 rounded border-navy-300 text-royal-600"
                />
                Izinkan index
              </label>
              <label className="flex items-center gap-2 text-[11.5px] font-medium text-navy-800">
                <input
                  type="checkbox"
                  checked={seo.robots.follow}
                  onChange={(event) =>
                    updateSeoField("robots", { ...seo.robots, follow: event.target.checked })
                  }
                  className="h-4 w-4 rounded border-navy-300 text-royal-600"
                />
                Izinkan follow
              </label>
            </div>
            <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Alamat jalan</span>
                <input
                  type="text"
                  value={seo.address.streetAddress}
                  onChange={(event) =>
                    updateSeoField("address", { ...seo.address, streetAddress: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Kota/kabupaten</span>
                <input
                  type="text"
                  value={seo.address.addressLocality}
                  onChange={(event) =>
                    updateSeoField("address", { ...seo.address, addressLocality: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Provinsi</span>
                <input
                  type="text"
                  value={seo.address.addressRegion}
                  onChange={(event) =>
                    updateSeoField("address", { ...seo.address, addressRegion: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Kode pos</span>
                <input
                  type="text"
                  value={seo.address.postalCode}
                  onChange={(event) =>
                    updateSeoField("address", { ...seo.address, postalCode: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">Kode negara (2 huruf)</span>
                <input
                  type="text"
                  value={seo.address.addressCountry}
                  onChange={(event) =>
                    updateSeoField("address", { ...seo.address, addressCountry: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
            </div>
          </div>
        ) : null}
      </div>

      <MediaPicker
        open={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={(url) => update("logo", url)}
      />
    </div>
  );
}
