import "server-only";
import type { Partner } from "@content/types";
import { connectToDatabase } from "../mongodb";
import { PartnerModel, type PartnerDoc } from "@/models/Partner";

function toPartner(doc: PartnerDoc & { _id: unknown }): Partner {
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    description: doc.description ?? "",
    websiteUrl: doc.websiteUrl ?? "",
    category: doc.category,
    logo: doc.logo ?? "",
    order: doc.order ?? 0,
  };
}

export async function getPartners(): Promise<Partner[]> {
  try {
    await connectToDatabase();
    const docs = await PartnerModel.find({
      deletedAt: null,
      status: "published",
      active: true,
    })
      .sort({ order: 1, name: 1 })
      .lean<(PartnerDoc & { _id: unknown })[]>();

    // Tidak ada data contoh: bagian mitra hanya tampil jika admin sudah
    // menambahkan dan menerbitkan mitra sungguhan.
    return docs.map(toPartner);
  } catch {
    return [];
  }
}
