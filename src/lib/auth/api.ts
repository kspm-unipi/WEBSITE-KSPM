import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getCurrentUser, type CurrentUser } from "./session";
import { can, type Permission } from "./permissions";
import { isSameOrigin } from "./request";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function requireApiUser(
  permission?: Permission,
): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new ApiError(401, "Sesi tidak valid. Silakan login kembali.");
  }

  if (permission && !can(user.role, permission)) {
    throw new ApiError(403, "Anda tidak memiliki izin untuk tindakan ini.");
  }

  return user;
}

export function assertSameOrigin(request: Request): void {
  if (!isSameOrigin(request)) {
    throw new ApiError(403, "Permintaan lintas situs ditolak.");
  }
}

export async function parseJson<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<T> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "Body JSON tidak valid.");
  }

  return parseData(schema, body);
}

export function parseData<T>(schema: ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw new ApiError(422, "Data tidak valid.", {
      fieldErrors: toFieldErrors(parsed.error),
    });
  }

  return parsed.data;
}

export function toFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (fieldErrors[key] ??= []).push(issue.message);
  }

  return fieldErrors;
}

export function apiSuccess(data: unknown, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, init);
}

export function apiError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { ok: false, error: error.message, details: error.details ?? null },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: "Data tidak valid.",
        details: { fieldErrors: toFieldErrors(error) },
      },
      { status: 422 },
    );
  }

  const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };

  if (mongoError?.code === 11000) {
    const field = mongoError.keyPattern ? Object.keys(mongoError.keyPattern)[0] : "";
    return NextResponse.json(
      {
        ok: false,
        error: field
          ? `Nilai untuk ${field} sudah dipakai. Gunakan yang lain.`
          : "Data dengan nilai unik tersebut sudah ada.",
      },
      { status: 409 },
    );
  }

  const fallback = error as {
    name?: unknown;
    code?: unknown;
    cause?: { code?: unknown };
  };
  console.error("[api] kesalahan tak tertangani:", {
    name: error instanceof Error ? error.name : typeof fallback?.name === "string" ? fallback.name : "UnknownError",
    code:
      typeof fallback?.code === "number" || typeof fallback?.code === "string"
        ? String(fallback.code)
        : typeof fallback?.cause?.code === "number" || typeof fallback?.cause?.code === "string"
          ? String(fallback.cause.code)
          : undefined,
    message: error instanceof Error ? error.message : "unknown",
  });

  return NextResponse.json(
    { ok: false, error: "Terjadi kesalahan server. Coba lagi." },
    { status: 500 },
  );
}
