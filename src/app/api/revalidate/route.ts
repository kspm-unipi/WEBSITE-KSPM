import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ITEMS = 20;

function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.startsWith("/"))
    .slice(0, MAX_ITEMS);
}

function tagList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 80)
    .slice(0, MAX_ITEMS);
}

/**
 * Endpoint revalidasi untuk pemanggil tepercaya (misalnya webhook CMS
 * eksternal). Wajib menyertakan REVALIDATE_SECRET lewat header.
 */
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  if (secret.length < 16) {
    return Response.json(
      { ok: false, error: "Revalidasi belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  // Secret hanya diterima lewat header agar tidak tercatat di log/proxy/URL.
  const provided = request.headers.get("x-revalidate-secret") ?? "";

  if (!provided || !safeEqual(provided, secret)) {
    return Response.json({ ok: false, error: "Tidak diizinkan." }, { status: 401 });
  }

  let body: { paths?: unknown; tags?: unknown } = {};
  try {
    body = (await request.json()) as { paths?: unknown; tags?: unknown };
  } catch {
    return Response.json({ ok: false, error: "Body JSON tidak valid." }, { status: 400 });
  }

  const paths = stringList(body.paths);
  const tags = tagList(body.tags);

  if (paths.length === 0 && tags.length === 0) {
    return Response.json(
      { ok: false, error: "Sertakan minimal satu path atau tag." },
      { status: 422 },
    );
  }

  for (const path of paths) revalidatePath(path);
  for (const tag of tags) revalidateTag(tag);

  return Response.json({ ok: true, revalidated: { paths, tags } });
}
