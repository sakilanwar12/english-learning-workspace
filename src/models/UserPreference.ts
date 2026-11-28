import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const userPreferenceSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    theme: { type: String, enum: ["system", "light", "dark"], default: "system" },
    dailyReviewGoal: { type: Number, default: 10, min: 1, max: 200 },
    interests: { type: [String], default: [] },
    defaultVocabularyView: {
      type: String,
      enum: ["list", "spreadsheet"],
      default: "list",
    },
  },
  { timestamps: true, versionKey: false },
);

export type UserPreference = InferSchemaType<typeof userPreferenceSchema>;

export const UserPreferenceModel =
  (models.UserPreference as Model<UserPreference> | undefined) ||
  model<UserPreference>("UserPreference", userPreferenceSchema);
