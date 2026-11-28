import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const reviewScheduleSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    vocabularyWordId: {
      type: Schema.Types.ObjectId,
      ref: "VocabularyWord",
      required: true,
      index: true,
    },
    nextReviewAt: { type: Date, required: true, index: true },
    intervalDays: { type: Number, default: 0, min: 0 },
    easeFactor: { type: Number, default: 2.5, min: 1.3, max: 5 },
    repetitions: { type: Number, default: 0, min: 0 },
    reviewState: {
      type: String,
      enum: ["new", "learning", "review"],
      default: "new",
    },
    lastReviewedAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

reviewScheduleSchema.index({ userId: 1, nextReviewAt: 1 });
reviewScheduleSchema.index({ userId: 1, vocabularyWordId: 1 }, { unique: true });

export type ReviewSchedule = InferSchemaType<typeof reviewScheduleSchema>;

export const ReviewScheduleModel =
  (models.ReviewSchedule as Model<ReviewSchedule> | undefined) ||
  model<ReviewSchedule>("ReviewSchedule", reviewScheduleSchema);
