"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";

type ToastKind = "success" | "error";

interface ToastState {
  kind: ToastKind;
  text: string;
}

export function useToast() {
  const [state, setState] = useState<ToastState | null>(null);

  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(null), 4500);
    return () => clearTimeout(timer);
  }, [state]);

  const showToast = useCallback((kind: ToastKind, text: string) => {
    setState({ kind, text });
  }, []);

  const toastView = state ? (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[90] flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-[12px] shadow-lg ${
        state.kind === "success"
          ? "border-emerald-200 bg-white text-emerald-800"
          : "border-red-200 bg-white text-red-700"
      }`}
    >
      {state.kind === "success" ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <p className="leading-relaxed">{state.text}</p>
      <button
        type="button"
        onClick={() => setState(null)}
        className="ml-1 rounded p-0.5 text-slate-400 transition hover:text-slate-700"
        aria-label="Tutup notifikasi"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  ) : null;

  return { showToast, toastView };
}
