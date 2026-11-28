import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const savedContentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    contentId: {
      type: Schema.Types.ObjectId,
      ref: "LearningContent",
      required: true,
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

savedContentSchema.index({ userId: 1, contentId: 1 }, { unique: true });

export type SavedContent = InferSchemaType<typeof savedContentSchema>;

export const SavedContentModel =
  (models.SavedContent as Model<SavedContent> | undefined) ||
  model<SavedContent>("SavedContent", savedContentSchema);
