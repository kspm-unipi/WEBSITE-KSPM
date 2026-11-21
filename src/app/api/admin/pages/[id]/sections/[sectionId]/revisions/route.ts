import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import {
  listSectionRevisions,
  restoreSectionRevision,
} from "@/lib/admin/page-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const restoreSchema = z.object({
  revisionId: z.string().trim().min(1, "Revisi wajib dipilih."),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
): Promise<Response> {
  try {
    await requireApiUser("pages.manage");
    const { id, sectionId } = await context.params;
    const revisions = await listSectionRevisions(id, sectionId);
    return apiSuccess({ revisions });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("revisions.restore");
    const { id, sectionId } = await context.params;
    const body = await parseJson(request, restoreSchema);

    const section = await restoreSectionRevision(id, sectionId, body.revisionId, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess({ section });
  } catch (error) {
    return apiError(error);
  }
}
