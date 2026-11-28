import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const learningContentItemSchema = new Schema(
  {
    contentId: {
      type: Schema.Types.ObjectId,
      ref: "LearningContent",
      required: true,
      index: true,
    },
    word: { type: String, required: true, trim: true, maxlength: 120 },
    meaning: { type: String, default: "", trim: true, maxlength: 2000 },
    pronunciation: { type: String, default: "", trim: true, maxlength: 250 },
    partOfSpeech: { type: String, default: "", trim: true, maxlength: 80 },
    synonyms: { type: [String], default: [] },
    antonyms: { type: [String], default: [] },
    examples: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
);

learningContentItemSchema.index({ contentId: 1, sortOrder: 1 });
learningContentItemSchema.index({ contentId: 1, word: 1 });

export type LearningContentItem = InferSchemaType<typeof learningContentItemSchema>;

export const LearningContentItemModel =
  (models.LearningContentItem as Model<LearningContentItem> | undefined) ||
  model<LearningContentItem>("LearningContentItem", learningContentItemSchema);
