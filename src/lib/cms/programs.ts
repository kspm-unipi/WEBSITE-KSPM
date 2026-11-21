import "server-only";
import type { Program } from "@content/types";
import { programs as fallbackPrograms } from "@content/06-PROGRAMS/programs";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { ProgramModel, type ProgramDoc } from "@/models/Program";

function toProgram(doc: ProgramDoc): Program {
  return {
    id: doc.slug,
    slug: doc.slug,
    title: doc.title,
    description: doc.description,
    longDescription: doc.longDescription,
    image: doc.image,
    category: doc.category,
    visible: doc.visible,
    order: doc.order,
    highlights: doc.highlights ?? [],
    schedule: doc.schedule ?? "",
  };
}

export async function getPrograms(
  options: { includeHidden?: boolean } = {},
): Promise<Program[]> {
  try {
    await connectToDatabase();
    const filter: Record<string, unknown> = {
      deletedAt: null,
      status: "published",
    };
    if (!options.includeHidden) filter.visible = true;

    const docs = await ProgramModel.find(filter)
      .sort({ order: 1 })
      .lean<ProgramDoc[]>();

    if (docs.length > 0) return docs.map(toProgram);
    if (!(await hasNoDocuments(ProgramModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return options.includeHidden
    ? fallbackPrograms
    : fallbackPrograms.filter((program) => program.visible);
}
