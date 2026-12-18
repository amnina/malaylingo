// A canned stand-in for Claude, so the app can be built and tried without an
// API key (MOCK_AI=1). Replies are scripted per scene, not intelligent.

import type { KancilBrain } from "./kancil.js";
import type { Scenario } from "./scenarios.js";
import type { HelpReply, KancilReply, Level, ParentSummary, Turn } from "./schemas.js";

const SCRIPTS: Record<string, Array<Pick<KancilReply, "reply_ms" | "reply_en" | "suggested_replies">>> = {
  mamak: [
    {
      reply_ms: "Boleh! Teh ais satu. Nak makan apa pula?",
      reply_en: "Sure! One iced tea. What would you like to eat?",
      suggested_replies: [
        { ms: "Roti canai", en: "Roti canai" },
        { ms: "Saya nak nasi lemak", en: "I want nasi lemak" },
      ],
    },
    {
      reply_ms: "Sedap tu! Nak tambah apa-apa lagi?",
      reply_en: "That's tasty! Anything else?",
      suggested_replies: [
        { ms: "Tak, terima kasih", en: "No, thank you" },
        { ms: "Berapa harga?", en: "How much is it?" },
      ],
    },
    {
      reply_ms: "Semua lima ringgit. Terima kasih, adik!",
      reply_en: "That's five ringgit altogether. Thank you!",
      suggested_replies: [
        { ms: "Ini duitnya", en: "Here's the money" },
        { ms: "Terima kasih!", en: "Thank you!" },
      ],
    },
  ],
};

const GENERIC: Array<Pick<KancilReply, "reply_ms" | "reply_en" | "suggested_replies">> = [
  {
    reply_ms: "Wah, bagusnya! Lepas itu?",
    reply_en: "Wow, great! And then?",
    suggested_replies: [
      { ms: "Saya suka", en: "I like it" },
      { ms: "Lepas itu saya balik", en: "After that I went home" },
    ],
  },
  {
    reply_ms: "Seronoknya! Awak suka tak?",
    reply_en: "How fun! Did you like it?",
    suggested_replies: [
      { ms: "Suka!", en: "Yes, I liked it!" },
      { ms: "Saya suka sangat", en: "I liked it a lot" },
    ],
  },
];

// A few common English words a child might drop in, with the Malay to recast.
const ENGLISH_TO_MALAY: Record<string, string> = {
  want: "nak",
  i: "saya",
  drink: "minum",
  eat: "makan",
  please: "tolong",
  thanks: "terima kasih",
  "thank you": "terima kasih",
  yes: "ya",
  no: "tak",
  like: "suka",
  play: "main",
  friend: "kawan",
  school: "sekolah",
  fun: "seronok",
  went: "pergi",
  how: "macam mana",
  much: "berapa",
  water: "air",
  one: "satu",
  two: "dua",
};

export class MockKancil implements KancilBrain {
  async chat(scenario: Scenario, _level: Level, history: Turn[], utterance: string): Promise<KancilReply> {
    const script = SCRIPTS[scenario.id] ?? GENERIC;
    const childTurns = history.filter((t) => t.speaker === "child").length;
    const step = script[childTurns % script.length]!;

    const words = utterance.toLowerCase().match(/[a-z']+/g) ?? [];
    const english = words.filter((w) => w in ENGLISH_TO_MALAY);
    const share = words.length === 0 ? 0 : 1 - english.length / words.length;
    const firstEnglish = english[0];

    return {
      ...step,
      recast: firstEnglish
        ? {
            child_said: firstEnglish,
            better_ms: ENGLISH_TO_MALAY[firstEnglish]!,
            tip_en: `Nice try! In Malay, "${firstEnglish}" is "${ENGLISH_TO_MALAY[firstEnglish]}".`,
          }
        : null,
      child_malay_share: Math.round(share * 100) / 100,
      new_words: [],
      needs_grown_up: false,
    };
  }

  async help(_scenario: Scenario, _level: Level, english: string): Promise<HelpReply> {
    const known = ENGLISH_TO_MALAY[english.toLowerCase().trim()];
    return {
      ms: known ?? "Saya nak cuba",
      say_it_like: known ?? "sa-ya nak cu-ba",
      note_en: known
        ? `"${english}" is "${known}" in Malay.`
        : "(Mock mode) Turn on the real AI to translate anything you like.",
    };
  }

  async summary(scenario: Scenario, _level: Level, history: Turn[]): Promise<ParentSummary> {
    const said = history.filter((t) => t.speaker === "child").map((t) => t.text);
    return {
      headline: `Your child had a go at "${scenario.title_en}" and spoke ${said.length} time(s).`,
      what_they_did: said.slice(0, 3).map((s) => `Said: "${s}"`),
      new_words: scenario.target_phrases.slice(0, 3).map((p) => ({ ms: p, en: "(mock)" })),
      confidence_notes: "(Mock mode) With the real AI turned on, this note describes how confidently your child spoke.",
      next_step: `Try the phrase "${scenario.target_phrases[0]}" again next time.`,
      try_at_home: {
        ms: "Terima kasih",
        en: "Thank you",
        how: "Say it to the waiter next time you eat out together.",
      },
    };
  }
}
