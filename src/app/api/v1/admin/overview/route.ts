import { Types } from "mongoose";
import { subDays } from "date-fns";
import { handleApiError, ok } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { SavedContentModel } from "@/models/SavedContent";
import { UserModel } from "@/models/User";

export async function GET() {
  try {
    await requireApiAdmin();
    await connectDB();
    const weekStart = subDays(new Date(), 6);

    const [
      totalUsers,
      activeUsers,
      adminUsers,
      totalContent,
      publishedContent,
      draftContent,
      vocabularyItems,
      savedCount,
      reviewCount,
      recentUsers,
      recentContent,
      topSaved,
      weeklyUsers,
      weeklyContent,
    ] = await Promise.all([
      UserModel.countDocuments({}),
      UserModel.countDocuments({ status: "active" }),
      UserModel.countDocuments({ role: "admin" }),
      LearningContentModel.countDocuments({}),
      LearningContentModel.countDocuments({ status: "published" }),
      LearningContentModel.countDocuments({ status: "draft" }),
      LearningContentItemModel.countDocuments({}),
      SavedContentModel.countDocuments({}),
      ReviewRecordModel.countDocuments({}),
      UserModel.find({})
        .sort({ createdAt: -1 })
        .limit(6)
        .select("name email role status createdAt avatar")
        .lean(),
      LearningContentModel.find({})
        .sort({ updatedAt: -1 })
        .limit(6)
        .select("title category contentType status difficulty updatedAt")
        .lean(),
      SavedContentModel.aggregate<{
        _id: Types.ObjectId;
        saves: number;
        content: Array<{ title: string; category: string; contentType: string }>;
      }>([
        { $group: { _id: "$contentId", saves: { $sum: 1 } } },
        { $sort: { saves: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "learningcontents",
            localField: "_id",
            foreignField: "_id",
            as: "content",
          },
        },
      ]),
      UserModel.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: weekStart } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      LearningContentModel.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: weekStart } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    return ok({
      stats: {
        totalUsers,
        activeUsers,
        adminUsers,
        totalContent,
        publishedContent,
        draftContent,
        vocabularyItems,
        savedCount,
        reviewCount,
      },
      recentUsers,
      recentContent,
      topSaved,
      weekly: { users: weeklyUsers, content: weeklyContent },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
