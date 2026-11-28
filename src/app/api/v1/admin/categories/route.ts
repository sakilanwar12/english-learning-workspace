import {
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { categoryRenameSchema } from "@/lib/validations/admin";
import { LearningContentModel } from "@/models/LearningContent";

export async function GET() {
  try {
    await requireApiAdmin();
    await connectDB();
    const categories = await LearningContentModel.aggregate<{
      _id: string;
      total: number;
      published: number;
      draft: number;
    }>([
      {
        $group: {
          _id: "$category",
          total: { $sum: 1 },
          published: {
            $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
          },
          draft: { $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]);
    return ok(categories.map((category) => ({ name: category._id, ...category })));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    await requireApiAdmin();
    const { oldName, newName } = await parseJson(request, categoryRenameSchema);
    await connectDB();
    const result = await LearningContentModel.updateMany(
      { category: oldName },
      { $set: { category: newName } },
    );
    return ok({ updated: result.modifiedCount });
  } catch (error) {
    return handleApiError(error);
  }
}
