import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  avatar: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) =>
        !value ||
        /^https?:\/\/[^\s]+$/i.test(value),
      "Enter an http(s) image URL",
    )
    .optional()
    .default(""),
});

export const preferencesSchema = z.object({
  theme: z.enum(["system", "light", "dark"]).default("system"),
  dailyReviewGoal: z.coerce.number().int().min(1).max(200).default(10),
  interests: z.array(z.string().trim().max(80)).max(20).default([]),
  defaultVocabularyView: z.enum(["list", "spreadsheet"]).default("list"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(72),
    newPassword: z.string().min(8, "Use at least 8 characters").max(72),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password").max(72),
  confirmation: z.literal("DELETE", {
    message: 'Type "DELETE" to confirm',
  }),
});
