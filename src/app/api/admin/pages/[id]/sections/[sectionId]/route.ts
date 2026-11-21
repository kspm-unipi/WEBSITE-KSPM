import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { deletePageSection, updatePageSection } from "@/lib/admin/page-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  content: z.unknown().optional(),
  design: z.unknown().optional(),
  visible: z.boolean().optional(),
  status: z.enum(["draft", "published"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("pages.manage");
    const { id, sectionId } = await context.params;
    const body = await parseJson(request, updateSchema);

    const section = await updatePageSection(id, sectionId, body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess({ section });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("pages.manage");
    const { id, sectionId } = await context.params;

    const result = await deletePageSection(id, sectionId, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
