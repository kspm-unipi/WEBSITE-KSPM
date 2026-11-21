import { readFileSync } from "node:fs";
import { join } from "node:path";
import { articles, articlesPage } from "../CONTENT/03-ARTICLES/articles.ts";
import { galleryAlbums, galleryPage } from "../CONTENT/04-GALLERY/gallery.ts";
import { events, eventsPage } from "../CONTENT/05-EVENTS/events.ts";
import { programs, programsPage } from "../CONTENT/06-PROGRAMS/programs.ts";
import { testimonials } from "../CONTENT/07-TESTIMONIALS/testimonials.ts";
import { leaders, leadershipPage } from "../CONTENT/02-LEADERSHIP/team.ts";
import { about } from "../CONTENT/01-HOMEPAGE/about.ts";
import { hero } from "../CONTENT/01-HOMEPAGE/hero.ts";
import { statistics } from "../CONTENT/01-HOMEPAGE/statistics.ts";
import { home, ticker } from "../CONTENT/01-HOMEPAGE/sections.ts";
import { contact } from "../CONTENT/08-SETTINGS/contact.ts";
import { socialMedia } from "../CONTENT/08-SETTINGS/social-media.ts";
import { footer } from "../CONTENT/08-SETTINGS/footer.ts";
import { labels } from "../CONTENT/08-SETTINGS/labels.ts";
import { cta } from "../CONTENT/08-SETTINGS/cta.ts";
import { seo } from "../CONTENT/08-SETTINGS/seo.ts";
import { navLinks, primaryNavCta } from "../CONTENT/08-SETTINGS/navigation.ts";
import { contactPage } from "../CONTENT/09-PAGES/contact-page.ts";
import { joinPage } from "../CONTENT/09-PAGES/join-page.ts";
import { notFoundPage } from "../CONTENT/09-PAGES/not-found.ts";

const postsDirectory = join(
  process.cwd(),
  "CONTENT",
  "03-ARTICLES",
  "posts",
);

function readArticleMarkdown(slug: string): string {
  return readFileSync(join(postsDirectory, `${slug}.md`), "utf8");
}

function dateAtMidnight(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

const seededAt = new Date();

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */

interface PageDefinition {
  slug: string;
  route: string;
  title: string;
  description: string;
  content: unknown;
  order: number;
  seoTitle?: string;
}

const pageDefinitions: PageDefinition[] = [
  {
    slug: "home",
    route: "/",
    title: "Beranda",
    description: seo.description,
    content: {},
    order: 1,
    seoTitle: seo.title,
  },
  {
    slug: "tentang",
    route: "/tentang",
    title: "Tentang Kami",
    description: about.intro.description,
    content: about,
    order: 2,
  },
  {
    slug: "pengurus",
    route: "/pengurus",
    title: "Pengurus",
    description: leadershipPage.intro.description,
    content: leadershipPage,
    order: 3,
  },
  {
    slug: "program-kerja",
    route: "/program-kerja",
    title: "Program Kerja",
    description: programsPage.intro.description,
    content: programsPage,
    order: 4,
  },
  {
    slug: "kegiatan",
    route: "/kegiatan",
    title: "Kegiatan",
    description: eventsPage.intro.description,
    content: eventsPage,
    order: 5,
  },
  {
    slug: "artikel",
    route: "/artikel",
    title: "Artikel",
    description: articlesPage.intro.description,
    content: articlesPage,
    order: 6,
  },
  {
    slug: "galeri",
    route: "/galeri",
    title: "Galeri",
    description: galleryPage.intro.description,
    content: galleryPage,
    order: 7,
  },
  {
    slug: "kontak",
    route: "/kontak",
    title: "Kontak",
    description: contactPage.intro.description,
    content: contactPage,
    order: 8,
  },
  {
    slug: "bergabung",
    route: "/bergabung",
    title: "Bergabung",
    description: joinPage.intro.description,
    content: joinPage,
    order: 9,
  },
  {
    slug: "not-found",
    route: "/404",
    title: "Halaman 404",
    description: notFoundPage.description,
    content: notFoundPage,
    order: 10,
  },
];

export const seedPages = pageDefinitions.map((page) => ({
  seedKey: `page:${page.slug}`,
  slug: page.slug,
  route: page.route,
  title: page.title,
  description: page.description,
  content: page.content,
  seo: {
    title: page.seoTitle ?? seo.titleTemplate.replace("%s", page.title),
    description: page.description,
    image: seo.ogImage.url,
    noIndex: false,
  },
  order: page.order,
  isSystem: true,
  status: "published" as const,
  publishedAt: seededAt,
}));

/* ------------------------------------------------------------------ */
/* Bagian homepage                                                     */
/* ------------------------------------------------------------------ */

const homeSectionDefinitions = [
  { key: "hero", type: "hero", title: "Hero", content: hero },
  {
    key: "ticker",
    type: "ticker",
    title: "Ticker",
    content: { label: home.tickerLabel, items: ticker },
  },
  { key: "about", type: "about", title: "Tentang (Ringkasan)", content: home.about },
  {
    key: "programs",
    type: "programs",
    title: "Program Unggulan",
    content: home.programs,
  },
  {
    key: "leadership",
    type: "leadership",
    title: "Kepengurusan",
    content: home.leadership,
  },
  { key: "events", type: "events", title: "Agenda Terdekat", content: home.events },
  {
    key: "gallery",
    type: "gallery",
    title: "Galeri Kegiatan",
    content: home.gallery,
  },
  {
    key: "articles",
    type: "articles",
    title: "Wawasan Pasar Modal",
    content: home.articles,
  },
  {
    key: "testimonials",
    type: "testimonials",
    title: "Kata Anggota",
    content: home.testimonials,
  },
  { key: "cta", type: "cta", title: "Ajakan Bergabung", content: cta },
];

export const seedPageSections = homeSectionDefinitions.map((section, index) => ({
  seedKey: `section:home:${section.key}`,
  pageSlug: "home",
  key: section.key,
  type: section.type,
  title: section.title,
  content: section.content,
  order: (index + 1) * 10,
  visible: true,
  status: "published" as const,
  publishedAt: seededAt,
}));

/* ------------------------------------------------------------------ */
/* Artikel                                                             */
/* ------------------------------------------------------------------ */

export const seedArticles = articles.map((article) => ({
  seedKey: `article:${article.slug}`,
  title: article.title,
  slug: article.slug,
  category: article.category,
  thumbnail: article.thumbnail,
  date: article.date,
  excerpt: article.excerpt,
  author: article.author,
  authorRole: article.authorRole,
  readMinutes: article.readMinutes,
  content: readArticleMarkdown(article.slug),
  published: article.published,
  featured: Boolean(article.featured),
  status: article.published ? ("published" as const) : ("draft" as const),
  publishedAt: article.published ? dateAtMidnight(article.date) : null,
}));

/* ------------------------------------------------------------------ */
/* Kegiatan                                                            */
/* ------------------------------------------------------------------ */

export const seedEvents = events.map((event) => ({
  seedKey: `event:${event.slug}`,
  slug: event.slug,
  title: event.title,
  category: event.category,
  description: event.description,
  content: event.content,
  poster: event.poster,
  date: event.date,
  time: event.time,
  location: event.location,
  registrationStatus: event.status,
  statusLabel: event.statusLabel,
  registrationNote: event.registrationNote,
  quota: event.quota,
  whatsapp: event.whatsapp,
  agenda: event.agenda,
  featured: Boolean(event.featured),
  order: event.order,
  status: "published" as const,
  publishedAt: dateAtMidnight(event.date),
}));

/* ------------------------------------------------------------------ */
/* Program kerja                                                       */
/* ------------------------------------------------------------------ */

export const seedPrograms = programs.map((program) => ({
  seedKey: `program:${program.slug}`,
  slug: program.slug,
  title: program.title,
  description: program.description,
  longDescription: program.longDescription,
  image: program.image,
  category: program.category,
  visible: program.visible,
  order: program.order,
  highlights: program.highlights,
  schedule: program.schedule,
  status: "published" as const,
  publishedAt: seededAt,
}));

/* ------------------------------------------------------------------ */
/* Pengurus                                                            */
/* ------------------------------------------------------------------ */

export const seedLeaders = leaders.map((leader) => ({
  seedKey: `leader:${leader.id}`,
  slug: leader.id,
  name: leader.name,
  role: leader.role,
  division: leader.division,
  photo: leader.photo,
  period: leader.period,
  order: leader.order,
  bio: leader.bio,
  instagram: leader.instagram ?? "",
  status: "published" as const,
  publishedAt: seededAt,
}));

/* ------------------------------------------------------------------ */
/* Testimoni                                                           */
/* ------------------------------------------------------------------ */

export const seedTestimonials = testimonials.map((testimonial, index) => ({
  seedKey: `testimonial:${testimonial.id}`,
  slug: testimonial.id,
  quote: testimonial.quote,
  name: testimonial.name,
  role: testimonial.role,
  year: testimonial.year,
  order: index + 1,
  status: "published" as const,
  publishedAt: seededAt,
}));

/* ------------------------------------------------------------------ */
/* Galeri                                                              */
/* ------------------------------------------------------------------ */

export const seedGalleries = galleryAlbums.map((album) => ({
  seedKey: `gallery:${album.id}`,
  slug: album.id,
  title: album.title,
  album: album.album,
  date: album.date,
  cover: album.cover,
  description: album.description,
  images: album.images,
  order: album.order,
  status: "published" as const,
  publishedAt: dateAtMidnight(album.date),
}));

/* ------------------------------------------------------------------ */
/* Navigasi                                                            */
/* ------------------------------------------------------------------ */

export const seedNavigation = {
  seedKey: "navigation:main",
  key: "main" as const,
  items: navLinks.map((link, index) => ({
    label: link.label,
    href: link.href,
    order: index + 1,
    visible: true,
  })),
  cta: {
    label: primaryNavCta.label,
    href: primaryNavCta.href,
    visible: true,
  },
  status: "published" as const,
};

/* ------------------------------------------------------------------ */
/* Pengaturan situs                                                    */
/* ------------------------------------------------------------------ */

export const seedSiteSettings = {
  seedKey: "settings:global",
  key: "global" as const,
  ...contact,
  ...socialMedia,
  stats: statistics,
  footer,
  labels,
  cta,
  seo,
  status: "published" as const,
};

/* ------------------------------------------------------------------ */
/* Tema tampilan                                                       */
/* ------------------------------------------------------------------ */

export const seedTheme = {
  seedKey: "theme:default",
  key: "default",
  name: "KSPM Default",
  description:
    "Palet navy, royal, dan gold yang dipakai website KSPM UNIPI.",
  colors: {
    navy: {
      "50": "#f3f6fc",
      "100": "#e5ecf8",
      "200": "#c5d5ee",
      "300": "#97b3df",
      "400": "#628acb",
      "500": "#3f6bb6",
      "600": "#2f5499",
      "700": "#29447c",
      "800": "#12294f",
      "900": "#0a1b3a",
      "950": "#050f24",
    },
    royal: {
      "50": "#eef4ff",
      "100": "#dce7ff",
      "200": "#c1d3ff",
      "300": "#98b6ff",
      "400": "#6d8dfb",
      "500": "#4b67f2",
      "600": "#3348e6",
      "700": "#2938cb",
      "800": "#2431a4",
      "900": "#233182",
      "950": "#171d4c",
    },
    gold: {
      "50": "#fdf9eb",
      "100": "#fbf1c9",
      "200": "#f7e194",
      "300": "#f2cb5b",
      "400": "#eab630",
      "500": "#d99a1b",
      "600": "#bc7714",
      "700": "#965513",
      "800": "#7c4417",
      "900": "#693a18",
      "950": "#3d1d09",
    },
    ink: "#0c1527",
    mist: "#f5f7fb",
  },
  fonts: {
    sans: "var(--font-sans)",
    display: "var(--font-display)",
  },
  radius: {
    xl: "0.75rem",
    "2xl": "1rem",
    "3xl": "1.5rem",
    "4xl": "2rem",
  },
  shadows: {
    soft: "0 24px 60px -28px rgba(10, 27, 58, 0.35)",
    card: "0 18px 50px -24px rgba(10, 27, 58, 0.45)",
    glow: "0 0 60px rgba(75, 103, 242, 0.35)",
  },
  active: true,
  status: "published" as const,
};
