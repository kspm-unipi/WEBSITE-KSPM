import mongoose, { type Model, type Types } from "mongoose";

const { Schema, model, models } = mongoose;

export const revisionActions = [
  "create",
  "update",
  "delete",
  "restore",
  "workflow",
] as const;

export type RevisionAction = (typeof revisionActions)[number];

export interface RevisionDoc {
  _id?: Types.ObjectId;
  entityType: string;
  entityId: Types.ObjectId;
  action: RevisionAction;
  title: string;
  snapshot: Record<string, unknown>;
  changedBy?: Types.ObjectId | null;
  actorName: string;
  createdAt?: Date;
}

const revisionSchema = new Schema<RevisionDoc>(
  {
    entityType: { type: String, required: true, trim: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    action: { type: String, enum: [...revisionActions], required: true },
    title: { type: String, default: "", trim: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: "Admin", default: null },
    actorName: { type: String, default: "", trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false, minimize: false },
);

revisionSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
revisionSchema.index({ createdAt: -1 });

export const RevisionModel: Model<RevisionDoc> =
  models.Revision ?? model<RevisionDoc>("Revision", revisionSchema, "revisions");
