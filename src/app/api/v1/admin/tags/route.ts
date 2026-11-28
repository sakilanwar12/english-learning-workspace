import {
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { tagRenameSchema } from "@/lib/validations/admin";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";

export async function GET() {
  try {
    await requireApiAdmin();
    await connectDB();
    const [contentTags, itemTags] = await Promise.all([
      LearningContentModel.aggregate<{ _id: string; count: number }>([
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      LearningContentItemModel.aggregate<{ _id: string; count: number }>([
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
      ]),
    ]);
    const map = new Map<string, number>();
    for (const tag of [...contentTags, ...itemTags]) {
      map.set(tag._id, (map.get(tag._id) || 0) + tag.count);
    }
    return ok(
      Array.from(map.entries())
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count),
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    await requireApiAdmin();
    const { oldTag, newTag } = await parseJson(request, tagRenameSchema);
    await connectDB();

    const pipeline = [
      {
        $set: {
          tags: {
            $setUnion: [
              {
                $filter: {
                  input: "$tags",
                  as: "tag",
                  cond: { $ne: ["$$tag", oldTag] },
                },
              },
              [newTag],
            ],
          },
        },
      },
    ];

    const [contentResult, itemResult] = await Promise.all([
      LearningContentModel.updateMany(
        { tags: oldTag },
        pipeline as Parameters<typeof LearningContentModel.updateMany>[1],
      ),
      LearningContentItemModel.updateMany(
        { tags: oldTag },
        pipeline as Parameters<typeof LearningContentItemModel.updateMany>[1],
      ),
    ]);

    return ok({
      updated: contentResult.modifiedCount + itemResult.modifiedCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
