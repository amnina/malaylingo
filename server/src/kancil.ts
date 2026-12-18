import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

import { HELP_SYSTEM, KANCIL_SYSTEM, SUMMARY_SYSTEM, scenePrompt } from "./prompts.js";
import type { Scenario } from "./scenarios.js";
import {
  HelpReply,
  KancilReply,
  ParentSummary,
  type Level,
  type Turn,
} from "./schemas.js";

export interface KancilBrain {
  chat(scenario: Scenario, level: Level, history: Turn[], utterance: string): Promise<KancilReply>;
  help(scenario: Scenario, level: Level, english: string): Promise<HelpReply>;
  summary(scenario: Scenario, level: Level, history: Turn[]): Promise<ParentSummary>;
}

/** Thrown when Claude declines or returns something we can't use. */
export class KancilUnavailable extends Error {}

const MODEL = process.env.KANCIL_MODEL ?? "claude-opus-5-5";
// Only keep the most recent turns: practice scenes are short, and this
// bounds cost if a child keeps chatting for a long time.
const MAX_TURNS_SENT = 30;

export class ClaudeKancil implements KancilBrain {
  private client = new Anthropic();

  async chat(scenario: Scenario, level: Level, history: Turn[], utterance: string) {
    const turns = withOpener(scenario, history).slice(-MAX_TURNS_SENT);
    const messages: Anthropic.Beta.BetaMessageParam[] = [
      // The API needs the first message to come from the user.
      { role: "user", content: "[The scene begins.]" },
      ...turns.map(
        (t): Anthropic.Beta.BetaMessageParam => ({
          role: t.speaker === "child" ? "user" : "assistant",
          content: t.text,
        }),
      ),
      { role: "user", content: utterance },
    ];
    return this.ask(KancilReply, {
      // Low effort keeps replies quick: a child waiting in silence loses interest.
      effort: "low",
      system: [
        { type: "text", text: KANCIL_SYSTEM, cache_control: { type: "ephemeral" } },
        { type: "text", text: scenePrompt(scenario, level) },
      ],
      messages,
    });
  }

  async help(scenario: Scenario, level: Level, english: string) {
    return this.ask(HelpReply, {
      effort: "low",
      system: HELP_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Scene: ${scenario.title_en} (${scenario.role})\nLevel: ${level}\nThe child wants to say: ${english}`,
        },
      ],
    });
  }

  async summary(scenario: Scenario, level: Level, history: Turn[]) {
    const transcript = history
      .map((t) => `${t.speaker === "child" ? "Child" : "Kancil"}: ${t.text}`)
      .join("\n");
    return this.ask(ParentSummary, {
      effort: "medium",
      system: SUMMARY_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Scene: ${scenario.title_en}. Child's goal: ${scenario.goal_en}\nLevel: ${level}\n\n<transcript>\n${transcript}\n</transcript>`,
        },
      ],
    });
  }

  private async ask<T extends z.ZodType>(
    schema: T,
    opts: {
      effort: "low" | "medium";
      system: string | Anthropic.Beta.BetaTextBlockParam[];
      messages: Anthropic.Beta.BetaMessageParam[];
    },
  ): Promise<z.infer<T>> {
    const response = await this.client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // If a safety classifier declines, retry on a suitable model inside the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: opts.effort, format: betaZodOutputFormat(schema) },
      system: opts.system,
      messages: opts.messages,
    });
    if (response.stop_reason === "refusal") {
      throw new KancilUnavailable(`Claude declined (${response.stop_details?.category ?? "no category"})`);
    }
    if (response.stop_reason === "max_tokens" || response.parsed_output == null) {
      throw new KancilUnavailable(`Unusable response (stop_reason: ${response.stop_reason})`);
    }
    return response.parsed_output as z.infer<T>;
  }
}

/** Make sure Kancil's opener is the first turn, as the app shows it. */
export function withOpener(scenario: Scenario, history: Turn[]): Turn[] {
  if (history[0]?.speaker === "kancil") return history;
  return [{ speaker: "kancil", text: scenario.opener_ms }, ...history];
}

/** A friendly reply for when the AI can't answer, so the child never sees an error. */
export function fallbackReply(): KancilReply {
  return {
    reply_ms: "Alamak, Kancil tak dengar tadi. Boleh cakap sekali lagi?",
    reply_en: "Oops, Kancil didn't catch that. Can you say it again?",
    recast: null,
    child_malay_share: 0,
    new_words: [{ ms: "sekali lagi", en: "one more time" }],
    suggested_replies: [],
    needs_grown_up: false,
  };
}
