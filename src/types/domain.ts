export type VocabularyWord = {
  _id: string;
  word: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  synonyms: string[];
  antonyms: string[];
  examples: string[];
  personalNote: string;
  tags: string[];
  status: "active" | "archived";
  sourceType: "manual" | "admin_import";
  sourceContentId?: string;
  createdAt: string;
  updatedAt: string;
  collectionIds?: string[];
};

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

export type GrammarCategory = {
  _id: string;
  name: string;
  slug: string;
  isDefault: boolean;
  noteCount: number;
};

export type GrammarNote = {
  _id: string;
  title: string;
  categoryId: { _id: string; name: string; slug: string } | string;
  content: { type: "doc"; content?: unknown[] };
  personalSummary: string;
  examples: string[];
  commonMistakes: string[];
  tags: string[];
  status: "active" | "archived";
  sourceType: "manual" | "admin_import";
  createdAt: string;
  updatedAt: string;
};

export type CollectionSummary = {
  _id: string;
  name: string;
  description: string;
  icon: string;
  collectionType: "vocabulary" | "grammar" | "mixed";
  visibility: "private" | "public";
  itemCount: number;
  vocabularyCount: number;
  grammarCount: number;
  createdAt: string;
  updatedAt: string;
};

export type CollectionDetail = {
  collection: Omit<CollectionSummary, "itemCount" | "vocabularyCount" | "grammarCount">;
  items: Array<{
    id: string;
    itemType: "vocabulary" | "grammar";
    itemId: string;
    sortOrder: number;
    data:
      | {
          _id: string;
          word: string;
          meaning: string;
          pronunciation: string;
          partOfSpeech: string;
          tags: string[];
          personalNote: string;
          updatedAt: string;
        }
      | {
          _id: string;
          title: string;
          personalSummary: string;
          tags: string[];
          updatedAt: string;
        }
      | null;
  }>;
};

export type LearningContentSummary = {
  _id: string;
  title: string;
  slug: string;
  contentType: "vocabulary" | "grammar";
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  tags: string[];
  status: "draft" | "published";
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  saved?: boolean;
  itemCount?: number;
};

export type LearningContentItem = {
  _id: string;
  word: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  synonyms: string[];
  antonyms: string[];
  examples: string[];
  tags: string[];
  sortOrder: number;
};

export type LearningContentDetail = LearningContentSummary & {
  content?: { type: "doc"; content?: unknown[] };
  items: LearningContentItem[];
  saved: boolean;
};

export type DashboardData = {
  stats: { vocabulary: number; grammar: number; due: number; reviewed: number };
  recentWords: Array<{
    _id: string;
    word: string;
    meaning: string;
    partOfSpeech: string;
    createdAt: string;
  }>;
  recentNotes: Array<{
    _id: string;
    title: string;
    personalSummary: string;
    updatedAt: string;
    categoryId: { name: string } | string;
  }>;
  recentSaved: LearningContentSummary[];
  dueWords: Array<{
    _id: string;
    word: string;
    meaning: string;
    pronunciation: string;
    partOfSpeech: string;
  }>;
  collections: CollectionSummary[];
  suggested: LearningContentSummary[];
  preferences: { dailyReviewGoal: number };
};

export type ProgressData = {
  totals: {
    vocabulary: number;
    grammar: number;
    reviewed: number;
    due: number;
    reviewedToday: number;
  };
  accuracy: number;
  dailyReviewGoal: number;
  streak: number;
  bestStreak: number;
  weekly: Array<{
    dateKey: string;
    label: string;
    fullLabel: string;
    words: number;
    grammar: number;
    reviews: number;
    total: number;
    isToday: boolean;
  }>;
  last30: Array<{
    dateKey: string;
    label: string;
    words: number;
    grammar: number;
    reviews: number;
  }>;
  weeklyActivity: number;
};

export type RevisionCard = {
  scheduleId: string;
  nextReviewAt: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  reviewState: string;
  word: {
    id: string;
    word: string;
    meaning: string;
    pronunciation: string;
    partOfSpeech: string;
    examples: string[];
    synonyms: string[];
    antonyms: string[];
    personalNote: string;
    tags: string[];
  };
};

export type RevisionData = {
  cards: RevisionCard[];
  meta: { dueTotal: number; reviewedToday: number; dailyReviewGoal: number };
};

export type ReviewHistoryRecord = {
  _id: string;
  rating: "again" | "hard" | "good" | "easy";
  reviewedAt: string;
  previousInterval: number;
  nextInterval: number;
  vocabularyWordId: { _id: string; word: string; meaning: string } | string;
};

export type ReviewHistory = {
  records: ReviewHistoryRecord[];
  summary: { total: number; correct: number; accuracy: number };
};

export type ImportJob = {
  _id: string;
  fileName: string;
  format: "csv" | "xlsx";
  status: "completed" | "partial" | "failed";
  totalRows: number;
  importedRows: number;
  invalidRows: number;
  errors: string[];
  createdAt: string;
};

export type ImportParseResult = {
  fileName: string;
  format: "csv" | "xlsx";
  headers: string[];
  rows: string[][];
  totalRows: number;
  truncated: boolean;
};

export type Preferences = {
  theme: "system" | "light" | "dark";
  dailyReviewGoal: number;
  interests: string[];
  defaultVocabularyView: "list" | "spreadsheet";
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  avatar: string;
  status: "active" | "disabled";
  createdAt: string;
};

export type AdminOverview = {
  stats: {
    totalUsers: number;
    activeUsers: number;
    adminUsers: number;
    totalContent: number;
    publishedContent: number;
    draftContent: number;
    vocabularyItems: number;
    savedCount: number;
    reviewCount: number;
  };
  recentUsers: Array<{
    _id: string;
    name: string;
    email: string;
    role: "user" | "admin";
    status: "active" | "disabled";
    createdAt: string;
    avatar?: string;
  }>;
  recentContent: Array<{
    _id: string;
    title: string;
    category: string;
    contentType: "vocabulary" | "grammar";
    status: "draft" | "published";
    difficulty: string;
    updatedAt: string;
  }>;
  topSaved: Array<{
    _id: string;
    saves: number;
    content: Array<{ title: string; category: string; contentType: string }>;
  }>;
  weekly: {
    users: Array<{ _id: string; count: number }>;
    content: Array<{ _id: string; count: number }>;
  };
};

export type AdminContentFormValues = {
  title: string;
  description: string;
  contentType: "vocabulary" | "grammar";
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  tags: string;
  status: "draft" | "published";
  items: Array<{
    word: string;
    meaning: string;
    pronunciation: string;
    partOfSpeech: string;
    synonyms: string;
    antonyms: string;
    examples: string;
  }>;
};
