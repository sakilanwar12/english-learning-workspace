import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const learningContentSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    contentType: {
      type: String,
      enum: ["vocabulary", "grammar"],
      required: true,
      index: true,
    },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    difficulty: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "intermediate",
      index: true,
    },
    category: { type: String, required: true, trim: true, maxlength: 100, index: true },
    tags: { type: [String], default: [], index: true },
    content: { type: Schema.Types.Mixed },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    publishedAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

learningContentSchema.index({ status: 1, contentType: 1, category: 1 });
learningContentSchema.index({ status: 1, publishedAt: -1 });
learningContentSchema.index({ title: 1, description: 1, tags: 1 });

export type LearningContent = InferSchemaType<typeof learningContentSchema>;

export const LearningContentModel =
  (models.LearningContent as Model<LearningContent> | undefined) ||
  model<LearningContent>("LearningContent", learningContentSchema);
