import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { createPageSection, listPageSections } from "@/lib/admin/page-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  type: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2, "Judul minimal 2 karakter.").max(160),
  content: z.unknown().optional(),
  design: z.unknown().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    await requireApiUser("pages.manage");
    const { id } = await context.params;
    const sections = await listPageSections(id);
    return apiSuccess({ sections });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("pages.manage");
    const { id } = await context.params;
    const body = await parseJson(request, createSchema);

    const section = await createPageSection(id, body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess({ section }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
