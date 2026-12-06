import { DurableObject } from "cloudflare:workers";

const MAX_SESSIONS = 3;
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Durable Object: Enforces a global maximum of 3 concurrent active screens
 * (tabs/browsers/devices) with automatic 30-minute inactivity expiration.
 */
export class SessionLimiter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, last_active INTEGER NOT NULL)"
    );
  }

  pruneExpired(now) {
    const cutoff = now - IDLE_TIMEOUT_MS;
    this.ctx.storage.sql.exec("DELETE FROM sessions WHERE last_active < ?", cutoff);
  }

  getActiveSessions() {
    return this.ctx.storage.sql.exec("SELECT id, last_active FROM sessions").toArray();
  }

  async fetch(request) {
    const url = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const sessionId = String(body.sessionId || "").trim();
    const now = Date.now();

    if (!sessionId) {
      return Response.json({ allowed: false, error: "Missing sessionId" }, { status: 400 });
    }

    this.pruneExpired(now);

    if (url.pathname === "/release") {
      this.ctx.storage.sql.exec("DELETE FROM sessions WHERE id = ?", sessionId);
      const remaining = this.getActiveSessions().length;
      return Response.json({ released: true, activeCount: remaining, maxSessions: MAX_SESSIONS });
    }

    const active = this.getActiveSessions();
    const exists = active.some((s) => s.id === sessionId);

    if (url.pathname === "/claim" || url.pathname === "/heartbeat") {
      if (exists || active.length < MAX_SESSIONS) {
        this.ctx.storage.sql.exec(
          "INSERT INTO sessions (id, last_active) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET last_active = excluded.last_active",
          sessionId,
          now
        );
        const count = exists ? active.length : active.length + 1;
        return Response.json({ allowed: true, activeCount: count, maxSessions: MAX_SESSIONS });
      }

      return Response.json(
        { allowed: false, activeCount: active.length, maxSessions: MAX_SESSIONS },
        { status: 429 }
      );
    }

    return new Response("Not Found", { status: 404 });
  }
}

/**
 * Cloudflare Worker: SnowPrep AI
 * - Serves static assets via env.ASSETS
 * - Enforces max 3 concurrent screens via /api/session/*
 * - Handles /api/questions (live internet question fetching + KV server-side backup)
 */

function sanitizeText(str) {
  return String(str || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function shapeToInterviewQuestion(rawTitle, roundType, company, skills) {
  const clean = sanitizeText(rawTitle).replace(/\?+$/, "");
  const skillHint = skills.slice(0, 3).join(", ") || "Snowflake, SQL, DBT";
  if (roundType.includes("System Design")) {
    return `For ${company || "our data platform"} (${skillHint}), how would you architect a solution for: "${clean}"? Include latency, failure handling, and credit cost.`;
  }
  if (roundType.includes("Behavioral") || roundType.includes("Managerial")) {
    return `Tell me about a time you faced a challenge related to "${clean}" while working with ${skillHint}. Walk me through it using STAR.`;
  }
  if (roundType.includes("Scenario")) {
    return `Production Scenario (${company || "Enterprise"}): A team hits "${clean}". How do you diagnose and resolve it in Snowflake?`;
  }
  return `${clean}? Explain how this works in Snowflake and how it applies to ${skillHint}.`;
}

async function fetchFromInternet({ company, skills, roundType }) {
  const focusSkill = (skills && skills[0]) || "snowflake";
  const queryTerm = focusSkill.toLowerCase().includes("snowflake")
    ? "snowflake"
    : `snowflake ${focusSkill.split(" ")[0].toLowerCase()}`;

  const questions = [];

  try {
    const seUrl = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&q=${encodeURIComponent(queryTerm)}&site=stackoverflow&pagesize=6`;
    const seRes = await fetch(seUrl, { headers: { "User-Agent": "SnowPrep-AI/1.0" } });
    if (seRes.ok) {
      const seData = await seRes.json();
      for (const item of seData.items || []) {
        if (item.title) {
          questions.push({
            question: shapeToInterviewQuestion(item.title, roundType, company, skills || []),
            sourceUrl: item.link,
            origin: "StackOverflow Live"
          });
        }
      }
    }
  } catch {
    // continue to secondary source
  }

  try {
    const devUrl = `https://dev.to/api/articles?tag=snowflake&per_page=4`;
    const devRes = await fetch(devUrl, { headers: { "User-Agent": "SnowPrep-AI/1.0" } });
    if (devRes.ok) {
      const articles = await devRes.json();
      for (const art of Array.isArray(articles) ? articles : []) {
        if (art.title) {
          questions.push({
            question: shapeToInterviewQuestion(art.title, roundType, company, skills || []),
            sourceUrl: art.url,
            origin: "Dev.to Live"
          });
        }
      }
    }
  } catch {
    // ignore
  }

  return questions.slice(0, 6);
}

async function handleQuestionsGet(request, env) {
  const url = new URL(request.url);
  const profileKey = url.searchParams.get("profileKey") || "default";

  if (!env.QUESTIONS_KV) {
    return Response.json({ kvConfigured: false, latest: null, backup: null, history: [] });
  }

  const [latest, backup, history] = await Promise.all([
    env.QUESTIONS_KV.get(`latest:${profileKey}`, "json"),
    env.QUESTIONS_KV.get(`backup:${profileKey}`, "json"),
    env.QUESTIONS_KV.get(`history:${profileKey}`, "json")
  ]);

  return Response.json({
    kvConfigured: true,
    latest: latest || null,
    backup: backup || null,
    history: Array.isArray(history) ? history : []
  });
}

async function handleQuestionsPost(request, env) {
  const body = await request.json().catch(() => ({}));
  const profileKey = body.profileKey || "default";
  const roundType = body.roundType || "Round 2: Technical Questions";
  const company = body.company || "Target Company";
  const skills = Array.isArray(body.skills) ? body.skills : [];

  const liveQuestions = await fetchFromInternet({ company, skills, roundType });
  const now = new Date().toISOString();

  if (liveQuestions.length > 0) {
    let previousBackupCount = 0;
    if (env.QUESTIONS_KV) {
      const prevLatest = await env.QUESTIONS_KV.get(`latest:${profileKey}`, "json");
      if (prevLatest) {
        await env.QUESTIONS_KV.put(`backup:${profileKey}`, JSON.stringify(prevLatest));
        const prevHistory = (await env.QUESTIONS_KV.get(`history:${profileKey}`, "json")) || [];
        const updatedHistory = [prevLatest, ...prevHistory].slice(0, 5);
        await env.QUESTIONS_KV.put(`history:${profileKey}`, JSON.stringify(updatedHistory));
        previousBackupCount = updatedHistory.length;
      }
      await env.QUESTIONS_KV.put(
        `latest:${profileKey}`,
        JSON.stringify({ timestamp: now, roundType, company, questions: liveQuestions })
      );
    }

    return Response.json({
      source: "internet-live",
      kvBackedUp: Boolean(env.QUESTIONS_KV),
      previousBackupCount,
      timestamp: now,
      questions: liveQuestions
    });
  }

  if (env.QUESTIONS_KV) {
    const backup =
      (await env.QUESTIONS_KV.get(`backup:${profileKey}`, "json")) ||
      (await env.QUESTIONS_KV.get(`latest:${profileKey}`, "json"));
    if (backup && Array.isArray(backup.questions) && backup.questions.length > 0) {
      return Response.json({
        source: "server-backup",
        kvBackedUp: true,
        timestamp: backup.timestamp,
        questions: backup.questions
      });
    }
  }

  return Response.json({
    source: "unavailable",
    kvBackedUp: Boolean(env.QUESTIONS_KV),
    timestamp: now,
    questions: []
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/session/")) {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      if (!env.SESSION_LIMITER) {
        return Response.json({ allowed: true, activeCount: 1, maxSessions: MAX_SESSIONS });
      }
      const id = env.SESSION_LIMITER.idFromName("global");
      const stub = env.SESSION_LIMITER.get(id);
      const action = url.pathname.replace("/api/session", "");
      return stub.fetch(new Request(`https://session-limiter${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text()
      }));
    }

    if (url.pathname === "/api/questions") {
      if (request.method === "GET") return handleQuestionsGet(request, env);
      if (request.method === "POST") return handleQuestionsPost(request, env);
      return new Response("Method Not Allowed", { status: 405 });
    }

    return env.ASSETS.fetch(request);
  }
};
