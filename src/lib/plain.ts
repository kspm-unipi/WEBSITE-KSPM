/**
 * Konversi nilai hasil query MongoDB/Mongoose menjadi objek biasa yang aman
 * dikirim dari Server Component ke Client Component.
 *
 * Next.js menolak nilai non-plain (ObjectId, Decimal128, Map, class instance)
 * pada batas Server → Client. Fungsi ini menormalkan:
 * - ObjectId/BSON lain → string
 * - Date → ISO string
 * - Array, objek bersarang, Map, Set → rekursif
 * - `__v`, kunci berawalan `$`, dan kunci bertitik dibuang
 */
const MAX_DEPTH = 16;

function isBsonValue(value: object): value is { _bsontype: string } {
  return typeof (value as { _bsontype?: unknown })._bsontype === "string";
}

export function toPlainValue(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return null;
  if (value === null || value === undefined) return null;

  const type = typeof value;
  if (type === "string" || type === "number" || type === "boolean") {
    return value;
  }
  if (type === "bigint") return String(value);
  if (type === "function" || type === "symbol") return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => toPlainValue(item, depth + 1));
  }

  if (value instanceof Map) {
    const output: Record<string, unknown> = {};
    for (const [key, item] of value.entries()) {
      output[String(key)] = toPlainValue(item, depth + 1);
    }
    return output;
  }

  if (value instanceof Set) {
    return Array.from(value, (item) => toPlainValue(item, depth + 1));
  }

  if (value instanceof RegExp) return value.source;

  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) {
    return value.toString("base64");
  }

  if (typeof value === "object") {
    const source = value as Record<string, unknown>;

    if (isBsonValue(value)) return String(value);

    if (typeof source.toHexString === "function") {
      return String((source as { toHexString: () => string }).toHexString());
    }

    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(source)) {
      if (key === "__v" || key.startsWith("$") || key.includes(".")) continue;
      const converted = toPlainValue(item, depth + 1);
      if (converted !== undefined) output[key] = converted;
    }
    return output;
  }

  return null;
}

export function toPlainRecord(
  value: unknown,
  options: { omit?: readonly string[] } = {},
): Record<string, unknown> {
  const converted = toPlainValue(value);
  if (!converted || typeof converted !== "object" || Array.isArray(converted)) return {};

  const output = converted as Record<string, unknown>;
  for (const key of options.omit ?? []) delete output[key];
  return output;
}
