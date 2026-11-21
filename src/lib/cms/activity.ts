import "server-only";
import { connectToDatabase } from "../mongodb";
import { ActivityLogModel, type ActivityLogDoc } from "@/models/ActivityLog";

export async function listRecentActivity(limit = 20): Promise<ActivityLogDoc[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  try {
    await connectToDatabase();
    return await ActivityLogModel.find()
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean<ActivityLogDoc[]>();
  } catch {
    return [];
  }
}
