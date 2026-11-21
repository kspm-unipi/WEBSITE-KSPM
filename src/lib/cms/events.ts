import "server-only";
import type { EventItem } from "@content/types";
import {
  events as fallbackEvents,
  getEventBySlug as getFallbackEventBySlug,
  getPastEvents as getFallbackPastEvents,
  getUpcomingEvents as getFallbackUpcomingEvents,
} from "@content/05-EVENTS/events";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { EventModel, type EventDoc } from "@/models/Event";

function toEvent(doc: EventDoc): EventItem {
  return {
    id: doc.slug,
    slug: doc.slug,
    title: doc.title,
    category: doc.category,
    description: doc.description,
    content: doc.content ?? [],
    poster: doc.poster,
    date: doc.date,
    time: doc.time,
    location: doc.location,
    status: doc.registrationStatus,
    statusLabel: doc.statusLabel,
    registrationNote: doc.registrationNote ?? "",
    quota: doc.quota ?? "",
    whatsapp: doc.whatsapp || undefined,
    agenda: (doc.agenda ?? []).map((item) => ({
      time: item.time,
      title: item.title,
    })),
    featured: doc.featured,
    order: doc.order,
  };
}

async function queryEvents(
  filter: Record<string, unknown>,
  sort: Record<string, 1 | -1>,
): Promise<EventDoc[] | null> {
  try {
    await connectToDatabase();
    return await EventModel.find({ deletedAt: null, status: "published", ...filter })
      .sort(sort)
      .lean<EventDoc[]>();
  } catch {
    return null;
  }
}

async function resolveEvents(
  docs: EventDoc[] | null,
  fallback: () => EventItem[],
): Promise<EventItem[]> {
  if (docs) {
    if (docs.length > 0) return docs.map(toEvent);
    if (!(await hasNoDocuments(EventModel))) return [];
  }
  return fallback();
}

export async function getEvents(): Promise<EventItem[]> {
  const docs = await queryEvents({}, { order: 1 });
  return resolveEvents(docs, () => fallbackEvents);
}

export async function getUpcomingEvents(): Promise<EventItem[]> {
  const docs = await queryEvents(
    { registrationStatus: { $in: ["open", "closing-soon"] } },
    { order: 1 },
  );
  return resolveEvents(docs, getFallbackUpcomingEvents);
}

export async function getPastEvents(): Promise<EventItem[]> {
  const docs = await queryEvents(
    { registrationStatus: { $in: ["completed", "closed"] } },
    { order: -1 },
  );
  return resolveEvents(docs, getFallbackPastEvents);
}

export async function getEventBySlug(
  slug: string,
): Promise<EventItem | undefined> {
  try {
    await connectToDatabase();
    const doc = await EventModel.findOne({
      slug,
      deletedAt: null,
      status: "published",
    }).lean<EventDoc>();

    if (doc) return toEvent(doc);
    if (!(await hasNoDocuments(EventModel))) return undefined;
  } catch {
    // jatuh ke konten lokal
  }

  return getFallbackEventBySlug(slug);
}
