import { z } from "zod";
import { objectIdSchema } from "./common";

export const userRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
  status: z.enum(["active", "disabled"]).optional(),
});

export const categoryRenameSchema = z.object({
  oldName: z.string().trim().min(1).max(100),
  newName: z.string().trim().min(1).max(100),
});

export const tagRenameSchema = z.object({
  oldTag: z.string().trim().min(1).max(40),
  newTag: z.string().trim().min(1).max(40),
});

export const adminUserIdSchema = z.object({ id: objectIdSchema });
