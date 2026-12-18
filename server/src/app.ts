import Anthropic from "@anthropic-ai/sdk";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import type { z } from "zod";

import { fallbackReply, KancilUnavailable, type KancilBrain } from "./kancil.js";
import { findScenario, SCENARIOS, type Scenario } from "./scenarios.js";
import { ChatRequest, HelpRequest, SummaryRequest } from "./schemas.js";

export function createApp(brain: KancilBrain, opts: { appToken?: string; mock: boolean }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, mock: opts.mock });
  });

  // Everything under /api spends API credit, so optionally require a shared token.
  app.use("/api", (req, res, next) => {
    if (opts.appToken && req.get("x-app-token") !== opts.appToken) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    next();
  });

  app.get("/api/scenarios", (_req, res) => {
    res.json({ scenarios: SCENARIOS });
  });

  app.post("/api/chat", async (req, res, next) => {
    const body = parse(ChatRequest, req, res);
    const scenario = body && sceneOr404(body.scenarioId, res);
    if (!body || !scenario) return;
    try {
      res.json(await brain.chat(scenario, body.level, body.history, body.utterance));
    } catch (err) {
      // Keep the conversation going for the child; log the real cause.
      if (err instanceof KancilUnavailable) {
        console.warn("[chat]", err.message);
        res.json(fallbackReply());
        return;
      }
      next(err);
    }
  });

  app.post("/api/help", async (req, res, next) => {
    const body = parse(HelpRequest, req, res);
    const scenario = body && sceneOr404(body.scenarioId, res);
    if (!body || !scenario) return;
    try {
      res.json(await brain.help(scenario, body.level, body.english));
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/summary", async (req, res, next) => {
    const body = parse(SummaryRequest, req, res);
    const scenario = body && sceneOr404(body.scenarioId, res);
    if (!body || !scenario) return;
    try {
      res.json(await brain.summary(scenario, body.level, body.history));
    } catch (err) {
      next(err);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof KancilUnavailable) {
      console.warn(err.message);
      res.status(503).json({ error: "kancil_unavailable" });
    } else if (err instanceof Anthropic.RateLimitError) {
      res.status(429).json({ error: "busy" });
    } else if (err instanceof Anthropic.AuthenticationError) {
      console.error("Claude API credentials are missing or invalid.");
      res.status(500).json({ error: "server_misconfigured" });
    } else {
      console.error(err);
      res.status(500).json({ error: "internal" });
    }
  });

  return app;
}

function parse<T extends z.ZodType>(schema: T, req: Request, res: Response): z.infer<T> | undefined {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "bad_request", issues: result.error.issues });
    return undefined;
  }
  return result.data;
}

function sceneOr404(id: string, res: Response): Scenario | undefined {
  const scenario = findScenario(id);
  if (!scenario) res.status(404).json({ error: "unknown_scenario" });
  return scenario;
}
