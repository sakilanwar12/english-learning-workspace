import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const userDailyStatsSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    wordsAdded: { type: Number, default: 0, min: 0 },
    grammarNotesAdded: { type: Number, default: 0, min: 0 },
    reviewsCompleted: { type: Number, default: 0, min: 0 },
    correctReviews: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

userDailyStatsSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export type UserDailyStats = InferSchemaType<typeof userDailyStatsSchema>;

export const UserDailyStatsModel =
  (models.UserDailyStats as Model<UserDailyStats> | undefined) ||
  model<UserDailyStats>("UserDailyStats", userDailyStatsSchema);
