import { z } from "zod";
import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { getKeyImages, updateKeyImages } from "@/lib/admin/key-images";
import { assetPathSchema } from "@/lib/validation/common";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const imageControlSchema = z.object({
  image: assetPathSchema,
  publicId: z.string().trim().max(300).optional(),
  alt: z.string().trim().max(300).optional(),
  objectX: z.number().int().min(0).max(100).optional(),
  objectY: z.number().int().min(0).max(100).optional(),
  zoom: z.number().int().min(100).max(200).optional(),
  aspect: z.enum(["auto", "square", "landscape", "portrait", "wide", "tall"]).optional(),
  objectFit: z.enum(["cover", "contain"]).optional(),
  size: z.enum(["default", "sm", "md", "lg", "full"]).optional(),
  publish: z.boolean().default(false),
});

const bodySchema = z
  .object({
    hero: imageControlSchema.optional(),
    about: imageControlSchema
      .extend({ caption: z.string().trim().max(160).optional() })
      .optional(),
  })
  .refine((value) => Boolean(value.hero || value.about), {
    message: "Pilih minimal satu gambar yang diperbarui.",
  });

export async function GET(): Promise<Response> {
  try {
    await requireApiUser("pages.manage");
    const state = await getKeyImages();
    return apiSuccess(state);
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("pages.manage");
    const body = await parseJson(request, bodySchema);

    const state = await updateKeyImages(body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(state);
  } catch (error) {
    return apiError(error);
  }
}
