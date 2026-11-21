import "server-only";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { ActivityLogModel, type ActivityLogDoc } from "@/models/ActivityLog";
import { AdminModel } from "@/models/Admin";
import { ArticleModel } from "@/models/Article";
import { EventModel } from "@/models/Event";
import { ProgramModel } from "@/models/Program";
import { LeadershipModel } from "@/models/Leadership";
import { TestimonialModel } from "@/models/Testimonial";
import { GalleryModel } from "@/models/Gallery";
import { PageModel } from "@/models/Page";
import { MediaModel } from "@/models/Media";
import { CategoryModel } from "@/models/Category";
import { TagModel } from "@/models/Tag";

export interface WorkflowCounts {
  draft: number;
  review: number;
  published: number;
  archived: number;
}

export interface PendingReviewItem {
  type: string;
  title: string;
  updatedAt: string;
  href: string;
}

export interface ActivityEntry {
  id: string;
  actorName: string;
  action: string;
  description: string;
  entityType: string;
  createdAt: string;
}

export interface DashboardData {
  counts: {
    articles: number;
    events: number;
    programs: number;
    leaders: number;
    galleries: number;
    testimonials: number;
    pages: number;
    media: number;
    admins: number;
    categories: number;
    tags: number;
  };
  workflow: WorkflowCounts;
  totalContent: number;
  pendingReview: { total: number; items: PendingReviewItem[] };
  distribution: { label: string; value: number; href: string }[];
  articlesByMonth: { label: string; value: number }[];
  activityByDay: { label: string; value: number }[];
  topActors: { name: string; count: number }[];
  recentActivity: ActivityEntry[];
}

const monthLabels = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const dayFormatter = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

interface ContentModule {
  type: string;
  href: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: mongoose.Model<any>;
  titleField: string;
}

const contentModules: ContentModule[] = [
  {
    type: "Artikel",
    href: "/admin/artikel",
    model: ArticleModel,
    titleField: "title",
  },
  {
    type: "Kegiatan",
    href: "/admin/kegiatan",
    model: EventModel,
    titleField: "title",
  },
  {
    type: "Program kerja",
    href: "/admin/program-kerja",
    model: ProgramModel,
    titleField: "title",
  },
  {
    type: "Pengurus",
    href: "/admin/pengurus",
    model: LeadershipModel,
    titleField: "name",
  },
  {
    type: "Galeri",
    href: "/admin/galeri",
    model: GalleryModel,
    titleField: "title",
  },
  {
    type: "Testimoni",
    href: "/admin/testimoni",
    model: TestimonialModel,
    titleField: "name",
  },
  {
    type: "Halaman",
    href: "/admin/halaman",
    model: PageModel,
    titleField: "title",
  },
];

interface StatusAggregateRow {
  _id: string;
  count: number;
}

interface MonthAggregateRow {
  _id: string;
  count: number;
}

interface DayAggregateRow {
  _id: string;
  count: number;
}

interface ActorAggregateRow {
  _id: string;
  count: number;
}

export async function getPendingReviewCount(): Promise<number> {
  await connectToDatabase();

  const counts = await Promise.all(
    contentModules.map((module) =>
      module.model.countDocuments({ deletedAt: null, status: "review" }),
    ),
  );

  return counts.reduce((total, count) => total + count, 0);
}

export async function getDashboardData(): Promise<DashboardData> {
  await connectToDatabase();

  const [
    articles,
    events,
    programs,
    leaders,
    galleries,
    testimonials,
    pages,
    media,
    admins,
    categories,
    tags,
    statusResults,
    pendingResults,
    articleMonths,
    activityDays,
    topActors,
    recentActivity,
  ] = await Promise.all([
    ArticleModel.countDocuments({ deletedAt: null }),
    EventModel.countDocuments({ deletedAt: null }),
    ProgramModel.countDocuments({ deletedAt: null }),
    LeadershipModel.countDocuments({ deletedAt: null }),
    GalleryModel.countDocuments({ deletedAt: null }),
    TestimonialModel.countDocuments({ deletedAt: null }),
    PageModel.countDocuments({ deletedAt: null }),
    MediaModel.countDocuments({ deletedAt: null }),
    AdminModel.countDocuments({ deletedAt: null, isActive: true }),
    CategoryModel.countDocuments({ deletedAt: null }),
    TagModel.countDocuments({ deletedAt: null }),
    Promise.all(
      contentModules.map((module) =>
        module.model.aggregate<StatusAggregateRow>([
          { $match: { deletedAt: null } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
      ),
    ),
    Promise.all(
      contentModules.map((module) =>
        module.model
          .find({ deletedAt: null, status: "review" })
          .sort({ updatedAt: -1 })
          .limit(4)
          .select(`${module.titleField} updatedAt`)
          .lean(),
      ),
    ),
    ArticleModel.aggregate<MonthAggregateRow>([
      {
        $match: {
          deletedAt: null,
          createdAt: {
            $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1),
          },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    ActivityLogModel.aggregate<DayAggregateRow>([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000) },
          action: { $nin: ["login_failed", "login_blocked"] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    ActivityLogModel.aggregate<ActorAggregateRow>([
      { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: "$actorName", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    ActivityLogModel.find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .lean<ActivityLogDoc[]>(),
  ]);

  const workflow: WorkflowCounts = {
    draft: 0,
    review: 0,
    published: 0,
    archived: 0,
  };

  for (const rows of statusResults) {
    for (const row of rows) {
      if (row._id in workflow) {
        workflow[row._id as keyof WorkflowCounts] += row.count;
      }
    }
  }

  const pendingItems: PendingReviewItem[] = [];

  pendingResults.forEach((docs, index) => {
    const module = contentModules[index];

    for (const doc of docs as Array<Record<string, unknown> & { updatedAt?: Date }>) {
      const title = String(doc[module.titleField] ?? "Tanpa judul");
      pendingItems.push({
        type: module.type,
        title,
        updatedAt: new Date(doc.updatedAt ?? Date.now()).toISOString(),
        href: module.href,
      });
    }
  });

  pendingItems.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  const now = new Date();

  const articlesByMonth = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const found = articleMonths.find((row) => row._id === key);

    return {
      label: monthLabels[date.getMonth()],
      value: found?.count ?? 0,
    };
  });

  const activityByDay = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 13 + index);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const found = activityDays.find((row) => row._id === key);

    return {
      label: dayFormatter.format(date),
      value: found?.count ?? 0,
    };
  });

  return {
    counts: {
      articles,
      events,
      programs,
      leaders,
      galleries,
      testimonials,
      pages,
      media,
      admins,
      categories,
      tags,
    },
    workflow,
    totalContent: articles + events + programs + leaders + galleries + testimonials + pages,
    pendingReview: { total: pendingItems.length, items: pendingItems.slice(0, 6) },
    distribution: [
      { label: "Artikel", value: articles, href: "/admin/artikel" },
      { label: "Kegiatan", value: events, href: "/admin/kegiatan" },
      { label: "Program kerja", value: programs, href: "/admin/program-kerja" },
      { label: "Pengurus", value: leaders, href: "/admin/pengurus" },
      { label: "Galeri", value: galleries, href: "/admin/galeri" },
      { label: "Testimoni", value: testimonials, href: "/admin/testimoni" },
      { label: "Halaman", value: pages, href: "/admin/halaman" },
      { label: "Kategori", value: categories, href: "/admin/kategori" },
      { label: "Tag", value: tags, href: "/admin/tag" },
    ],
    articlesByMonth,
    activityByDay,
    topActors: topActors.map((row) => ({
      name: row._id || "Sistem",
      count: row.count,
    })),
    recentActivity: recentActivity.map((doc) => ({
      id: String(doc._id ?? ""),
      actorName: doc.actorName,
      action: doc.action,
      description: doc.description,
      entityType: doc.entityType,
      createdAt: new Date(doc.createdAt ?? Date.now()).toISOString(),
    })),
  };
}
