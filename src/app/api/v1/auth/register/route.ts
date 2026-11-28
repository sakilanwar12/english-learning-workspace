import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  handleApiError,
  parseJson,
  AppError,
} from "@/lib/api";
import { createSession, hashPassword, toSessionUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { checkRateLimit, requestKey } from "@/lib/rate-limit";
import { bootstrapUser } from "@/lib/user-bootstrap";
import { registerSchema } from "@/lib/validations/auth";
import { UserModel } from "@/models/User";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    checkRateLimit(requestKey(request, "register"), 5, 60 * 60 * 1000);
    const input = await parseJson(request, registerSchema);

    await connectDB();

    const existing = await UserModel.exists({ email: input.email });
    if (existing) {
      throw new AppError(
        "EMAIL_IN_USE",
        "An account with this email already exists.",
        409,
      );
    }

    const passwordHash = await hashPassword(input.password);
    const user = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "user",
      status: "active",
      sessionVersion: 0,
    });

    try {
      await bootstrapUser(String(user._id));
    } catch (error) {
      await UserModel.deleteOne({ _id: user._id });
      throw error;
    }

    await createSession(user, false);

    return NextResponse.json(
      { success: true, data: { user: toSessionUser(user) } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
