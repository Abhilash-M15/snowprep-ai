/**
 * Cloudflare Pages Function: /api/questions
 * - Fetches fresh Snowflake Data Engineering questions from live internet sources
 *   tailored to the candidate's Profile, JD skills, Round, and Persona.
 * - Automatically backs up the previous set of questions on the hosting server (Cloudflare KV)
 *   so prior sets are preserved and available as server-side fallback.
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

async function fetchFromInternet({ company, jobTitle, skills, roundType }) {
  const focusSkill = (skills && skills[0]) || "snowflake";
  const queryTerm = focusSkill.toLowerCase().includes("snowflake")
    ? "snowflake"
    : `snowflake ${focusSkill.split(" ")[0].toLowerCase()}`;

  const questions = [];

  // 1. Live fetch from StackExchange API (no API key required, CORS/edge friendly)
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

  // 2. Live fetch from Dev.to API for recent Snowflake / Data Engineering articles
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

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const profileKey = url.searchParams.get("profileKey") || "default";

  if (!env.QUESTIONS_KV) {
    return Response.json({
      kvConfigured: false,
      latest: null,
      backup: null,
      history: []
    });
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

export async function onRequestPost(context) {
  const { request, env } = context;
  const body = await request.json().catch(() => ({}));
  const profileKey = body.profileKey || "default";
  const roundType = body.roundType || "Round 2: Technical Questions";
  const company = body.company || "Target Company";
  const skills = Array.isArray(body.skills) ? body.skills : [];

  const liveQuestions = await fetchFromInternet({
    company,
    jobTitle: body.jobTitle || "Snowflake Data Engineer",
    skills,
    roundType
  });

  const now = new Date().toISOString();

  // If internet fetch succeeded, back up the previous set in server KV before saving the new set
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

  // Fallback to server-side backup if internet fetch failed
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
