import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const collectionItemSchema = new Schema(
  {
    collectionId: {
      type: Schema.Types.ObjectId,
      ref: "Collection",
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    itemType: {
      type: String,
      enum: ["vocabulary", "grammar"],
      required: true,
    },
    itemId: { type: Schema.Types.ObjectId, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

collectionItemSchema.index(
  { collectionId: 1, itemType: 1, itemId: 1 },
  { unique: true },
);
collectionItemSchema.index({ userId: 1, itemType: 1, itemId: 1 });
collectionItemSchema.index({ collectionId: 1, sortOrder: 1 });

export type CollectionItem = InferSchemaType<typeof collectionItemSchema>;

export const CollectionItemModel =
  (models.CollectionItem as Model<CollectionItem> | undefined) ||
  model<CollectionItem>("CollectionItem", collectionItemSchema);
