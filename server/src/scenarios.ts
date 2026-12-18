// Everyday Malaysian situations a child can practise speaking in.
// Each one gives Kancil a role to play and an opening line, so the child
// always has something easy to answer first.

export type Scenario = {
  id: string;
  emoji: string;
  title_en: string;
  title_ms: string;
  /** What the child is trying to do, in plain English for the card. */
  goal_en: string;
  /** Who Kancil pretends to be and where the scene happens (for the model). */
  role: string;
  /** Kancil's first line. Spoken aloud when the scene opens. */
  opener_ms: string;
  opener_en: string;
  /** Phrases worth steering towards. The model uses them as a loose guide. */
  target_phrases: string[];
};

export const SCENARIOS: Scenario[] = [
  {
    id: "mamak",
    emoji: "🥤",
    title_en: "Order at the mamak",
    title_ms: "Di kedai mamak",
    goal_en: "Order a drink and something to eat, then ask how much it costs.",
    role:
      "Kancil is a cheerful waiter at a busy mamak stall in the evening. The child is a customer ordering for themselves.",
    opener_ms: "Selamat datang! Adik nak minum apa?",
    opener_en: "Welcome! What would you like to drink?",
    target_phrases: [
      "Saya nak ...",
      "Satu teh ais, kurang manis",
      "Berapa harga?",
      "Terima kasih",
    ],
  },
  {
    id: "kawan-baru",
    emoji: "🎒",
    title_en: "Make a new friend",
    title_ms: "Kawan baru di sekolah",
    goal_en: "Say hello to a new classmate, ask their name and what they like to do.",
    role:
      "Kancil is a friendly new classmate on the first day at school, sitting next to the child during rehat (recess). Kancil uses a made-up first name if asked.",
    opener_ms: "Hai! Saya Kancil. Saya murid baru. Awak suka main apa?",
    opener_en: "Hi! I'm Kancil. I'm a new student. What do you like to play?",
    target_phrases: [
      "Nama saya ...",
      "Saya suka ...",
      "Jom main sama-sama!",
      "Awak suka ... tak?",
    ],
  },
  {
    id: "atuk-nenek",
    emoji: "👵",
    title_en: "Video call with Atuk & Nenek",
    title_ms: "Panggilan video dengan Atuk dan Nenek",
    goal_en: "Tell your grandparents about your day and ask how they are.",
    role:
      "Kancil plays a warm, slightly hard-of-hearing grandparent on a video call from the kampung. Kancil is delighted by anything the child says and asks simple follow-up questions.",
    opener_ms: "Hai, cucu Nenek! Apa khabar? Hari ini buat apa?",
    opener_en: "Hello, my dear grandchild! How are you? What did you do today?",
    target_phrases: [
      "Khabar baik",
      "Hari ini saya ...",
      "Nenek sihat?",
      "Saya rindu Nenek",
    ],
  },
  {
    id: "pasar-malam",
    emoji: "🌽",
    title_en: "Shop at the pasar malam",
    title_ms: "Membeli di pasar malam",
    goal_en: "Ask what's for sale, choose something and pay for it.",
    role:
      "Kancil runs a stall at a pasar malam selling jagung bakar, apam balik and air tebu. The child is shopping with pocket money.",
    opener_ms: "Mari, mari! Jagung bakar panas! Adik nak beli apa?",
    opener_en: "Come, come! Hot grilled corn! What would you like to buy?",
    target_phrases: [
      "Ini berapa?",
      "Saya nak dua ...",
      "Mahalnya!",
      "Ini duitnya",
    ],
  },
  {
    id: "hujung-minggu",
    emoji: "🏖️",
    title_en: "Tell about your weekend",
    title_ms: "Cerita hujung minggu",
    goal_en: "Talk about what you did at the weekend and how you felt.",
    role:
      "Kancil is the child's friendly class buddy on Monday morning, curious about the child's weekend. Kancil shares a short, fun weekend story of its own when the child runs out of ideas.",
    opener_ms: "Selamat pagi! Hujung minggu lepas, awak pergi mana?",
    opener_en: "Good morning! Where did you go last weekend?",
    target_phrases: [
      "Saya pergi ke ...",
      "Saya rasa seronok",
      "Dengan keluarga saya",
      "Lepas itu, ...",
    ],
  },
];

export function findScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
