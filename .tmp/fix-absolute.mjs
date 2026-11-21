import { readFileSync, writeFileSync } from "node:fs";
const files = [
  ["src/app/artikel/page.tsx", "Artikel"],
  ["src/app/bergabung/page.tsx", "Bergabung"],
  ["src/app/galeri/page.tsx", "Galeri"],
  ["src/app/kegiatan/page.tsx", "Kegiatan"],
  ["src/app/kontak/page.tsx", "Kontak"],
  ["src/app/pengurus/page.tsx", "Pengurus"],
  ["src/app/program-kerja/page.tsx", "Program Kerja"],
  ["src/app/tentang/page.tsx", "Tentang Kami"],
];
for (const [file, fallback] of files) {
  const src = readFileSync(file, "utf8");
  const needle = `title: pageSeo?.title ?? "${fallback}",`;
  const replacement = `title: pageSeo?.title ? { absolute: pageSeo.title } : "${fallback}",`;
  if (!src.includes(needle)) { console.log("MISS", file); continue; }
  writeFileSync(file, src.replace(needle, replacement));
  console.log("OK", file);
}
