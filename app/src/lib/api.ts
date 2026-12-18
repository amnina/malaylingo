// Client for the Kancil server (../server). Types mirror server/src/schemas.ts.

export type Level = 'pemula' | 'boleh' | 'hebat';
export type Turn = { speaker: 'child' | 'kancil'; text: string };
export type WordPair = { ms: string; en: string };

export type Scenario = {
  id: string;
  emoji: string;
  title_en: string;
  title_ms: string;
  goal_en: string;
  opener_ms: string;
  opener_en: string;
  target_phrases: string[];
};

export type KancilReply = {
  reply_ms: string;
  reply_en: string;
  recast: { child_said: string; better_ms: string; tip_en: string } | null;
  child_malay_share: number;
  new_words: WordPair[];
  suggested_replies: WordPair[];
  needs_grown_up: boolean;
};

export type HelpReply = { ms: string; say_it_like: string; note_en: string };

export type ParentSummary = {
  headline: string;
  what_they_did: string[];
  new_words: WordPair[];
  confidence_notes: string;
  next_step: string;
  try_at_home: { ms: string; en: string; how: string };
};

// On a phone, "localhost" is the phone itself: set EXPO_PUBLIC_API_URL to your
// computer's LAN address, e.g. http://192.168.1.20:8787
const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';
const TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN;

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(`API ${status}: ${code}`);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'content-type': 'application/json',
      ...(TOKEN ? { 'x-app-token': TOKEN } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.error ?? 'unknown');
  }
  return res.json() as Promise<T>;
}

export const api = {
  scenarios: () => request<{ scenarios: Scenario[] }>('/api/scenarios').then((r) => r.scenarios),
  chat: (body: { scenarioId: string; level: Level; history: Turn[]; utterance: string }) =>
    request<KancilReply>('/api/chat', body),
  help: (body: { scenarioId: string; level: Level; english: string }) =>
    request<HelpReply>('/api/help', body),
  summary: (body: { scenarioId: string; level: Level; history: Turn[] }) =>
    request<ParentSummary>('/api/summary', body),
};
