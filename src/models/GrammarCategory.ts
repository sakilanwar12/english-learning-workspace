import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const grammarCategorySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

grammarCategorySchema.index({ userId: 1, slug: 1 }, { unique: true });

export type GrammarCategory = InferSchemaType<typeof grammarCategorySchema>;

export const GrammarCategoryModel =
  (models.GrammarCategory as Model<GrammarCategory> | undefined) ||
  model<GrammarCategory>("GrammarCategory", grammarCategorySchema);
