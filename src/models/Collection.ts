import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const collectionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 800 },
    icon: { type: String, default: "BookOpen", maxlength: 60 },
    collectionType: {
      type: String,
      enum: ["vocabulary", "grammar", "mixed"],
      default: "vocabulary",
    },
    visibility: {
      type: String,
      enum: ["private", "public"],
      default: "private",
    },
  },
  { timestamps: true, versionKey: false },
);

collectionSchema.index({ userId: 1, updatedAt: -1 });

export type Collection = InferSchemaType<typeof collectionSchema>;

export const CollectionModel =
  (models.Collection as Model<Collection> | undefined) ||
  model<Collection>("Collection", collectionSchema);
