import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema, resetPasswordSchema } from "@/lib/validations/auth";
import { objectIdSchema, tiptapContentSchema } from "@/lib/validations/common";
import { vocabularyInputSchema } from "@/lib/validations/vocabulary";
import { collectionInputSchema } from "@/lib/validations/collections";
import { profileSchema } from "@/lib/validations/settings";

const validId = "507f1f77bcf86cd799439011";

describe("authentication validation", () => {
  it("normalizes email and accepts a valid registration", () => {
    const result = registerSchema.safeParse({
      name: "  Ada Lovelace ",
      email: "  Ada@Example.COM ",
      password: "strong-pass-123",
      confirmPassword: "strong-pass-123",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Ada Lovelace");
      expect(result.data.email).toBe("ada@example.com");
    }
  });

  it("rejects mismatched registration passwords", () => {
    const result = registerSchema.safeParse({
      name: "Ada",
      email: "ada@example.com",
      password: "strong-pass-123",
      confirmPassword: "different-pass-123",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["confirmPassword"]);
    }
  });

  it("rejects a short login email and an empty password", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "" }).success).toBe(
      false,
    );
  });

  it("requires a long reset token", () => {
    expect(
      resetPasswordSchema.safeParse({
        token: "short",
        password: "strong-pass-123",
        confirmPassword: "strong-pass-123",
      }).success,
    ).toBe(false);
  });
});

describe("domain validation", () => {
  it("accepts a 24 character ObjectId and rejects anything else", () => {
    expect(objectIdSchema.safeParse(validId).success).toBe(true);
    expect(objectIdSchema.safeParse("not-an-object-id").success).toBe(false);
    expect(objectIdSchema.safeParse("../../etc/passwd").success).toBe(false);
  });

  it("requires a Tiptap document at the root", () => {
    expect(tiptapContentSchema.safeParse({ type: "doc" }).success).toBe(true);
    expect(
      tiptapContentSchema.safeParse({
        type: "doc",
        content: [{ type: "paragraph" }],
      }).success,
    ).toBe(true);
    expect(tiptapContentSchema.safeParse({ type: "paragraph" }).success).toBe(false);
  });

  it("allows vocabulary with only a word and applies empty defaults", () => {
    const result = vocabularyInputSchema.safeParse({ word: "lucid" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.meaning).toBe("");
      expect(result.data.synonyms).toEqual([]);
      expect(result.data.collectionIds).toEqual([]);
      expect(result.data.status).toBe("active");
    }
  });

  it("allows duplicate word spellings because context may differ", () => {
    const first = vocabularyInputSchema.safeParse({
      word: "bank",
      meaning: "river edge",
    });
    const second = vocabularyInputSchema.safeParse({
      word: "bank",
      meaning: "financial institution",
    });
    expect(first.success && second.success).toBe(true);
  });

  it("validates collection names and defaults privacy", () => {
    const result = collectionInputSchema.safeParse({ name: "IELTS" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.visibility).toBe("private");
      expect(result.data.collectionType).toBe("vocabulary");
    }
    expect(collectionInputSchema.safeParse({ name: "" }).success).toBe(false);
  });

  it("validates profile avatar URLs", () => {
    expect(
      profileSchema.safeParse({
        name: "Ada",
        email: "ada@example.com",
        avatar: "https://example.com/avatar.png",
      }).success,
    ).toBe(true);
    expect(
      profileSchema.safeParse({
        name: "Ada",
        email: "ada@example.com",
        avatar: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });
});
