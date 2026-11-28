import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const reviewRecordSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    vocabularyWordId: {
      type: Schema.Types.ObjectId,
      ref: "VocabularyWord",
      required: true,
      index: true,
    },
    rating: {
      type: String,
      enum: ["again", "hard", "good", "easy"],
      required: true,
    },
    reviewedAt: { type: Date, default: Date.now, index: true },
    previousInterval: { type: Number, default: 0 },
    nextInterval: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

reviewRecordSchema.index({ userId: 1, reviewedAt: -1 });
reviewRecordSchema.index({ userId: 1, vocabularyWordId: 1 });

export type ReviewRecord = InferSchemaType<typeof reviewRecordSchema>;

export const ReviewRecordModel =
  (models.ReviewRecord as Model<ReviewRecord> | undefined) ||
  model<ReviewRecord>("ReviewRecord", reviewRecordSchema);
