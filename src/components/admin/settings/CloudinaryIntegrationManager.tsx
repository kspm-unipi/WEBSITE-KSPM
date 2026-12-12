"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  Save,
  ShieldCheck,
} from "lucide-react";
import { useToast } from "@/components/admin/Toast";

type ConfigSource = "database" | "environment" | "none";
type DecryptIssue =
  | "cloud_name_empty"
  | "api_key_undecryptable"
  | "api_secret_undecryptable";

interface IntegrationState {
  cloudNameMasked: string;
  apiKeyMasked: string;
  apiSecretSet: boolean;
  source: ConfigSource;
  updatedAt: string | null;
  storedIssue: DecryptIssue | null;
  storedDiffersFromEnv: boolean;
}

const issueMessages: Record<DecryptIssue, string> = {
  cloud_name_empty: "Cloud Name tersimpan kosong.",
  api_key_undecryptable: "API Key tersimpan tidak dapat dibaca (kunci server berubah).",
  api_secret_undecryptable:
    "API Secret tersimpan tidak dapat dibaca (kunci server berubah).",
};

interface CloudinaryIntegrationManagerProps {
  initial: IntegrationState;
}

const inputClass =
  "w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100";

const sourceLabels: Record<ConfigSource, string> = {
  database: "Tersimpan di database",
  environment: "Dari environment server",
  none: "Belum dikonfigurasi",
};

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string }
    | null;

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.error ?? "Permintaan gagal.");
  }

  return payload.data as T;
}

function storedHint(masked: string, fallback: string): string {
  return masked ? `Nilai tersimpan: ${masked}` : fallback;
}

export function CloudinaryIntegrationManager({
  initial,
}: CloudinaryIntegrationManagerProps) {
  const { showToast, toastView } = useToast();

  const [state, setState] = useState<IntegrationState>(initial);
  const [cloudName, setCloudName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [busy, setBusy] = useState<"test" | "save" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  function buildPayload() {
    return { cloudName, apiKey, apiSecret };
  }

  async function testConnection() {
    setBusy("test");
    setProblem(null);

    try {
      const result = await readJson<{ cloudNameMasked: string }>(
        await fetch("/api/admin/integrations/cloudinary/test", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload()),
        }),
      );

      showToast("success", `Koneksi Cloudinary berhasil (${result.cloudNameMasked}).`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Tes koneksi gagal.";
      setProblem(message);
      showToast("error", message);
    } finally {
      setBusy(null);
    }
  }

  async function saveConfiguration() {
    setBusy("save");
    setProblem(null);

    try {
      const saved = await readJson<IntegrationState>(
        await fetch("/api/admin/integrations/cloudinary", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload()),
        }),
      );

      setState(saved);
      setCloudName("");
      setApiKey("");
      setApiSecret("");
      setShowSecret(false);
      showToast("success", "Konfigurasi Cloudinary disimpan dan langsung dipakai sistem.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Gagal menyimpan konfigurasi.";
      setProblem(message);
      showToast("error", message);
    } finally {
      setBusy(null);
    }
  }

  const disabled = busy !== null;

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Sistem
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Pengaturan Integrasi
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
            Kredensial Cloudinary untuk unggahan media. Hanya Super Admin yang dapat mengubah
            konfigurasi ini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void testConnection()}
            disabled={disabled}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-60"
          >
            {busy === "test" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PlugZap className="h-3.5 w-3.5" />
            )}
            Tes Koneksi
          </button>
          <button
            type="button"
            onClick={() => void saveConfiguration()}
            disabled={disabled}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-600 disabled:opacity-60"
          >
            {busy === "save" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Simpan Konfigurasi
          </button>
        </div>
      </div>

      {problem ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="flex items-center gap-2 text-[11.5px] font-bold text-red-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            {problem}
          </p>
        </div>
      ) : null}

      {state.storedIssue ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11.5px] text-amber-800">
          <p className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-3.5 w-3.5" />
            {state.source === "environment"
              ? "Cadangan database perlu disegarkan"
              : "Konfigurasi tersimpan bermasalah"}
          </p>
          <p className="mt-1 leading-relaxed">
            {issueMessages[state.storedIssue]}{" "}
            {state.source === "environment"
              ? "Sistem tetap memakai kredensial environment, jadi unggahan berjalan normal. Isi ulang kredensial lalu klik Simpan Konfigurasi untuk menyegarkan cadangan database."
              : "Isi ulang kredensial di bawah lalu klik Simpan Konfigurasi agar sistem dapat memakai Cloudinary."}
          </p>
        </div>
      ) : null}

      {state.storedDiffersFromEnv ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-[11.5px] text-sky-800">
          <p className="leading-relaxed">
            Kredensial di database berbeda dari environment server. Sistem memakai{" "}
            <strong>environment</strong> (sumber kebenaran). Simpan konfigurasi di bawah bila
            ingin menyamakan cadangan database dengan kredensial terbaru.
          </p>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-navy-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-royal-50 text-royal-600">
              <Cloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-navy-950">Cloudinary</p>
              <p className="text-[11px] text-slate-500">Penyimpanan gambar dan aset media situs</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                state.source === "none"
                  ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              }`}
            >
              {sourceLabels[state.source]}
            </span>
            {state.updatedAt ? (
              <span className="text-[10.5px] text-slate-400">
                Diperbarui{" "}
                {new Date(state.updatedAt).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            ) : null}
          </div>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="cloudinary-cloud-name"
                className="mb-1.5 block text-[11.5px] font-bold text-navy-900"
              >
                CLOUDINARY_CLOUD_NAME
              </label>
              <input
                id="cloudinary-cloud-name"
                type="text"
                value={cloudName}
                onChange={(event) => setCloudName(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder={state.cloudNameMasked || "mis. kspm-unipi"}
                className={inputClass}
              />
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                {storedHint(state.cloudNameMasked, "Belum ada Cloud Name tersimpan.")}
              </p>
            </div>

            <div>
              <label
                htmlFor="cloudinary-api-key"
                className="mb-1.5 block text-[11.5px] font-bold text-navy-900"
              >
                CLOUDINARY_API_KEY
              </label>
              <input
                id="cloudinary-api-key"
                type="text"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder={state.apiKeyMasked || "API Key dari dashboard Cloudinary"}
                className={inputClass}
              />
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                {storedHint(state.apiKeyMasked, "Belum ada API Key tersimpan.")}
              </p>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="cloudinary-api-secret"
                className="mb-1.5 block text-[11.5px] font-bold text-navy-900"
              >
                CLOUDINARY_API_SECRET
              </label>
              <div className="relative">
                <input
                  id="cloudinary-api-secret"
                  type={showSecret ? "text" : "password"}
                  value={apiSecret}
                  onChange={(event) => setApiSecret(event.target.value)}
                  autoComplete="new-password"
                  spellCheck={false}
                  placeholder={state.apiSecretSet ? "•••••••• (tersimpan)" : "API Secret dari dashboard Cloudinary"}
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((value) => !value)}
                  className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-400 transition hover:text-navy-700"
                  aria-label={showSecret ? "Sembunyikan API Secret" : "Tampilkan API Secret"}
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                {state.apiSecretSet
                  ? "API Secret sudah tersimpan. Kosongkan kolom untuk mempertahankan nilai saat ini."
                  : "Belum ada API Secret tersimpan."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-mist px-3.5 py-3 text-[11px] leading-relaxed text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <p>
              API Secret tidak pernah dikirim ke browser. Nilai hanya ditampilkan dalam bentuk
              tersamarkan, dikirim ke server lewat HTTPS, lalu disimpan terenkripsi di database.
              Kolom yang dikosongkan berarti nilai aktif dipertahankan.
            </p>
          </div>

          {state.source === "environment" ? (
            <p className="flex items-center gap-1.5 text-[10.5px] text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Sistem memakai kredensial environment server sebagai sumber utama. Untuk mengganti
              kredensial, perbarui variabel CLOUDINARY_* di Netlify lalu redeploy.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
