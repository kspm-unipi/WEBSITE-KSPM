import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { deleteMedia, updateMedia } from "@/lib/admin/media-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({
  alt: z.string().max(300).optional(),
  caption: z.string().max(600).optional(),
  filename: z.string().min(1).max(120).optional(),
});

const deleteSchema = z.object({
  force: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("media.update");
    const { id } = await context.params;
    const body = await parseJson(request, updateSchema);

    const result = await updateMedia(id, body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("media.delete");
    const { id } = await context.params;

    let body: { force?: boolean } = {};
    try {
      body = deleteSchema.parse(await request.json());
    } catch {
      body = {};
    }

    const result = await deleteMedia(id, { force: body.force === true }, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
