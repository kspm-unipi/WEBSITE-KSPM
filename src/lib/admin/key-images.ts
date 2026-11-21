import "server-only";
import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/auth/api";
import type { Actor, AuditContext } from "@/lib/admin/content-service";
import { updateContent } from "@/lib/admin/content-service";
import { updatePageSection } from "@/lib/admin/page-service";
import { connectToDatabase } from "@/lib/mongodb";
import {
  normalizeSectionDesign,
  type SectionDesign,
  type SectionImageSize,
  type SectionMediaAspect,
  type SectionMediaObjectFit,
} from "@/lib/section-design";
import { PageModel } from "@/models/Page";
import { PageSectionModel } from "@/models/PageSection";
import { aboutContentSchema, heroContentSchema } from "@/lib/validation/pages";
import type { ContentStatus } from "@/lib/validation/common";
import { hero as fallbackHero } from "@content/01-HOMEPAGE/hero";
import { about as fallbackAbout } from "@content/01-HOMEPAGE/about";

export interface KeyImageState {
  image: string;
  publicId: string;
  alt: string;
  caption: string;
  objectX: number;
  objectY: number;
  zoom: number;
  aspect: SectionMediaAspect;
  objectFit: SectionMediaObjectFit;
  size: SectionImageSize;
  sectionId: string | null;
  sectionStatus: ContentStatus | "missing";
  updatedAt: string;
}

export interface KeyImagesState {
  hero: KeyImageState;
  about: KeyImageState;
  homePageId: string | null;
  aboutPageId: string | null;
}

export interface KeyImageInput {
  image: string;
  publicId?: string;
  alt?: string;
  caption?: string;
  objectX?: number;
  objectY?: number;
  zoom?: number;
  aspect?: SectionMediaAspect;
  objectFit?: SectionMediaObjectFit;
  size?: SectionImageSize;
  publish: boolean;
}

export interface KeyImagesUpdateInput {
  hero?: KeyImageInput;
  about?: KeyImageInput;
}

function applyImageControls(
  design: SectionDesign,
  input: KeyImageInput,
): SectionDesign {
  return {
    ...design,
    mediaObjectX: input.objectX ?? design.mediaObjectX,
    mediaObjectY: input.objectY ?? design.mediaObjectY,
    mediaZoom: input.zoom ?? design.mediaZoom,
    mediaAspect: input.aspect ?? design.mediaAspect,
    mediaObjectFit: input.objectFit ?? design.mediaObjectFit,
    imageSize: input.size ?? design.imageSize,
  };
}

function iso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : "";
}

export async function getKeyImages(): Promise<KeyImagesState> {
  await connectToDatabase();

  const [homePage, heroSection, aboutPage, aboutSection] = await Promise.all([
    PageModel.findOne({ slug: "home", deletedAt: null }).select("_id").lean(),
    PageSectionModel.findOne({
      pageSlug: "home",
      key: "hero",
      deletedAt: null,
    }).lean(),
    PageModel.findOne({ slug: "tentang", deletedAt: null }).lean(),
    PageSectionModel.findOne({
      pageSlug: "home",
      key: "about",
      deletedAt: null,
    }).lean(),
  ]);

  const heroParsed = heroSection ? heroContentSchema.safeParse(heroSection.content) : null;
  const heroContent = heroParsed?.success ? heroParsed.data : null;
  const heroDesign = normalizeSectionDesign(heroSection?.design);

  const aboutParsed = aboutPage ? aboutContentSchema.safeParse(aboutPage.content) : null;
  const aboutContent = aboutParsed?.success ? aboutParsed.data : fallbackAbout;
  const aboutDesign = normalizeSectionDesign(aboutSection?.design);

  const heroUpdatedAt = iso(heroSection?.updatedAt);
  const aboutContentUpdatedAt = iso(aboutPage?.updatedAt);
  const aboutSectionUpdatedAt = iso(aboutSection?.updatedAt);

  return {
    homePageId: homePage ? String(homePage._id) : null,
    aboutPageId: aboutPage ? String(aboutPage._id) : null,
    hero: {
      image: heroContent?.image || fallbackHero.image,
      publicId: heroContent?.imagePublicId ?? "",
      alt: heroContent?.imageAlt || fallbackHero.imageAlt,
      caption: "",
      objectX: heroDesign.mediaObjectX,
      objectY: heroDesign.mediaObjectY,
      zoom: heroDesign.mediaZoom,
      aspect: heroDesign.mediaAspect,
      objectFit: heroDesign.mediaObjectFit,
      size: heroDesign.imageSize,
      sectionId: heroSection ? String(heroSection._id) : null,
      sectionStatus: heroSection ? (heroSection.status as ContentStatus) : "missing",
      updatedAt: heroUpdatedAt,
    },
    about: {
      image: aboutContent.image,
      publicId: aboutContent.imagePublicId ?? "",
      alt: aboutContent.imageAlt,
      caption: aboutContent.imageCaption,
      objectX: aboutDesign.mediaObjectX,
      objectY: aboutDesign.mediaObjectY,
      zoom: aboutDesign.mediaZoom,
      aspect: aboutDesign.mediaAspect,
      objectFit: aboutDesign.mediaObjectFit,
      size: aboutDesign.imageSize,
      sectionId: aboutSection ? String(aboutSection._id) : null,
      sectionStatus: aboutSection ? (aboutSection.status as ContentStatus) : "missing",
      updatedAt:
        aboutSectionUpdatedAt > aboutContentUpdatedAt
          ? aboutSectionUpdatedAt
          : aboutContentUpdatedAt,
    },
  };
}

export async function updateKeyImages(
  input: KeyImagesUpdateInput,
  actor: Actor,
  ctx?: AuditContext,
): Promise<KeyImagesState> {
  await connectToDatabase();

  if (input.hero) {
    const homePage = await PageModel.findOne({ slug: "home", deletedAt: null })
      .select("_id")
      .lean();
    if (!homePage) {
      throw new ApiError(409, "Halaman home tidak ditemukan. Jalankan seed terlebih dahulu.");
    }

    const heroSection = await PageSectionModel.findOne({
      pageSlug: "home",
      key: "hero",
      deletedAt: null,
    }).lean();
    if (!heroSection) {
      throw new ApiError(
        409,
        "Seksi hero homepage belum tersedia. Tambahkan melalui Website Builder terlebih dahulu.",
      );
    }

    const parsed = heroContentSchema.safeParse(heroSection.content);
    const base = parsed.success ? parsed.data : { ...fallbackHero };
    const design = applyImageControls(normalizeSectionDesign(heroSection.design), input.hero);
    const content = {
      ...base,
      image: input.hero.image,
      imagePublicId: input.hero.publicId ?? base.imagePublicId ?? "",
      imageAlt: input.hero.alt ?? base.imageAlt,
    };

    await updatePageSection(
      String(homePage._id),
      String(heroSection._id),
      {
        content,
        design,
        ...(input.hero.publish && heroSection.status !== "published"
          ? { status: "published" as const }
          : {}),
      },
      actor,
      ctx,
    );
  }

  if (input.about) {
    const aboutPage = await PageModel.findOne({ slug: "tentang", deletedAt: null }).lean();
    if (!aboutPage) {
      throw new ApiError(409, "Halaman Tentang tidak ditemukan. Jalankan seed terlebih dahulu.");
    }

    const parsed = aboutContentSchema.safeParse(aboutPage.content);
    if (!parsed.success) {
      throw new ApiError(
        409,
        "Konten halaman Tentang belum sesuai skema. Perbaiki melalui editor halaman terlebih dahulu.",
      );
    }

    const content = {
      ...parsed.data,
      image: input.about.image,
      imagePublicId: input.about.publicId ?? parsed.data.imagePublicId ?? "",
      imageAlt: input.about.alt ?? parsed.data.imageAlt,
      imageCaption: input.about.caption ?? parsed.data.imageCaption,
    };

    await updateContent(
      "halaman",
      String(aboutPage._id),
      {
        content,
        ...(input.about.publish ? { status: "published" as const } : {}),
      },
      actor,
      ctx,
    );

    const aboutSection = await PageSectionModel.findOne({
      pageSlug: "home",
      key: "about",
      deletedAt: null,
    }).lean();

    if (aboutSection) {
      const design = applyImageControls(
        normalizeSectionDesign(aboutSection.design),
        input.about,
      );
      await updatePageSection(
        String(aboutSection.pageId),
        String(aboutSection._id),
        {
          design,
          ...(input.about.publish && aboutSection.status !== "published"
            ? { status: "published" as const }
            : {}),
        },
        actor,
        ctx,
      );
    } else {
      try {
        revalidatePath("/");
      } catch {
        // di luar konteks request (CLI)
      }
    }
  }

  return getKeyImages();
}
