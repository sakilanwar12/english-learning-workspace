import { Types } from "mongoose";
import { handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { ReviewRecordModel } from "@/models/ReviewRecord";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const userId = new Types.ObjectId(user.id);

    const [records, recordsForAccuracy] = await Promise.all([
      ReviewRecordModel.find({ userId })
        .sort({ reviewedAt: -1 })
        .limit(40)
        .populate("vocabularyWordId", "word meaning")
        .lean(),
      ReviewRecordModel.find({ userId })
        .select("rating")
        .lean(),
    ]);

    const total = recordsForAccuracy.length;
    const correct = recordsForAccuracy.filter(
      (record) => record.rating === "good" || record.rating === "easy",
    ).length;

    return ok({
      records,
      summary: {
        total,
        correct,
        accuracy: total ? Math.round((correct / total) * 100) : 0,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
