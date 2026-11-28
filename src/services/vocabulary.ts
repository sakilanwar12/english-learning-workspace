import { Types } from "mongoose";
import { AppError } from "@/lib/api";
import { recordDailyActivity } from "@/lib/stats";
import { normalizeWord } from "@/lib/utils";
import type { VocabularyInput } from "@/lib/validations/vocabulary";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { VocabularyWordModel } from "@/models/VocabularyWord";

type VocabularySource = {
  sourceType?: "manual" | "admin_import";
  sourceContentId?: Types.ObjectId | string;
};

type VocabularyPatch = Partial<
  Omit<VocabularyInput, "collectionIds"> & { collectionIds?: string[] }
>;

export async function createVocabulary(
  userId: string,
  input: VocabularyInput,
  source?: VocabularySource,
) {
  const userIdObj = new Types.ObjectId(userId);
  const word = await VocabularyWordModel.create({
    userId: userIdObj,
    word: input.word.trim(),
    normalizedWord: normalizeWord(input.word),
    meaning: input.meaning,
    pronunciation: input.pronunciation,
    partOfSpeech: input.partOfSpeech,
    synonyms: input.synonyms,
    antonyms: input.antonyms,
    examples: input.examples,
    personalNote: input.personalNote,
    tags: input.tags,
    status: input.status,
    sourceType: source?.sourceType || "manual",
    sourceContentId: source?.sourceContentId,
  });

  await Promise.all([
    ReviewScheduleModel.updateOne(
      { userId: userIdObj, vocabularyWordId: word._id },
      {
        $setOnInsert: {
          userId: userIdObj,
          vocabularyWordId: word._id,
          nextReviewAt: new Date(),
          intervalDays: 0,
          easeFactor: 2.5,
          repetitions: 0,
          reviewState: "new",
        },
      },
      { upsert: true },
    ),
    recordDailyActivity(userId, { wordsAdded: 1 }),
    input.collectionIds.length
      ? assignWordsToCollections(userId, word._id, input.collectionIds)
      : Promise.resolve(),
  ]);

  return word;
}

export async function createVocabularyMany(
  userId: string,
  inputs: VocabularyInput[],
  source?: VocabularySource,
) {
  if (!inputs.length) return [];
  const userIdObj = new Types.ObjectId(userId);

  const docs = inputs.map((input) => ({
    userId: userIdObj,
    word: input.word.trim(),
    normalizedWord: normalizeWord(input.word),
    meaning: input.meaning,
    pronunciation: input.pronunciation,
    partOfSpeech: input.partOfSpeech,
    synonyms: input.synonyms,
    antonyms: input.antonyms,
    examples: input.examples,
    personalNote: input.personalNote,
    tags: input.tags,
    status: "active" as const,
    sourceType: source?.sourceType || ("manual" as const),
    sourceContentId:
      source?.sourceContentId instanceof Types.ObjectId
        ? source.sourceContentId
        : source?.sourceContentId
          ? new Types.ObjectId(source.sourceContentId)
          : undefined,
  }));

  const words = await VocabularyWordModel.insertMany(docs, { ordered: true });
  await Promise.all([
    ReviewScheduleModel.insertMany(
      words.map((word) => ({
        userId: userIdObj,
        vocabularyWordId: word._id,
        nextReviewAt: new Date(),
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        reviewState: "new",
      })),
      { ordered: false },
    ),
    recordDailyActivity(userId, { wordsAdded: words.length }),
  ]);

  return words;
}

export async function updateVocabulary(
  userId: string,
  id: string,
  patch: VocabularyPatch,
) {
  const userIdObj = new Types.ObjectId(userId);
  const existing = await VocabularyWordModel.findOne({
    _id: id,
    userId: userIdObj,
  });
  if (!existing) {
    throw new AppError("VOCABULARY_NOT_FOUND", "That word could not be found.", 404);
  }

  const updates: Record<string, unknown> = {};
  for (const key of [
    "word",
    "meaning",
    "pronunciation",
    "partOfSpeech",
    "synonyms",
    "antonyms",
    "examples",
    "personalNote",
    "tags",
    "status",
  ] as const) {
    if (patch[key] !== undefined) updates[key] = patch[key];
  }
  if (patch.word !== undefined) updates.normalizedWord = normalizeWord(patch.word);

  const word = await VocabularyWordModel.findOneAndUpdate(
    { _id: id, userId: userIdObj },
    { $set: updates },
    { new: true, runValidators: true },
  );

  if (patch.collectionIds !== undefined) {
    await setWordCollections(userId, id, patch.collectionIds);
  }

  return word;
}

export async function setWordCollections(
  userId: string,
  wordId: string | Types.ObjectId,
  collectionIds: string[],
) {
  const userIdObj = new Types.ObjectId(userId);
  const uniqueIds = Array.from(new Set(collectionIds));
  const collections = uniqueIds.length
    ? await CollectionModel.find({
        _id: { $in: uniqueIds },
        userId: userIdObj,
      })
        .select("_id")
        .lean()
    : [];

  if (collections.length !== uniqueIds.length) {
    throw new AppError(
      "COLLECTION_NOT_FOUND",
      "One or more selected collections could not be found.",
      404,
    );
  }

  await CollectionItemModel.deleteMany({
    userId: userIdObj,
    itemType: "vocabulary",
    itemId: wordId,
  });

  if (collections.length) {
    await CollectionItemModel.insertMany(
      collections.map((collection, index) => ({
        collectionId: collection._id,
        userId: userIdObj,
        itemType: "vocabulary",
        itemId: new Types.ObjectId(wordId),
        sortOrder: index,
      })),
      { ordered: false },
    );
  }
}

export async function assignWordsToCollections(
  userId: string,
  wordId: Types.ObjectId,
  collectionIds: string[],
) {
  const uniqueIds = Array.from(new Set(collectionIds));
  if (!uniqueIds.length) return;
  const userIdObj = new Types.ObjectId(userId);

  const collections = await CollectionModel.find({
    _id: { $in: uniqueIds },
    userId: userIdObj,
  })
    .select("_id")
    .lean();

  if (collections.length !== uniqueIds.length) {
    throw new AppError(
      "COLLECTION_NOT_FOUND",
      "One or more selected collections could not be found.",
      404,
    );
  }

  await CollectionItemModel.bulkWrite(
    collections.map((collection) => ({
      updateOne: {
        filter: {
          collectionId: collection._id,
          itemType: "vocabulary",
          itemId: wordId,
        },
        update: {
          $setOnInsert: {
            collectionId: collection._id,
            userId: userIdObj,
            itemType: "vocabulary",
            itemId: wordId,
            sortOrder: 0,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}

export async function assignWordsToCollection(
  userId: string,
  collectionId: string,
  wordIds: string[],
) {
  const userIdObj = new Types.ObjectId(userId);
  const collection = await CollectionModel.findOne({
    _id: collectionId,
    userId: userIdObj,
  });
  if (!collection) {
    throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
  }
  if (collection.collectionType === "grammar") {
    throw new AppError(
      "INVALID_COLLECTION_TYPE",
      "This collection only accepts grammar notes.",
      400,
    );
  }

  const ownedWords = await VocabularyWordModel.find({
    _id: { $in: wordIds },
    userId: userIdObj,
    status: "active",
  })
    .select("_id")
    .lean();

  if (ownedWords.length) {
    await CollectionItemModel.bulkWrite(
      ownedWords.map((word) => ({
        updateOne: {
          filter: {
            collectionId: collection._id,
            itemType: "vocabulary",
            itemId: word._id,
          },
          update: {
            $setOnInsert: {
              collectionId: collection._id,
              userId: userIdObj,
              itemType: "vocabulary",
              itemId: word._id,
              sortOrder: 0,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  return ownedWords.length;
}

export async function deleteVocabulary(userId: string, id: string) {
  const userIdObj = new Types.ObjectId(userId);
  const result = await VocabularyWordModel.deleteOne({
    _id: id,
    userId: userIdObj,
  });
  if (!result.deletedCount) {
    throw new AppError("VOCABULARY_NOT_FOUND", "That word could not be found.", 404);
  }
  await Promise.all([
    ReviewScheduleModel.deleteMany({
      userId: userIdObj,
      vocabularyWordId: id,
    }),
    ReviewRecordModel.deleteMany({
      userId: userIdObj,
      vocabularyWordId: id,
    }),
    CollectionItemModel.deleteMany({
      userId: userIdObj,
      itemType: "vocabulary",
      itemId: id,
    }),
  ]);
}

export async function deleteVocabularyMany(userId: string, ids: string[]) {
  const userIdObj = new Types.ObjectId(userId);
  const result = await VocabularyWordModel.deleteMany({
    _id: { $in: ids },
    userId: userIdObj,
  });
  await Promise.all([
    ReviewScheduleModel.deleteMany({
      userId: userIdObj,
      vocabularyWordId: { $in: ids },
    }),
    ReviewRecordModel.deleteMany({
      userId: userIdObj,
      vocabularyWordId: { $in: ids },
    }),
    CollectionItemModel.deleteMany({
      userId: userIdObj,
      itemType: "vocabulary",
      itemId: { $in: ids },
    }),
  ]);
  return result.deletedCount;
}
