import { connectToDatabase } from "@/lib/mongodb";
import { AdminModel } from "@/models/Admin";
import { ActivityLogModel } from "@/models/ActivityLog";
import { apiError, apiSuccess, assertSameOrigin, parseJson } from "@/lib/auth/api";
import { createPasswordResetToken } from "@/lib/auth/tokens";
import { getClientIp } from "@/lib/auth/request";
import { logActivity } from "@/lib/auth/audit";
import { sendPasswordResetEmail } from "@/lib/email";
import { passwordResetRequestSchema } from "@/lib/validation/admin";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";

const GENERIC_MESSAGE =
  "Jika email terdaftar, instruksi reset password akan dikirim.";

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);

    const { email } = await parseJson(request, passwordResetRequestSchema);

    await connectToDatabase();

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const ip = getClientIp(request);
    const [recentRequests, recentIpRequests] = await Promise.all([
      ActivityLogModel.countDocuments({
        action: "password_reset_request",
        entityType: "auth",
        entityId: email,
        createdAt: { $gte: oneHourAgo },
      }),
      ip
        ? ActivityLogModel.countDocuments({
            action: "password_reset_request",
            entityType: "auth",
            ip,
            createdAt: { $gte: oneHourAgo },
          })
        : Promise.resolve(0),
    ]);

    if (recentRequests >= 3 || recentIpRequests >= 15) {
      return apiSuccess({ message: GENERIC_MESSAGE });
    }

    const admin = await AdminModel.findOne({
      email,
      deletedAt: null,
      isActive: true,
    })
      .select("_id email name")
      .lean();

    if (admin) {
      const { token, hash, expiresAt } = createPasswordResetToken();

      await AdminModel.updateOne(
        { _id: admin._id },
        { $set: { resetTokenHash: hash, resetTokenExpiresAt: expiresAt } },
      );

      await logActivity({
        actor: null,
        actorName: admin.email,
        actorRole: "viewer",
        action: "password_reset_request",
        entityType: "auth",
        entityId: admin.email,
        description: "Permintaan tautan reset password.",
        metadata: { email: admin.email },
        request,
      });

      await sendPasswordResetEmail(
        admin.email,
        `${siteUrl}/admin/reset-password?token=${token}`,
      );
    }

    return apiSuccess({ message: GENERIC_MESSAGE });
  } catch (error) {
    return apiError(error);
  }
}
