const YEAR_RANGE = /\b(?:19|20)\d{2}\s*\/\s*(?:19|20)\d{2}\b/g;

/**
 * Mengisi token periode pada teks intro agar selalu mengikuti periode yang
 * sedang dilihat. Konten lama yang masih menulis tahun secara langsung tetap
 * dinamis selama hanya memuat satu rentang tahun.
 */
export function applyLeadershipTokens(
  text: string,
  period: string,
  count: number,
): string {
  const source = text ?? "";
  if (!source) return "";

  const hasPeriodToken = /\{periode\}/i.test(source);
  let next = source
    .replace(/\{periode\}/gi, period)
    .replace(/\{jumlah\}/gi, String(count));

  if (!hasPeriodToken) {
    const distinct = new Set(
      (next.match(new RegExp(YEAR_RANGE.source, "g")) ?? []).map((value) =>
        value.replace(/\s+/g, ""),
      ),
    );
    if (distinct.size === 1) {
      next = next.replace(new RegExp(YEAR_RANGE.source, "g"), period);
    }
  }

  return next;
}
