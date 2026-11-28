import { Types } from "mongoose";
import {
  DEFAULT_COLLECTIONS,
  DEFAULT_GRAMMAR_CATEGORIES,
} from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { CollectionModel } from "@/models/Collection";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { UserPreferenceModel } from "@/models/UserPreference";

export async function bootstrapUser(userId: string) {
  const objectId = new Types.ObjectId(userId);

  await Promise.all([
    UserPreferenceModel.updateOne(
      { userId: objectId },
      {
        $setOnInsert: {
          userId: objectId,
          theme: "system",
          dailyReviewGoal: 10,
          interests: [],
          defaultVocabularyView: "list",
        },
      },
      { upsert: true },
    ),
    GrammarCategoryModel.insertMany(
      DEFAULT_GRAMMAR_CATEGORIES.map((name) => ({
        userId: objectId,
        name,
        slug: slugify(name),
        isDefault: true,
      })),
      { ordered: false },
    ).catch((error: unknown) => {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: number }).code === 11000
      ) {
        return;
      }
      throw error;
    }),
    CollectionModel.insertMany(
      DEFAULT_COLLECTIONS.map((collection) => ({
        userId: objectId,
        name: collection.name,
        description: "",
        icon: collection.icon,
        collectionType: collection.collectionType,
        visibility: "private",
      })),
    ),
  ]);
}
