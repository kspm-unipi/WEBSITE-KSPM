import { connectToDatabase } from "@/lib/mongodb";
import { AdminModel, type AdminDoc } from "@/models/Admin";
import { ActivityLogModel } from "@/models/ActivityLog";
import { ApiError, apiError, apiSuccess, assertSameOrigin, parseJson } from "@/lib/auth/api";
import { getClientIp } from "@/lib/auth/request";
import {
  hashPasswordResetToken,
  isMatchingTokenHash,
} from "@/lib/auth/tokens";
import { hashPassword } from "@/lib/auth/password";
import { logActivity } from "@/lib/auth/audit";
import { passwordResetSubmitSchema } from "@/lib/validation/admin";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);

    const { token, password } = await parseJson(
      request,
      passwordResetSubmitSchema,
    );

    await connectToDatabase();

    const ip = getClientIp(request);
    const since = new Date(Date.now() - 15 * 60 * 1000);
    const failedAttempts = ip
      ? await ActivityLogModel.countDocuments({
          action: "password_reset_failed",
          entityType: "auth",
          ip,
          createdAt: { $gte: since },
        })
      : 0;

    if (failedAttempts >= 10) {
      throw new ApiError(
        429,
        "Terlalu banyak percobaan reset. Coba lagi beberapa menit lagi.",
      );
    }

    const admin = await AdminModel.findOne({
      resetTokenHash: hashPasswordResetToken(token),
      resetTokenExpiresAt: { $gt: new Date() },
      deletedAt: null,
      isActive: true,
    })
      .select("+resetTokenHash")
      .lean<AdminDoc>();

    if (
      !admin ||
      !admin.resetTokenHash ||
      !isMatchingTokenHash(token, admin.resetTokenHash)
    ) {
      await logActivity({
        actor: null,
        actorName: "reset-token",
        actorRole: "viewer",
        action: "password_reset_failed",
        entityType: "auth",
        entityId: "reset",
        description: "Percobaan reset dengan token tidak valid atau kedaluwarsa.",
        metadata: { ip },
        request,
      });

      throw new ApiError(
        400,
        "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.",
      );
    }

    const passwordHash = await hashPassword(password);

    await AdminModel.updateOne(
      { _id: admin._id },
      {
        $set: { passwordHash },
        $unset: { resetTokenHash: "", resetTokenExpiresAt: "" },
        $inc: { tokenVersion: 1 },
      },
    );

    await logActivity({
      actor: {
        id: String(admin._id),
        name: admin.name,
        role: admin.role,
      },
      action: "password_reset",
      entityType: "admin",
      entityId: String(admin._id),
      description: "Password direset melalui tautan aman.",
      request,
    });

    return apiSuccess({
      message: "Password berhasil diperbarui. Silakan login kembali.",
    });
  } catch (error) {
    return apiError(error);
  }
}
