import { handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { ImportJobModel } from "@/models/ImportJob";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const imports = await ImportJobModel.find({ userId: user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return ok(imports);
  } catch (error) {
    return handleApiError(error);
  }
}
