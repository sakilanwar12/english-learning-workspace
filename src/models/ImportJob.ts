import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const importJobSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    format: { type: String, enum: ["csv", "xlsx"], required: true },
    status: {
      type: String,
      enum: ["completed", "partial", "failed"],
      default: "completed",
      index: true,
    },
    totalRows: { type: Number, default: 0 },
    importedRows: { type: Number, default: 0 },
    invalidRows: { type: Number, default: 0 },
    mapping: { type: Schema.Types.Mixed },
    errors: { type: [String], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
    suppressReservedKeysWarning: true,
  },
);

importJobSchema.index({ userId: 1, createdAt: -1 });

export type ImportJob = InferSchemaType<typeof importJobSchema>;

export const ImportJobModel =
  (models.ImportJob as Model<ImportJob> | undefined) ||
  model<ImportJob>("ImportJob", importJobSchema);
