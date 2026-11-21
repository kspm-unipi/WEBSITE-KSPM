"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

interface SearchResult {
  type: string;
  title: string;
  subtitle: string;
  href: string;
}

export function AdminSearch() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape") setOpen(false);
    }

    function onClickOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  useEffect(() => {
    const term = query.trim();

    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setOpen(true);

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/admin/search?q=${encodeURIComponent(term)}`,
          { signal: controller.signal },
        );
        const payload = (await response.json()) as {
          ok?: boolean;
          data?: { results?: SearchResult[] };
        };
        setResults(payload.data?.results ?? []);
      } catch {
        // permintaan dibatalkan / jaringan
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <div className="flex w-64 items-center gap-2 rounded-full border border-navy-100 bg-mist/70 px-3.5 py-2 transition focus-within:border-royal-300 focus-within:bg-white lg:w-80">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => query.trim().length >= 2 && setOpen(true)}
          placeholder="Cari konten..."
          aria-label="Cari konten"
          className="w-full bg-transparent text-[12.5px] text-navy-900 placeholder:text-slate-400 focus:outline-none"
        />
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults([]);
            }}
            aria-label="Bersihkan pencarian"
            className="text-slate-400 transition hover:text-navy-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="rounded border border-navy-100 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">
            /
          </kbd>
        )}
      </div>

      {open && query.trim().length >= 2 ? (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[22rem] overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-2xl">
          {results.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto py-1.5">
              {results.map((result) => (
                <li key={`${result.type}-${result.href}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      router.push(result.href);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-mist"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-semibold text-navy-950">
                        {result.title}
                      </span>
                      <span className="block text-[10.5px] uppercase tracking-[0.08em] text-slate-400">
                        {result.type}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-navy-50 px-2 py-0.5 text-[9.5px] font-semibold capitalize text-navy-700">
                      {result.subtitle}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p
              className={cn(
                "px-4 py-8 text-center text-[12px] text-slate-500",
                loading && "opacity-60",
              )}
            >
              {loading ? "Mencari..." : "Tidak ada hasil yang cocok."}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
