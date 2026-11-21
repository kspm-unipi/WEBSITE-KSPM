import "server-only";
import type { Testimonial } from "@content/types";
import { testimonials as fallbackTestimonials } from "@content/07-TESTIMONIALS/testimonials";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { TestimonialModel, type TestimonialDoc } from "@/models/Testimonial";

function toTestimonial(doc: TestimonialDoc): Testimonial {
  return {
    id: doc.slug,
    quote: doc.quote,
    name: doc.name,
    role: doc.role,
    year: doc.year ?? "",
  };
}

export async function getTestimonials(): Promise<Testimonial[]> {
  try {
    await connectToDatabase();
    const docs = await TestimonialModel.find({
      deletedAt: null,
      status: "published",
    })
      .sort({ order: 1 })
      .lean<TestimonialDoc[]>();

    if (docs.length > 0) return docs.map(toTestimonial);
    if (!(await hasNoDocuments(TestimonialModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackTestimonials;
}
