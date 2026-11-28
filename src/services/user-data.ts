import { Types } from "mongoose";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { ImportJobModel } from "@/models/ImportJob";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { SavedContentModel } from "@/models/SavedContent";
import { UserDailyStatsModel } from "@/models/UserDailyStats";
import { UserPreferenceModel } from "@/models/UserPreference";
import { UserModel } from "@/models/User";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function deleteUserAccountData(userId: string) {
  const userIdObj = new Types.ObjectId(userId);

  await Promise.all([
    CollectionItemModel.deleteMany({ userId: userIdObj }),
    SavedContentModel.deleteMany({ userId: userIdObj }),
    ReviewRecordModel.deleteMany({ userId: userIdObj }),
    ReviewScheduleModel.deleteMany({ userId: userIdObj }),
    VocabularyWordModel.deleteMany({ userId: userIdObj }),
    GrammarNoteModel.deleteMany({ userId: userIdObj }),
    GrammarCategoryModel.deleteMany({ userId: userIdObj }),
    CollectionModel.deleteMany({ userId: userIdObj }),
    ImportJobModel.deleteMany({ userId: userIdObj }),
    UserDailyStatsModel.deleteMany({ userId: userIdObj }),
    UserPreferenceModel.deleteMany({ userId: userIdObj }),
  ]);

  await UserModel.deleteOne({ _id: userIdObj });
}
