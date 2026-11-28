import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const emptyDoc = { type: "doc", content: [{ type: "paragraph" }] };

const grammarNoteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "GrammarCategory",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: Schema.Types.Mixed, default: () => ({ ...emptyDoc }) },
    personalSummary: { type: String, default: "", trim: true, maxlength: 5000 },
    examples: { type: [String], default: [] },
    commonMistakes: { type: [String], default: [] },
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

grammarNoteSchema.index({ userId: 1, updatedAt: -1 });
grammarNoteSchema.index({ userId: 1, status: 1 });

export type GrammarNote = InferSchemaType<typeof grammarNoteSchema>;

export const GrammarNoteModel =
  (models.GrammarNote as Model<GrammarNote> | undefined) ||
  model<GrammarNote>("GrammarNote", grammarNoteSchema);
