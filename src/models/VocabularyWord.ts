import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const vocabularyWordSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    word: { type: String, required: true, trim: true, maxlength: 120 },
    normalizedWord: { type: String, required: true, index: true },
    meaning: { type: String, default: "", trim: true, maxlength: 2000 },
    pronunciation: { type: String, default: "", trim: true, maxlength: 250 },
    partOfSpeech: { type: String, default: "", trim: true, maxlength: 80 },
    synonyms: { type: [String], default: [] },
    antonyms: { type: [String], default: [] },
    examples: { type: [String], default: [] },
    personalNote: { type: String, default: "", trim: true, maxlength: 4000 },
    tags: { type: [String], default: [], index: true },
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
      index: true,
    },
    sourceType: {
      type: String,
      enum: ["manual", "admin_import"],
      default: "manual",
    },
    sourceContentId: { type: Schema.Types.ObjectId, ref: "LearningContent" },
  },
  { timestamps: true, versionKey: false },
);

vocabularyWordSchema.index({ userId: 1, updatedAt: -1 });
vocabularyWordSchema.index({ userId: 1, status: 1 });
vocabularyWordSchema.index({ userId: 1, normalizedWord: 1 });
vocabularyWordSchema.index({ userId: 1, tags: 1 });
vocabularyWordSchema.index({ userId: 1, word: 1, meaning: 1, tags: 1 });

export type VocabularyWord = InferSchemaType<typeof vocabularyWordSchema>;

export const VocabularyWordModel =
  (models.VocabularyWord as Model<VocabularyWord> | undefined) ||
  model<VocabularyWord>("VocabularyWord", vocabularyWordSchema);
