import {
  getPagination,
  handleApiError,
  okWithMeta,
} from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { escapeRegex } from "@/lib/utils";
import { UserModel } from "@/models/User";

export async function GET(request: Request) {
  try {
    await requireApiAdmin();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = getPagination(searchParams);
    const filter: Record<string, unknown> = {};

    const search = searchParams.get("search")?.trim().slice(0, 120);
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }
    const role = searchParams.get("role");
    if (role === "admin" || role === "user") filter.role = role;
    const status = searchParams.get("status");
    if (status === "active" || status === "disabled") filter.status = status;

    const [users, total] = await Promise.all([
      UserModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("name email role status avatar createdAt updatedAt")
        .lean(),
      UserModel.countDocuments(filter),
    ]);

    return okWithMeta(users, {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
