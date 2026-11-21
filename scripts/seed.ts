import type { Model, Types } from "mongoose";
import { loadLocalEnv } from "./load-env.ts";
import {
  connectDatabase,
  disconnectDatabase,
  getDbName,
  pingDatabase,
} from "./mongo.ts";
import {
  seedArticles,
  seedEvents,
  seedGalleries,
  seedLeaders,
  seedNavigation,
  seedPageSections,
  seedPages,
  seedPrograms,
  seedSiteSettings,
  seedTestimonials,
  seedTheme,
} from "./seed-data.ts";
import {
  ActivityLogModel,
  AdminModel,
  ArticleModel,
  BannerModel,
  EventModel,
  GalleryModel,
  LeadershipModel,
  MediaModel,
  NavigationModel,
  PageModel,
  PageSectionModel,
  ProgramModel,
  SiteSettingsModel,
  TestimonialModel,
  ThemeModel,
} from "../src/models/index.ts";
import {
  pageContentSchemas,
  pageInputSchema,
  pageSectionInputSchema,
  sectionContentSchemas,
} from "../src/lib/validation/pages.ts";
import { articleInputSchema } from "../src/lib/validation/content.ts";
import { eventInputSchema } from "../src/lib/validation/content.ts";
import { programInputSchema } from "../src/lib/validation/content.ts";
import { leaderInputSchema } from "../src/lib/validation/content.ts";
import { testimonialInputSchema } from "../src/lib/validation/content.ts";
import { galleryInputSchema } from "../src/lib/validation/content.ts";
import {
  navigationInputSchema,
  seoContentSchema,
  siteSettingsInputSchema,
  themeInputSchema,
} from "../src/lib/validation/settings.ts";

interface UpsertStat {
  inserted: number;
  existing: number;
}

const stats = new Map<string, UpsertStat>();

function record(name: string, inserted: boolean): void {
  const current = stats.get(name) ?? { inserted: 0, existing: 0 };
  if (inserted) current.inserted += 1;
  else current.existing += 1;
  stats.set(name, current);
}

async function upsert(
  name: string,
  model: Model<any>,
  doc: Record<string, unknown>,
): Promise<void> {
  if (!doc.seedKey) throw new Error(`seedKey wajib ada untuk ${name}.`);

  const result = await model.updateOne(
    { seedKey: doc.seedKey },
    { $setOnInsert: doc },
    { upsert: true },
  );

  record(name, Boolean(result.upsertedCount));
}

async function run(): Promise<void> {
  loadLocalEnv();

  await connectDatabase();
  const pingMs = await pingDatabase();

  console.log(`MongoDB terhubung. Database: ${getDbName()} (ping ${pingMs} ms)`);

  /* Validasi seluruh data sebelum menyentuh database. */
  for (const page of seedPages) {
    pageInputSchema.parse(page);
    const contentSchema =
      pageContentSchemas[page.slug as keyof typeof pageContentSchemas];
    if (!contentSchema) {
      throw new Error(`Skema konten halaman tidak dikenal: ${page.slug}`);
    }
    contentSchema.parse(page.content);
  }

  for (const section of seedPageSections) {
    pageSectionInputSchema.parse(section);
    const contentSchema =
      sectionContentSchemas[
        section.type as keyof typeof sectionContentSchemas
      ];
    if (!contentSchema) {
      throw new Error(`Tipe section tidak dikenal: ${section.type}`);
    }
    contentSchema.parse(section.content);
  }

  for (const article of seedArticles) articleInputSchema.parse(article);
  for (const event of seedEvents) eventInputSchema.parse(event);
  for (const program of seedPrograms) programInputSchema.parse(program);
  for (const leader of seedLeaders) leaderInputSchema.parse(leader);
  for (const testimonial of seedTestimonials) {
    testimonialInputSchema.parse(testimonial);
  }
  for (const gallery of seedGalleries) galleryInputSchema.parse(gallery);

  navigationInputSchema.parse(seedNavigation);
  siteSettingsInputSchema.parse(seedSiteSettings);
  seoContentSchema.parse(seedSiteSettings.seo);
  themeInputSchema.parse(seedTheme);

  /* Halaman */
  for (const page of seedPages) {
    await upsert("pages", PageModel, page);
  }

  const homePage = await PageModel.findOne({ seedKey: "page:home" })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();

  if (!homePage) throw new Error("Halaman home tidak ditemukan setelah upsert.");

  /* Bagian homepage */
  for (const section of seedPageSections) {
    await upsert("page_sections", PageSectionModel, {
      ...section,
      pageId: homePage._id,
    });
  }

  for (const article of seedArticles) {
    await upsert("articles", ArticleModel, article);
  }
  for (const event of seedEvents) await upsert("events", EventModel, event);
  for (const program of seedPrograms) {
    await upsert("programs", ProgramModel, program);
  }
  for (const leader of seedLeaders) {
    await upsert("leadership", LeadershipModel, leader);
  }
  for (const testimonial of seedTestimonials) {
    await upsert("testimonials", TestimonialModel, testimonial);
  }
  for (const gallery of seedGalleries) {
    await upsert("galleries", GalleryModel, gallery);
  }

  await upsert("navigation", NavigationModel, seedNavigation);
  await upsert("site_settings", SiteSettingsModel, seedSiteSettings);
  await upsert("themes", ThemeModel, seedTheme);

  /* Bangun index untuk seluruh koleksi, termasuk yang masih kosong. */
  const models: Model<any>[] = [
    AdminModel,
    PageModel,
    PageSectionModel,
    ArticleModel,
    EventModel,
    ProgramModel,
    LeadershipModel,
    TestimonialModel,
    GalleryModel,
    MediaModel,
    BannerModel,
    NavigationModel,
    SiteSettingsModel,
    ThemeModel,
    ActivityLogModel,
  ];

  for (const model of models) await model.createIndexes();

  /* Laporan. */
  const report: Array<[string, Model<any>]> = [
    ["admins", AdminModel],
    ["pages", PageModel],
    ["page_sections", PageSectionModel],
    ["articles", ArticleModel],
    ["events", EventModel],
    ["programs", ProgramModel],
    ["leadership", LeadershipModel],
    ["testimonials", TestimonialModel],
    ["galleries", GalleryModel],
    ["media", MediaModel],
    ["banners", BannerModel],
    ["navigation", NavigationModel],
    ["site_settings", SiteSettingsModel],
    ["themes", ThemeModel],
    ["activity_logs", ActivityLogModel],
  ];

  console.log("");
  console.log("Koleksi           Baru  Sudah ada  Total");
  console.log("----------------------------------------------");

  let totalDocuments = 0;
  for (const [name, model] of report) {
    const stat = stats.get(name) ?? { inserted: 0, existing: 0 };
    const total = await model.countDocuments({});
    totalDocuments += total;
    console.log(
      `${name.padEnd(17)} ${String(stat.inserted).padStart(4)} ${String(stat.existing).padStart(10)} ${String(total).padStart(6)}`,
    );
  }

  console.log("----------------------------------------------");
  console.log(`Total dokumen: ${totalDocuments}`);
  console.log("Seed selesai. Data yang sudah ada tidak ditimpa.");
}

try {
  await run();
} catch (error) {
  console.error(
    "Seed gagal:",
    error instanceof Error ? error.message : "kesalahan tidak diketahui",
  );
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
