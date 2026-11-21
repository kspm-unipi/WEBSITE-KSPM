import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { reorderPageSections } from "@/lib/admin/page-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("pages.manage");
    const { id } = await context.params;
    const body = await parseJson(request, reorderSchema);

    const result = await reorderPageSections(id, body.ids, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
