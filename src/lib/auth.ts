import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { Types } from "mongoose";
import type { User } from "@/models/User";
import { UserModel } from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/api";

const COOKIE_NAME = "qvocab_session";
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7;
const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  avatar: string;
  status: "active" | "disabled";
  createdAt: string;
};

type SessionPayload = {
  sub: string;
  ver: number;
  role: "user" | "admin";
};

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 24) {
    throw new Error("AUTH_SECRET must be at least 24 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

type SessionUserSource = Pick<
  User,
  "name" | "email" | "role" | "avatar" | "status" | "createdAt"
> & { _id: Types.ObjectId };

export function toSessionUser(user: SessionUserSource): SessionUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role as "user" | "admin",
    avatar: user.avatar || "",
    status: user.status as "active" | "disabled",
    createdAt: new Date(user.createdAt).toISOString(),
  };
}

export async function createSession(
  user: { _id: Types.ObjectId; role: string; sessionVersion?: number | null },
  remember = false,
) {
  const maxAge = remember ? REMEMBER_MAX_AGE : DEFAULT_MAX_AGE;
  const token = await new SignJWT({
    ver: user.sessionVersion ?? 0,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

async function getSessionPayload(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.ver !== "number") return null;
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const payload = await getSessionPayload();
  if (!payload) return null;

  try {
    await connectDB();
    const user = await UserModel.findById(payload.sub)
      .select("name email role avatar status sessionVersion createdAt")
      .lean();
    if (!user || user.status !== "active" || user.sessionVersion !== payload.ver) {
      return null;
    }
    return toSessionUser(user);
  } catch (error) {
    console.error("[auth] session lookup failed", error);
    return null;
  }
}

export async function requireApiUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError("UNAUTHORIZED", "Please sign in to continue.", 401);
  }
  return user;
}

export async function requireApiAdmin(): Promise<SessionUser> {
  const user = await requireApiUser();
  if (user.role !== "admin") {
    throw new AppError("FORBIDDEN", "Admin access is required.", 403);
  }
  return user;
}

export async function requirePageUser(nextPath?: string) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      nextPath
        ? `/login?next=${encodeURIComponent(nextPath)}`
        : "/login",
    );
  }
  return user;
}

export async function requirePageAdmin(nextPath = "/admin") {
  const user = await requirePageUser(nextPath);
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

export async function getSessionVersion(userId: string) {
  await connectDB();
  const user = await UserModel.findById(userId).select("sessionVersion").lean();
  return user?.sessionVersion ?? null;
}
