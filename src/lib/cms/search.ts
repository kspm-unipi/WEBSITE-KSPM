import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import { ArticleModel } from "@/models/Article";
import { EventModel } from "@/models/Event";
import { ProgramModel } from "@/models/Program";
import { LeadershipModel } from "@/models/Leadership";
import { TestimonialModel } from "@/models/Testimonial";
import { PartnerModel } from "@/models/Partner";
import { GalleryModel } from "@/models/Gallery";
import { PageModel } from "@/models/Page";
import { MediaModel } from "@/models/Media";

export interface AdminSearchResult {
  type: string;
  title: string;
  subtitle: string;
  href: string;
}

export async function searchAdminContent(
  query: string,
): Promise<AdminSearchResult[]> {
  const term = query.trim();

  if (term.length < 2) return [];

  await connectToDatabase();

  const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const perModule = 3;

  const [articles, events, programs, leaders, testimonials, partners, galleries, pages, media] =
    await Promise.all([
      ArticleModel.find({ deletedAt: null, title: regex })
        .select("title slug status")
        .limit(perModule)
        .lean(),
      EventModel.find({ deletedAt: null, title: regex })
        .select("title slug status")
        .limit(perModule)
        .lean(),
      ProgramModel.find({ deletedAt: null, title: regex })
        .select("title slug status")
        .limit(perModule)
        .lean(),
      LeadershipModel.find({ deletedAt: null, name: regex })
        .select("name role slug status")
        .limit(perModule)
        .lean(),
      TestimonialModel.find({ deletedAt: null, name: regex })
        .select("name role slug status")
        .limit(perModule)
        .lean(),
      PartnerModel.find({ deletedAt: null, name: regex })
        .select("name category status")
        .limit(perModule)
        .lean(),
      GalleryModel.find({ deletedAt: null, title: regex })
        .select("title slug status")
        .limit(perModule)
        .lean(),
      PageModel.find({ deletedAt: null, title: regex })
        .select("title slug status")
        .limit(perModule)
        .lean(),
      MediaModel.find({ deletedAt: null, alt: regex })
        .select("alt filename secureUrl")
        .limit(perModule)
        .lean(),
    ]);

  const results: AdminSearchResult[] = [];

  for (const doc of articles) {
    results.push({
      type: "Artikel",
      title: doc.title,
      subtitle: doc.status,
      href: `/admin/artikel/${doc._id}`,
    });
  }

  for (const doc of events) {
    results.push({
      type: "Kegiatan",
      title: doc.title,
      subtitle: doc.status,
      href: `/admin/kegiatan/${doc._id}`,
    });
  }

  for (const doc of programs) {
    results.push({
      type: "Program kerja",
      title: doc.title,
      subtitle: doc.status,
      href: `/admin/program-kerja/${doc._id}`,
    });
  }

  for (const doc of leaders) {
    results.push({
      type: "Pengurus",
      title: doc.name,
      subtitle: doc.role,
      href: `/admin/pengurus/${doc._id}`,
    });
  }

  for (const doc of testimonials) {
    results.push({
      type: "Testimoni",
      title: doc.name,
      subtitle: doc.role,
      href: `/admin/testimoni/${doc._id}`,
    });
  }

  for (const doc of galleries) {
    results.push({
      type: "Galeri",
      title: doc.title,
      subtitle: doc.status,
      href: `/admin/galeri/${doc._id}`,
    });
  }

  for (const doc of partners) {
    results.push({
      type: "Kolaborasi & Mitra",
      title: doc.name,
      subtitle: doc.category,
      href: `/admin/mitra/${doc._id}`,
    });
  }

  for (const doc of pages) {
    results.push({
      type: "Halaman",
      title: doc.title,
      subtitle: doc.slug,
      href: `/admin/halaman/${doc._id}`,
    });
  }

  for (const doc of media) {
    results.push({
      type: "Media",
      title: doc.alt || doc.filename,
      subtitle: "Media library",
      href: `/admin/media?q=${encodeURIComponent(doc.filename)}`,
    });
  }

  return results.slice(0, 18);
}
