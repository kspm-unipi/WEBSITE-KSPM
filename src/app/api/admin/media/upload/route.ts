import { ApiError, apiError, apiSuccess, assertSameOrigin, requireApiUser } from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { uploadMediaFiles } from "@/lib/admin/media-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("media.upload");

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw new ApiError(415, "Gunakan formulir multipart untuk mengunggah berkas.");
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      // Body multipart terputus atau melebihi batas platform. Tanpa ini,
      // pengguna hanya melihat pesan 500 generik.
      throw new ApiError(
        400,
        "Berkas unggahan tidak dapat dibaca. Coba unggah ulang dengan ukuran lebih kecil (maksimal 8 MB per berkas).",
      );
    }

    const folder = String(form.get("folder") ?? "").trim().slice(0, 120);
    const files = form
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);

    const uploaded = await uploadMediaFiles({
      files,
      folder,
      actor: user,
      ctx: { ip: getClientIp(request), userAgent: getUserAgent(request) },
    });

    return apiSuccess({ items: uploaded }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
