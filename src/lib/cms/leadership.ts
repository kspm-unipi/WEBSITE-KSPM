import "server-only";
import type { Leader } from "@content/types";
import { leaders as fallbackLeaders } from "@content/02-LEADERSHIP/team";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { LeadershipModel, type LeadershipDoc } from "@/models/Leadership";

function toLeader(doc: LeadershipDoc): Leader {
  return {
    id: doc.slug,
    name: doc.name,
    role: doc.role,
    division: doc.division,
    photo: doc.photo,
    period: doc.period,
    order: doc.order,
    bio: doc.bio ?? "",
    instagram: doc.instagram || undefined,
  };
}

export async function getLeaders(): Promise<Leader[]> {
  try {
    await connectToDatabase();
    const docs = await LeadershipModel.find({
      deletedAt: null,
      status: "published",
    })
      .sort({ order: 1 })
      .lean<LeadershipDoc[]>();

    if (docs.length > 0) return docs.map(toLeader);
    if (!(await hasNoDocuments(LeadershipModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackLeaders;
}
