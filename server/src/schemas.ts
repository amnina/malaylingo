import { z } from "zod";

// ---------- Requests from the app ----------

export const Level = z.enum(["pemula", "boleh", "hebat"]);
export type Level = z.infer<typeof Level>;

export const Turn = z.object({
  speaker: z.enum(["child", "kancil"]),
  text: z.string().max(600),
});
export type Turn = z.infer<typeof Turn>;

export const ChatRequest = z.object({
  scenarioId: z.string().max(40),
  level: Level.default("pemula"),
  /** Earlier turns, oldest first. Kancil's opener is the first kancil turn. */
  history: z.array(Turn).max(60).default([]),
  /** What the child just said (speech transcript or typed). */
  utterance: z.string().trim().min(1).max(300),
});
export type ChatRequest = z.infer<typeof ChatRequest>;

export const HelpRequest = z.object({
  scenarioId: z.string().max(40),
  level: Level.default("pemula"),
  /** What the child wants to say, usually in English. */
  english: z.string().trim().min(1).max(200),
});
export type HelpRequest = z.infer<typeof HelpRequest>;

export const SummaryRequest = z.object({
  scenarioId: z.string().max(40),
  level: Level.default("pemula"),
  history: z.array(Turn).min(1).max(80),
});
export type SummaryRequest = z.infer<typeof SummaryRequest>;

// ---------- Structured outputs from Claude ----------
// Field descriptions are sent to the model as part of the JSON schema,
// so they double as instructions.

const WordPair = z.object({
  ms: z.string().describe("Malay word or short phrase"),
  en: z.string().describe("English meaning"),
});

export const KancilReply = z.object({
  reply_ms: z
    .string()
    .describe(
      "Kancil's spoken reply in Malaysian Malay. Short, warm, in character, usually ending with one easy question.",
    ),
  reply_en: z.string().describe("Natural English translation of reply_ms."),
  recast: z
    .object({
      child_said: z.string().describe("The part of the child's utterance being improved, as they said it."),
      better_ms: z.string().describe("How a Malaysian child would naturally say it in Malay."),
      tip_en: z
        .string()
        .describe("One short, encouraging sentence in English for the child. Never says 'wrong'."),
    })
    .nullable()
    .describe(
      "Only when the child used English words or a phrase that a Malay speaker would say differently. Null when the child's Malay was fine.",
    ),
  child_malay_share: z
    .number()
    .describe("Fraction from 0 to 1 of the child's latest utterance that was in Malay (by meaning-carrying words)."),
  new_words: z
    .array(WordPair)
    .describe("Up to 3 words from reply_ms that a child at this level may not know yet. Empty if none."),
  suggested_replies: z
    .array(WordPair)
    .describe(
      "2 or 3 short things the child could say next, in Malay, that answer Kancil's question. Easiest first.",
    ),
  needs_grown_up: z
    .boolean()
    .describe(
      "True only if the child said something suggesting they are hurt, unsafe, very upset, or being harmed.",
    ),
});
export type KancilReply = z.infer<typeof KancilReply>;

export const HelpReply = z.object({
  ms: z.string().describe("The Malay way to say it, as a Malaysian child would naturally say it out loud."),
  say_it_like: z
    .string()
    .describe("Syllables split with hyphens to help pronunciation, e.g. 'sa-ya nak a-ir ti-ka-war'."),
  note_en: z
    .string()
    .describe("One short, friendly sentence in English explaining a useful word or pattern in the phrase."),
});
export type HelpReply = z.infer<typeof HelpReply>;

export const ParentSummary = z.object({
  headline: z.string().describe("One upbeat sentence for the parent about this session."),
  what_they_did: z.array(z.string()).describe("2-4 bullet points of what the child managed to say or do."),
  new_words: z.array(WordPair).describe("Up to 6 useful words or phrases from the session."),
  confidence_notes: z
    .string()
    .describe(
      "2-3 sentences on signs of speaking confidence: how much Malay they tried, whether they built longer sentences, how they handled not knowing a word.",
    ),
  next_step: z.string().describe("One small, specific thing to work on next time."),
  try_at_home: z.object({
    ms: z.string().describe("A short Malay phrase the family can use in real life this week."),
    en: z.string().describe("English meaning."),
    how: z.string().describe("One sentence on when and how to use it at home or outside."),
  }),
});
export type ParentSummary = z.infer<typeof ParentSummary>;
