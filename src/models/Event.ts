import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import type { EventRegistrationStatus } from "../lib/validation/content.ts";
import { eventRegistrationStatuses } from "../lib/validation/content.ts";
import type { ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  seoField,
  seedKeyField,
  workflowStatusField,
  type AuditFields,
  type SeoFields,
} from "./common.ts";

export interface EventAgendaDoc {
  time: string;
  title: string;
}

export interface EventDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  content: string[];
  poster: string;
  date: string;
  time: string;
  location: string;
  registrationStatus: EventRegistrationStatus;
  statusLabel: string;
  registrationNote: string;
  quota: string;
  whatsapp?: string;
  agenda: EventAgendaDoc[];
  featured: boolean;
  order: number;
  status: ContentStatus;
  seo?: SeoFields;
  publishedAt?: Date | null;
}

const agendaSchema = new Schema<EventAgendaDoc>(
  {
    time: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const eventSchema = new Schema<EventDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    content: { type: [String], default: [] },
    poster: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    registrationStatus: {
      type: String,
      enum: [...eventRegistrationStatuses],
      required: true,
    },
    statusLabel: { type: String, required: true, trim: true },
    registrationNote: { type: String, default: "", trim: true },
    quota: { type: String, default: "", trim: true },
    whatsapp: { type: String, default: undefined, trim: true },
    agenda: { type: [agendaSchema], default: [] },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    status: workflowStatusField,
    seo: { ...seoField },
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

eventSchema.index({ slug: 1 }, { unique: true });
eventSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
eventSchema.index({ status: 1, date: -1 });
eventSchema.index({ registrationStatus: 1, order: 1 });
eventSchema.index({ deletedAt: 1 });
eventSchema.index({ title: "text", description: "text" });

export const EventModel: Model<EventDoc> =
  models.Event ?? model<EventDoc>("Event", eventSchema, "events");
