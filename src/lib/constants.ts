export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Lingua";

export const APP_TAGLINE = "Learn it. Save it. Organize it. Remember it.";

export const DEFAULT_GRAMMAR_CATEGORIES = [
  "Tense",
  "Article",
  "Preposition",
  "Voice",
  "Narration",
  "Conditional Sentence",
  "Subject-Verb Agreement",
  "Right Form of Verbs",
  "Others",
];

export const DEFAULT_COLLECTIONS = [
  { name: "My Daily Words", icon: "BookOpen", collectionType: "vocabulary" },
  { name: "IELTS Vocabulary", icon: "GraduationCap", collectionType: "vocabulary" },
  { name: "Newspaper Words", icon: "Newspaper", collectionType: "vocabulary" },
  { name: "Difficult Words", icon: "Flame", collectionType: "vocabulary" },
];

export const INTEREST_OPTIONS = [
  "Daily conversation",
  "IELTS",
  "Academic writing",
  "Business English",
  "Newspaper reading",
  "Idioms & phrases",
  "Grammar foundations",
];

export const CONTENT_CATEGORIES = [
  "Daily Vocabulary",
  "Common English Words",
  "IELTS Vocabulary",
  "Phrasal Verbs",
  "Idioms",
  "Grammar Rules",
  "Common Mistakes",
  "Spoken English Expressions",
];

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;

export const PARTS_OF_SPEECH = [
  "Noun",
  "Verb",
  "Adjective",
  "Adverb",
  "Pronoun",
  "Preposition",
  "Conjunction",
  "Interjection",
  "Phrase",
  "Idiom",
  "Phrasal verb",
  "Other",
];

export const REVIEW_RATINGS = [
  { value: "again", label: "Again", hint: "No recall" },
  { value: "hard", label: "Hard", hint: "With effort" },
  { value: "good", label: "Good", hint: "Remembered" },
  { value: "easy", label: "Easy", hint: "Instant" },
] as const;

export const COLLECTION_TYPES = [
  { value: "vocabulary", label: "Vocabulary" },
  { value: "grammar", label: "Grammar" },
  { value: "mixed", label: "Mixed" },
] as const;

export const COLLECTION_ICONS = [
  "BookOpen",
  "GraduationCap",
  "Newspaper",
  "Flame",
  "Briefcase",
  "Globe2",
  "Sparkles",
  "Layers",
  "Bookmark",
  "Brain",
];

export const PAGE_SIZE = 20;
