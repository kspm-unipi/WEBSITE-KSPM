import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { createFolder, listAllFolders } from "@/lib/admin/media-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const folderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama folder minimal 2 karakter.")
    .max(80, "Nama folder maksimal 80 karakter.")
    .regex(/^[a-z0-9][a-z0-9-_/]*$/i, "Gunakan huruf, angka, tanda hubung, atau garis miring."),
});

export async function GET(): Promise<Response> {
  try {
    await requireApiUser("media.read");
    const folders = await listAllFolders();
    return apiSuccess({ folders });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("media.upload");
    const body = await parseJson(request, folderSchema);
    const folder = await createFolder(body.name, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });
    return apiSuccess({ folder }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
