/**
 * Development seed.
 *
 * Creates two accounts (admin + demo learner), published learning content and,
 * with SEED_DEMO_DATA=true (default), a small private demo library.
 *
 * Run: npm run seed
 * Never run this against a production database.
 */
import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { format, subDays } from "date-fns";
import { connectDB } from "@/lib/mongodb";
import { bootstrapUser } from "@/lib/user-bootstrap";
import {
  DEFAULT_GRAMMAR_CATEGORIES,
  DEFAULT_COLLECTIONS,
} from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { SavedContentModel } from "@/models/SavedContent";
import { UserModel } from "@/models/User";
import { UserDailyStatsModel } from "@/models/UserDailyStats";
import { VocabularyWordModel } from "@/models/VocabularyWord";

type DocNode = Record<string, unknown>;

const text = (value: string): DocNode => ({ type: "text", text: value });
const paragraph = (value: string): DocNode => ({
  type: "paragraph",
  content: [text(value)],
});
const heading = (level: 1 | 2 | 3, value: string): DocNode => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});
const bulletList = (items: string[]): DocNode => ({
  type: "bulletList",
  content: items.map((item) => ({
    type: "listItem",
    content: [paragraph(item)],
  })),
});
const blockquote = (value: string): DocNode => ({
  type: "blockquote",
  content: [paragraph(value)],
});
const doc = (...content: DocNode[]): DocNode => ({ type: "doc", content });

type SeedWord = {
  word: string;
  meaning: string;
  pronunciation?: string;
  partOfSpeech: string;
  synonyms?: string[];
  antonyms?: string[];
  examples?: string[];
  tags?: string[];
};

type SeedContent = {
  slug: string;
  title: string;
  description: string;
  contentType: "vocabulary" | "grammar";
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  tags: string[];
  status: "draft" | "published";
  content?: DocNode;
  items?: SeedWord[];
};

const seedContents: SeedContent[] = [
  {
    slug: "everyday-english-essentials",
    title: "Everyday English Essentials",
    description:
      "Twelve high-frequency words that make everyday conversation and reading feel more precise.",
    contentType: "vocabulary",
    difficulty: "beginner",
    category: "Daily Vocabulary",
    tags: ["daily", "conversation", "core"],
    status: "published",
    items: [
      {
        word: "abundant",
        meaning: "existing in large quantities; more than enough",
        pronunciation: "/əˈbʌn.dənt/",
        partOfSpeech: "Adjective",
        synonyms: ["plentiful", "ample"],
        antonyms: ["scarce", "limited"],
        examples: [
          "The garden produced an abundant harvest this year.",
          "There is abundant evidence to support the claim.",
        ],
        tags: ["quantity", "academic"],
      },
      {
        word: "candid",
        meaning: "honest and direct, even about difficult things",
        pronunciation: "/ˈkæn.dɪd/",
        partOfSpeech: "Adjective",
        synonyms: ["frank", "honest"],
        antonyms: ["evasive", "guarded"],
        examples: ["She gave a candid account of what went wrong."],
        tags: ["communication", "character"],
      },
      {
        word: "dwell",
        meaning: "to live in a place; to keep thinking or talking about something",
        pronunciation: "/dwel/",
        partOfSpeech: "Verb",
        synonyms: ["reside", "linger"],
        examples: [
          "They dwell in a quiet village near the coast.",
          "Try not to dwell on mistakes you cannot change.",
        ],
        tags: ["daily", "phrasal"],
      },
      {
        word: "frugal",
        meaning: "careful with money and resources; simple and not wasteful",
        pronunciation: "/ˈfruː.ɡəl/",
        partOfSpeech: "Adjective",
        synonyms: ["thrifty", "economical"],
        antonyms: ["extravagant", "wasteful"],
        examples: ["A frugal lifestyle helped them save for a home."],
        tags: ["money", "daily"],
      },
      {
        word: "genuine",
        meaning: "real and exactly what it appears to be; sincere",
        pronunciation: "/ˈdʒen.ju.ɪn/",
        partOfSpeech: "Adjective",
        synonyms: ["authentic", "sincere"],
        antonyms: ["fake", "insincere"],
        examples: [
          "He showed genuine interest in her work.",
          "The bag is made of genuine leather.",
        ],
        tags: ["daily", "character"],
      },
      {
        word: "hesitate",
        meaning: "to pause before doing something, often because of doubt",
        pronunciation: "/ˈhez.ɪ.teɪt/",
        partOfSpeech: "Verb",
        synonyms: ["pause", "waver"],
        antonyms: ["proceed", "decide"],
        examples: ["Do not hesitate to ask if you need help."],
        tags: ["daily", "action"],
      },
      {
        word: "inevitable",
        meaning: "certain to happen and impossible to avoid",
        pronunciation: "/ɪˈnev.ɪ.tə.bəl/",
        partOfSpeech: "Adjective",
        synonyms: ["unavoidable", "certain"],
        antonyms: ["avoidable", "uncertain"],
        examples: ["Change is inevitable in any growing team."],
        tags: ["academic", "daily"],
      },
      {
        word: "modest",
        meaning: "not large; not boastful about your abilities or achievements",
        pronunciation: "/ˈmɒd.ɪst/",
        partOfSpeech: "Adjective",
        synonyms: ["humble", "moderate"],
        antonyms: ["arrogant", "boastful"],
        examples: [
          "She is remarkably modest about her success.",
          "The project began with a modest budget.",
        ],
        tags: ["character", "quantity"],
      },
      {
        word: "notion",
        meaning: "an idea or belief, sometimes one that is not accurate",
        pronunciation: "/ˈnəʊ.ʃən/",
        partOfSpeech: "Noun",
        synonyms: ["idea", "concept"],
        examples: ["He rejected the notion that success requires luck."],
        tags: ["academic", "thinking"],
      },
      {
        word: "reluctant",
        meaning: "unwilling and hesitant to do something",
        pronunciation: "/rɪˈlʌk.tənt/",
        partOfSpeech: "Adjective",
        synonyms: ["unwilling", "hesitant"],
        antonyms: ["eager", "willing"],
        examples: ["She was reluctant to share the news too early."],
        tags: ["character", "daily"],
      },
      {
        word: "subtle",
        meaning: "not obvious; delicate and difficult to notice",
        pronunciation: "/ˈsʌt.əl/",
        partOfSpeech: "Adjective",
        synonyms: ["delicate", "understated"],
        antonyms: ["obvious", "blatant"],
        examples: ["There was a subtle change in his tone."],
        tags: ["description", "academic"],
      },
      {
        word: "versatile",
        meaning: "able to be used for many different purposes or roles",
        pronunciation: "/ˈvɜː.sə.taɪl/",
        partOfSpeech: "Adjective",
        synonyms: ["adaptable", "flexible"],
        antonyms: ["limited", "inflexible"],
        examples: ["It is a versatile tool for both writing and design."],
        tags: ["description", "work"],
      },
    ],
  },
  {
    slug: "ielts-academic-power-words",
    title: "IELTS Academic Power Words",
    description:
      "Precise academic vocabulary for IELTS Writing Task 2 and university-level reading.",
    contentType: "vocabulary",
    difficulty: "advanced",
    category: "IELTS Vocabulary",
    tags: ["ielts", "academic", "writing"],
    status: "published",
    items: [
      {
        word: "advocate",
        meaning: "to publicly support or recommend a cause or policy",
        pronunciation: "/ˈæd.və.keɪt/",
        partOfSpeech: "Verb",
        synonyms: ["champion", "endorse"],
        antonyms: ["oppose", "discourage"],
        examples: [
          "Many educators advocate a more practical curriculum.",
          "She is a strong advocate of equal access to education.",
        ],
        tags: ["ielts", "politics"],
      },
      {
        word: "coherent",
        meaning: "logical, clear and well organized",
        pronunciation: "/kəʊˈhɪə.rənt/",
        partOfSpeech: "Adjective",
        synonyms: ["logical", "consistent"],
        antonyms: ["confused", "incoherent"],
        examples: ["A coherent argument needs evidence at every step."],
        tags: ["ielts", "writing"],
      },
      {
        word: "detrimental",
        meaning: "causing harm or damage",
        pronunciation: "/ˌdet.rɪˈmen.təl/",
        partOfSpeech: "Adjective",
        synonyms: ["harmful", "damaging"],
        antonyms: ["beneficial", "helpful"],
        examples: ["Excessive screen time can be detrimental to sleep."],
        tags: ["ielts", "academic"],
      },
      {
        word: "empirical",
        meaning: "based on observation or experiment rather than theory",
        pronunciation: "/ɪmˈpɪr.ɪ.kəl/",
        partOfSpeech: "Adjective",
        synonyms: ["observed", "experimental"],
        antonyms: ["theoretical", "speculative"],
        examples: ["The claim is supported by empirical evidence."],
        tags: ["ielts", "research"],
      },
      {
        word: "feasible",
        meaning: "possible and practical to do",
        pronunciation: "/ˈfiː.zə.bəl/",
        partOfSpeech: "Adjective",
        synonyms: ["viable", "practical"],
        antonyms: ["impossible", "impractical"],
        examples: ["The plan is ambitious but technically feasible."],
        tags: ["ielts", "planning"],
      },
      {
        word: "implications",
        meaning: "possible effects or consequences of an action or decision",
        pronunciation: "/ˌɪm.plɪˈkeɪ.ʃənz/",
        partOfSpeech: "Noun",
        synonyms: ["consequences", "effects"],
        examples: ["The policy has serious implications for small businesses."],
        tags: ["ielts", "academic"],
      },
      {
        word: "inherent",
        meaning: "existing as a natural and permanent part of something",
        pronunciation: "/ɪnˈher.ənt/",
        partOfSpeech: "Adjective",
        synonyms: ["intrinsic", "built-in"],
        antonyms: ["external", "acquired"],
        examples: ["There are inherent risks in any new venture."],
        tags: ["ielts", "academic"],
      },
      {
        word: "mitigate",
        meaning: "to make something less severe or harmful",
        pronunciation: "/ˈmɪt.ɪ.ɡeɪt/",
        partOfSpeech: "Verb",
        synonyms: ["reduce", "alleviate"],
        antonyms: ["worsen", "intensify"],
        examples: ["Planting trees can mitigate the effects of urban heat."],
        tags: ["ielts", "environment"],
      },
      {
        word: "prevalent",
        meaning: "common or widespread in a particular place or time",
        pronunciation: "/ˈprev.əl.ənt/",
        partOfSpeech: "Adjective",
        synonyms: ["widespread", "common"],
        antonyms: ["rare", "uncommon"],
        examples: ["Remote work is increasingly prevalent in tech companies."],
        tags: ["ielts", "society"],
      },
      {
        word: "substantiate",
        meaning: "to provide evidence to support a statement or claim",
        pronunciation: "/səbˈstæn.ʃi.eɪt/",
        partOfSpeech: "Verb",
        synonyms: ["prove", "corroborate"],
        antonyms: ["disprove", "refute"],
        examples: ["The report failed to substantiate its central claim."],
        tags: ["ielts", "writing"],
      },
    ],
  },
  {
    slug: "phrasal-verbs-everyday-life",
    title: "Phrasal Verbs for Everyday Life",
    description:
      "Ten natural phrasal verbs for conversations, plans, work and relationships.",
    contentType: "vocabulary",
    difficulty: "intermediate",
    category: "Phrasal Verbs",
    tags: ["phrasal verbs", "speaking", "daily"],
    status: "published",
    items: [
      {
        word: "bring up",
        meaning: "to mention a topic or raise a child",
        pronunciation: "/brɪŋ ʌp/",
        partOfSpeech: "Phrasal verb",
        examples: [
          "She brought up an important point in the meeting.",
          "They brought up three children in a small town.",
        ],
        tags: ["conversation", "family"],
      },
      {
        word: "figure out",
        meaning: "to understand or solve something after thinking",
        pronunciation: "/ˈfɪɡ.ər aʊt/",
        partOfSpeech: "Phrasal verb",
        examples: ["We finally figured out why the report was late."],
        tags: ["problem solving", "daily"],
      },
      {
        word: "get along",
        meaning: "to have a friendly relationship with someone",
        pronunciation: "/ɡet əˈlɒŋ/",
        partOfSpeech: "Phrasal verb",
        examples: ["The new teammates get along surprisingly well."],
        tags: ["relationships", "daily"],
      },
      {
        word: "give up",
        meaning: "to stop trying or stop doing something",
        pronunciation: "/ɡɪv ʌp/",
        partOfSpeech: "Phrasal verb",
        examples: ["Do not give up before you have tried a different approach."],
        tags: ["motivation", "daily"],
      },
      {
        word: "look forward to",
        meaning: "to feel excited about something that will happen",
        pronunciation: "/lʊk ˈfɔː.wəd tuː/",
        partOfSpeech: "Phrasal verb",
        examples: ["I look forward to hearing your feedback."],
        tags: ["communication", "work"],
      },
      {
        word: "put off",
        meaning: "to delay something to a later time",
        pronunciation: "/pʊt ɒf/",
        partOfSpeech: "Phrasal verb",
        examples: ["They put off the decision until the numbers were ready."],
        tags: ["time", "work"],
      },
      {
        word: "run out of",
        meaning: "to use all of something so that none remains",
        pronunciation: "/rʌn aʊt əv/",
        partOfSpeech: "Phrasal verb",
        examples: ["We ran out of time before finishing the final section."],
        tags: ["quantity", "daily"],
      },
      {
        word: "sort out",
        meaning: "to organize or resolve a problem",
        pronunciation: "/sɔːt aʊt/",
        partOfSpeech: "Phrasal verb",
        examples: ["Can you sort out the payment issue with the supplier?"],
        tags: ["problem solving", "work"],
      },
      {
        word: "take on",
        meaning: "to accept responsibility or begin to employ someone",
        pronunciation: "/teɪk ɒn/",
        partOfSpeech: "Phrasal verb",
        examples: [
          "She took on a challenging new project.",
          "The company is taking on two designers.",
        ],
        tags: ["work", "responsibility"],
      },
      {
        word: "turn down",
        meaning: "to reject an offer or reduce the volume",
        pronunciation: "/tɜːn daʊn/",
        partOfSpeech: "Phrasal verb",
        examples: [
          "He turned down the job because the commute was too long.",
          "Could you turn down the music a little?",
        ],
        tags: ["decisions", "daily"],
      },
    ],
  },
  {
    slug: "idioms-worth-knowing",
    title: "Idioms Worth Knowing",
    description:
      "Everyday idioms with clear meanings and natural examples — useful for speaking and listening.",
    contentType: "vocabulary",
    difficulty: "intermediate",
    category: "Idioms",
    tags: ["idioms", "speaking", "fluency"],
    status: "published",
    items: [
      {
        word: "a blessing in disguise",
        meaning: "something that seems bad at first but turns out to be good",
        partOfSpeech: "Idiom",
        examples: ["Losing that job was a blessing in disguise; it led to a better one."],
        tags: ["idioms", "attitude"],
      },
      {
        word: "bite the bullet",
        meaning: "to accept something difficult and do it anyway",
        partOfSpeech: "Idiom",
        examples: ["I bit the bullet and started the difficult conversation."],
        tags: ["idioms", "courage"],
      },
      {
        word: "break the ice",
        meaning: "to make people feel more relaxed at the beginning of a meeting",
        partOfSpeech: "Idiom",
        examples: ["A simple question helped break the ice with the new team."],
        tags: ["idioms", "social"],
      },
      {
        word: "get the hang of it",
        meaning: "to learn how to do something with practice",
        partOfSpeech: "Idiom",
        examples: ["The software felt strange, but I soon got the hang of it."],
        tags: ["idioms", "learning"],
      },
      {
        word: "in the long run",
        meaning: "over a long period of time, rather than immediately",
        partOfSpeech: "Idiom",
        examples: ["Learning the fundamentals pays off in the long run."],
        tags: ["idioms", "time"],
      },
      {
        word: "on the same page",
        meaning: "having the same understanding of a situation or plan",
        partOfSpeech: "Idiom",
        examples: ["Let us make sure the whole team is on the same page."],
        tags: ["idioms", "work"],
      },
      {
        word: "under the weather",
        meaning: "feeling slightly ill",
        partOfSpeech: "Idiom",
        examples: ["She is a little under the weather, so she is working from home."],
        tags: ["idioms", "health"],
      },
      {
        word: "the ball is in your court",
        meaning: "it is your turn to take action or make a decision",
        partOfSpeech: "Idiom",
        examples: ["We sent the proposal; now the ball is in their court."],
        tags: ["idioms", "decisions"],
      },
    ],
  },
  {
    slug: "present-perfect-made-simple",
    title: "Present Perfect Made Simple",
    description:
      "A practical guide to form, meaning and the time expressions that make the present perfect feel natural.",
    contentType: "grammar",
    difficulty: "intermediate",
    category: "Grammar Rules",
    tags: ["tenses", "present perfect", "grammar"],
    status: "published",
    content: doc(
      heading(2, "What the present perfect actually does"),
      paragraph(
        "The present perfect connects a past action to the present. We use it when the result or experience matters now, not simply when the action happened.",
      ),
      heading(3, "Form"),
      bulletList([
        "Positive: subject + have/has + past participle",
        "Negative: subject + have/has + not + past participle",
        "Question: have/has + subject + past participle",
      ]),
      paragraph("Examples: I have finished the report. She has never visited Lisbon."),
      heading(3, "Four common uses"),
      bulletList([
        "Life experience: I have read that novel twice.",
        "A result that matters now: He has lost his keys, so he cannot drive.",
        "An unfinished time period: We have made good progress this week.",
        "Recent news: The team has announced a new release date.",
      ]),
      heading(3, "Time expressions"),
      paragraph(
        "Use the present perfect with for, since, ever, never, already, yet, just, recently, so far and this week.",
      ),
      blockquote(
        "Use the past simple when the finished time is stated: I finished the report yesterday.",
      ),
      heading(3, "Common mistakes"),
      bulletList([
        "Incorrect: I have seen him yesterday. Correct: I saw him yesterday.",
        "Incorrect: She has finished it last week. Correct: She finished it last week.",
        "Remember: the present perfect never takes a finished time expression.",
      ]),
    ),
  },
  {
    slug: "common-article-mistakes",
    title: "Common Article Mistakes",
    description:
      "Fix the small article errors that make otherwise strong English sound unnatural.",
    contentType: "grammar",
    difficulty: "beginner",
    category: "Common Mistakes",
    tags: ["articles", "grammar", "accuracy"],
    status: "published",
    content: doc(
      heading(2, "A, an, the — or nothing at all?"),
      paragraph(
        "Articles are small words with a large effect. The best way to improve is to notice whether a noun is singular, countable, specific and already known.",
      ),
      heading(3, "A / an"),
      bulletList([
        "Use a or an for one non-specific countable noun: a book, an honest answer.",
        "Use a before a consonant sound and an before a vowel sound.",
        "Do not use a or an with plural or uncountable nouns: books, information.",
      ]),
      heading(3, "The"),
      bulletList([
        "Use the when both speaker and listener know which thing is meant: the report on my desk.",
        "Use the for unique things and superlatives: the sun, the best option.",
        "Use the with a specific group: the students in this class.",
      ]),
      heading(3, "No article"),
      bulletList([
        "General plurals: Books are expensive.",
        "Uncountable nouns in general: Information is valuable.",
        "Most countries, languages and meals: Japan, English, breakfast.",
      ]),
      heading(3, "Common mistakes"),
      bulletList([
        "Incorrect: I need an advice. Correct: I need some advice.",
        "Incorrect: She is best student in class. Correct: She is the best student in the class.",
        "Incorrect: I went to the school yesterday (unless you mean a specific building). Correct: I went to school yesterday.",
      ]),
      blockquote(
        "When you edit your writing, read each noun phrase aloud and ask: is this one specific thing, one non-specific thing, or a general idea?",
      ),
    ),
  },
];

const personalWords: Array<SeedWord & { collection: string; note: string }> = [
  {
    word: "resilient",
    meaning: "able to recover quickly from difficulty",
    pronunciation: "/rɪˈzɪl.i.ənt/",
    partOfSpeech: "Adjective",
    synonyms: ["tough", "adaptable"],
    antonyms: ["fragile"],
    examples: ["Children are often more resilient than adults expect."],
    tags: ["character", "daily"],
    collection: "Difficult Words",
    note: "Think of a spring returning to its shape.",
  },
  {
    word: "meticulous",
    meaning: "showing great attention to small details",
    pronunciation: "/məˈtɪk.jə.ləs/",
    partOfSpeech: "Adjective",
    synonyms: ["careful", "thorough"],
    antonyms: ["careless", "sloppy"],
    examples: ["She kept meticulous notes during the experiment."],
    tags: ["character", "work"],
    collection: "Difficult Words",
    note: "Stronger than just 'careful' — almost obsessive precision.",
  },
  {
    word: "conundrum",
    meaning: "a confusing problem with no obvious solution",
    pronunciation: "/kəˈnʌn.drəm/",
    partOfSpeech: "Noun",
    examples: ["Choosing between speed and quality is a familiar conundrum."],
    tags: ["problems", "academic"],
    collection: "IELTS Vocabulary",
    note: "Useful in essays when describing a dilemma.",
  },
  {
    word: "ubiquitous",
    meaning: "present or found everywhere",
    pronunciation: "/juːˈbɪk.wɪ.təs/",
    partOfSpeech: "Adjective",
    synonyms: ["omnipresent", "widespread"],
    antonyms: ["rare"],
    examples: ["Smartphones have become ubiquitous in modern life."],
    tags: ["academic", "technology"],
    collection: "IELTS Vocabulary",
    note: "Great for technology and society essays.",
  },
  {
    word: "compelling",
    meaning: "very convincing or able to hold attention",
    pronunciation: "/kəmˈpel.ɪŋ/",
    partOfSpeech: "Adjective",
    synonyms: ["persuasive", "gripping"],
    examples: ["The report makes a compelling case for change."],
    tags: ["writing", "argument"],
    collection: "My Daily Words",
    note: "Use for arguments and stories.",
  },
  {
    word: "nuance",
    meaning: "a small difference in meaning, feeling or appearance",
    pronunciation: "/ˈnjuː.ɑːns/",
    partOfSpeech: "Noun",
    examples: ["The translation loses some of the nuance of the original."],
    tags: ["language", "academic"],
    collection: "My Daily Words",
    note: "The reason two synonyms are never perfectly identical.",
  },
];

async function ensureUser(
  name: string,
  email: string,
  password: string,
  role: "user" | "admin",
) {
  const existing = await UserModel.findOne({ email }).select("+passwordHash");
  const passwordHash = await bcrypt.hash(password, 12);
  let user;
  if (existing) {
    existing.name = name;
    existing.role = role;
    existing.status = "active";
    existing.passwordHash = passwordHash;
    await existing.save();
    user = existing;
  } else {
    user = await UserModel.create({
      name,
      email,
      role,
      status: "active",
      passwordHash,
    });
  }

  const collectionCount = await CollectionModel.countDocuments({ userId: user._id });
  if (collectionCount === 0) {
    await bootstrapUser(String(user._id));
  } else {
    // Make sure defaults that predate a seed run still exist.
    for (const collection of DEFAULT_COLLECTIONS) {
      await CollectionModel.updateOne(
        { userId: user._id, name: collection.name },
        {
          $setOnInsert: {
            userId: user._id,
            description: "",
            icon: collection.icon,
            collectionType: collection.collectionType,
            visibility: "private",
          },
        },
        { upsert: true },
      );
    }
    for (const category of DEFAULT_GRAMMAR_CATEGORIES) {
      await GrammarCategoryModel.updateOne(
        { userId: user._id, slug: slugify(category) },
        {
          $setOnInsert: {
            userId: user._id,
            name: category,
            slug: slugify(category),
            isDefault: true,
          },
        },
        { upsert: true },
      );
    }
  }

  return user;
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed a production environment.");
  }

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@qvocab.local").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const learnerEmail = (process.env.SEED_USER_EMAIL || "learner@qvocab.local").toLowerCase();
  const learnerPassword = process.env.SEED_USER_PASSWORD || "Learner@12345";

  console.log("Connecting to MongoDB...");
  await connectDB();

  const admin = await ensureUser("QVocab Admin", adminEmail, adminPassword, "admin");
  const learner = await ensureUser("Demo Learner", learnerEmail, learnerPassword, "user");
  console.log(`Admin:   ${adminEmail}`);
  console.log(`Learner: ${learnerEmail}`);

  const contentIds: Record<string, Types.ObjectId> = {};

  for (const seed of seedContents) {
    let content = await LearningContentModel.findOne({ slug: seed.slug });
    if (!content) {
      content = await LearningContentModel.create({
        adminId: admin._id,
        slug: seed.slug,
        title: seed.title,
        description: seed.description,
        contentType: seed.contentType,
        difficulty: seed.difficulty,
        category: seed.category,
        tags: seed.tags,
        status: seed.status,
        content: seed.content,
        publishedAt: seed.status === "published" ? new Date() : undefined,
      });
    } else {
      content.set({
        adminId: admin._id,
        title: seed.title,
        description: seed.description,
        contentType: seed.contentType,
        difficulty: seed.difficulty,
        category: seed.category,
        tags: seed.tags,
        status: seed.status,
        content: seed.content,
        publishedAt:
          seed.status === "published" ? content.publishedAt || new Date() : undefined,
      });
      await content.save();
    }
    contentIds[seed.slug] = content._id as Types.ObjectId;

    await LearningContentItemModel.deleteMany({ contentId: content._id });
    if (seed.items?.length) {
      await LearningContentItemModel.insertMany(
        seed.items.map((item, index) => ({
          contentId: content._id,
          ...item,
          synonyms: item.synonyms || [],
          antonyms: item.antonyms || [],
          examples: item.examples || [],
          tags: item.tags || [],
          sortOrder: index,
        })),
        { ordered: true },
      );
    }
    console.log(`Content: ${seed.title} (${seed.items?.length || 0} items)`);
  }

  if (process.env.SEED_DEMO_DATA === "false") {
    console.log("Skipping demo learner library (SEED_DEMO_DATA=false).");
  } else {
    const existingWords = await VocabularyWordModel.countDocuments({
      userId: learner._id,
    });
    let learnerWords = await VocabularyWordModel.find({ userId: learner._id })
      .sort({ createdAt: 1 })
      .limit(6)
      .lean();

    if (existingWords === 0) {
      for (const [index, seed] of personalWords.entries()) {
        const collection = await CollectionModel.findOne({
          userId: learner._id,
          name: seed.collection,
        });
        const word = await VocabularyWordModel.create({
          userId: learner._id,
          word: seed.word,
          normalizedWord: seed.word.toLowerCase(),
          meaning: seed.meaning,
          pronunciation: seed.pronunciation,
          partOfSpeech: seed.partOfSpeech,
          synonyms: seed.synonyms || [],
          antonyms: seed.antonyms || [],
          examples: seed.examples || [],
          personalNote: seed.note,
          tags: seed.tags || [],
          status: "active",
          sourceType: "manual",
          createdAt: subDays(new Date(), 6 - index),
          updatedAt: subDays(new Date(), 6 - index),
        });
        await ReviewScheduleModel.create({
          userId: learner._id,
          vocabularyWordId: word._id,
          nextReviewAt:
            index < 4 ? subDays(new Date(), -index) : new Date(),
          intervalDays: 0,
          easeFactor: 2.5,
          repetitions: 0,
          reviewState: "new",
        });
        if (collection) {
          await CollectionItemModel.create({
            collectionId: collection._id,
            userId: learner._id,
            itemType: "vocabulary",
            itemId: word._id,
            sortOrder: 0,
          });
        }
      }
      learnerWords = await VocabularyWordModel.find({ userId: learner._id })
        .sort({ createdAt: 1 })
        .limit(6)
        .lean();
    }

    const noteCount = await GrammarNoteModel.countDocuments({ userId: learner._id });
    if (noteCount === 0) {
      const category =
        (await GrammarCategoryModel.findOne({
          userId: learner._id,
          name: "Tense",
        })) ||
        (await GrammarCategoryModel.findOne({ userId: learner._id }));
      if (category) {
        await GrammarNoteModel.create({
          userId: learner._id,
          categoryId: category._id,
          title: "When to use the present perfect",
          personalSummary:
            "Use it when the past action still matters now. Never combine it with a finished time expression like yesterday.",
          examples: [
            "I have lost my keys, so I cannot drive.",
            "She has lived here for three years.",
          ],
          commonMistakes: ["I have seen him yesterday → I saw him yesterday."],
          tags: ["tenses", "speaking"],
          content: doc(
            heading(2, "My working rule"),
            paragraph(
              "Ask: am I talking about an experience, a present result, or an unfinished period? If yes, present perfect is a strong candidate.",
            ),
            bulletList([
              "Experience: Have you ever tried sushi?",
              "Present result: He has missed the train.",
              "Unfinished period: We have learned a lot this month.",
            ]),
          ),
        });
      }
    }

    for (const slug of ["everyday-english-essentials", "ielts-academic-power-words"]) {
      const contentId = contentIds[slug];
      if (contentId) {
        await SavedContentModel.updateOne(
          { userId: learner._id, contentId },
          { $setOnInsert: { userId: learner._id, contentId } },
          { upsert: true },
        );
      }
    }

    const recordCount = await ReviewRecordModel.countDocuments({ userId: learner._id });
    if (recordCount === 0 && learnerWords.length >= 4) {
      const ratings = ["good", "easy", "hard", "good"] as const;
      for (let index = 0; index < Math.min(4, learnerWords.length); index += 1) {
        const word = learnerWords[index];
        const nextInterval = index === 0 ? 3 : index === 1 ? 7 : index === 2 ? 1 : 2;
        await ReviewRecordModel.create({
          userId: learner._id,
          vocabularyWordId: word._id,
          rating: ratings[index],
          reviewedAt: subDays(new Date(), index),
          previousInterval: 0,
          nextInterval,
        });
        await ReviewScheduleModel.updateOne(
          { userId: learner._id, vocabularyWordId: word._id },
          {
            $set: {
              nextReviewAt: subDays(new Date(), -nextInterval),
              intervalDays: nextInterval,
              repetitions: 1,
              reviewState: "review",
              lastReviewedAt: subDays(new Date(), index),
            },
          },
        );
      }
    }

    const reviewedIds = await ReviewRecordModel.distinct("vocabularyWordId", {
      userId: learner._id,
    });
    await ReviewScheduleModel.updateMany(
      {
        userId: learner._id,
        vocabularyWordId: { $nin: reviewedIds },
        intervalDays: 0,
      },
      { $set: { nextReviewAt: new Date(), reviewState: "new" } },
    );

    const dailyActivity: Array<{
      day: number;
      words: number;
      grammar: number;
      reviews: number;
      correct: number;
    }> = [
      { day: 0, words: 0, grammar: 0, reviews: 1, correct: 1 },
      { day: 1, words: 0, grammar: 0, reviews: 1, correct: 1 },
      { day: 2, words: 0, grammar: 0, reviews: 1, correct: 0 },
      { day: 3, words: 0, grammar: 0, reviews: 1, correct: 1 },
      { day: 5, words: 0, grammar: 1, reviews: 0, correct: 0 },
      { day: 6, words: 6, grammar: 0, reviews: 0, correct: 0 },
    ];
    for (const activity of dailyActivity) {
      const date = subDays(new Date(), activity.day);
      await UserDailyStatsModel.updateOne(
        { userId: learner._id, dateKey: format(date, "yyyy-MM-dd") },
        {
          $setOnInsert: {
            userId: learner._id,
            dateKey: format(date, "yyyy-MM-dd"),
            wordsAdded: activity.words,
            grammarNotesAdded: activity.grammar,
            reviewsCompleted: activity.reviews,
            correctReviews: activity.correct,
          },
        },
        { upsert: true },
      );
    }
  }

  const counts = {
    users: await UserModel.countDocuments({}),
    content: await LearningContentModel.countDocuments({}),
    published: await LearningContentModel.countDocuments({ status: "published" }),
    vocabularyItems: await LearningContentItemModel.countDocuments({}),
  };
  console.log(`\nSeed complete: ${JSON.stringify(counts, null, 2)}`);
  console.log(`\nAdmin login:   ${adminEmail} / ${adminPassword}`);
  console.log(`Learner login: ${learnerEmail} / ${learnerPassword}`);
  console.log("Change these passwords outside local development.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
