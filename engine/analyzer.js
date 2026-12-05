window.SnowPrepEngine = (() => {
  const KB = window.SNOWPREP_KB;

  function normalize(str) {
    return (str || "").toLowerCase();
  }

  function extractSkills(text) {
    const lower = normalize(text);
    return KB.skillCatalog.filter((skill) =>
      skill.keywords.some((kw) => lower.includes(kw))
    );
  }

  function splitResumeSections(resumeText) {
    const lower = normalize(resumeText);
    const expIdx = lower.search(/experience|projects|work history/);
    const skillIdx = lower.search(/skills|technologies|technical stack/);
    return {
      experiencePart: expIdx >= 0 ? lower.slice(expIdx, skillIdx > expIdx ? skillIdx : undefined) : lower,
      skillsPart: skillIdx >= 0 ? lower.slice(skillIdx) : lower
    };
  }

  function analyzeResumeAndJD(profile) {
    const resumeSkills = extractSkills(profile.resumeText);
    const jdSkills = extractSkills(profile.jdText);
    const resumeNames = new Set(resumeSkills.map((s) => s.name));
    const jdNames = new Set(jdSkills.map((s) => s.name));

    const matchedWithJD = jdSkills.filter((s) => resumeNames.has(s.name));
    const missingFromJD = jdSkills.filter((s) => !resumeNames.has(s.name));

    const jdMatchPct = jdSkills.length
      ? Math.round((matchedWithJD.length / jdSkills.length) * 100)
      : Math.min(92, Math.round((resumeSkills.length / 10) * 100));

    const snowflakeCore = KB.skillCatalog.filter((s) => s.category === "Snowflake");
    const sfMatched = snowflakeCore.filter((s) => resumeNames.has(s.name));
    const snowflakeMatchPct = Math.round((sfMatched.length / snowflakeCore.length) * 100);

    // Experience Fit Score
    const totalExp = Number(profile.totalExp) || 0;
    const sfExp = Number(profile.snowflakeExp) || 0;
    let experienceFitScore = 60;
    if (totalExp >= 4 && sfExp >= 2) experienceFitScore = 90;
    else if (totalExp >= 2 && sfExp >= 1) experienceFitScore = 76;
    else if (totalExp < 2) experienceFitScore = 58;
    if (sfExp > totalExp) experienceFitScore = 50; // anomaly

    // Resume Strength Score (quantified metrics, action verbs, clarity)
    const hasMetrics = /\d+%|\d+\s?(tb|gb|pb|hours|min|minutes|x)/i.test(profile.resumeText);
    const wordCount = (profile.resumeText || "").trim().split(/\s+/).filter(Boolean).length;
    let resumeStrengthScore = 55;
    if (hasMetrics) resumeStrengthScore += 22;
    if (wordCount >= 120) resumeStrengthScore += 13;
    if (resumeSkills.length >= 6) resumeStrengthScore += 10;
    resumeStrengthScore = Math.min(98, resumeStrengthScore);

    // Resume Risk Detection (Improvement #4)
    const riskFlags = [];
    const { experiencePart, skillsPart } = splitResumeSections(profile.resumeText);
    resumeSkills.forEach((skill) => {
      const inSkills = skill.keywords.some((kw) => skillsPart.includes(kw));
      const inExp = skill.keywords.some((kw) => experiencePart.includes(kw));
      if (inSkills && !inExp) {
        riskFlags.push({
          severity: "High",
          title: `Unsupported Skill: ${skill.name}`,
          detail: `"${skill.name}" appears in your Skills section without supporting project/experience bullets. Interviewers will probe this immediately.`
        });
      }
    });
    if (sfExp > totalExp) {
      riskFlags.push({
        severity: "High",
        title: "Experience Timeline Mismatch",
        detail: `Relevant Snowflake experience (${sfExp} yrs) exceeds total experience (${totalExp} yrs).`
      });
    }
    if (!hasMetrics && wordCount > 30) {
      riskFlags.push({
        severity: "Medium",
        title: "Missing Quantified Impact",
        detail: "No measurable metrics (TB scale, latency reduction %, credit savings %) detected in your resume bullets."
      });
    }
    const buzzwords = ["synergy", "thought leader", "rockstar", "ninja", "guru", "world-class"];
    const foundBuzz = buzzwords.filter((b) => normalize(profile.resumeText).includes(b));
    if (foundBuzz.length) {
      riskFlags.push({
        severity: "Low",
        title: "Excessive Buzzwords",
        detail: `Avoid generic buzzwords (${foundBuzz.join(", ")}); replace with concrete Snowflake architecture outcomes.`
      });
    }

    // Likely Questions Based on Resume
    const likelyQuestions = [];
    const lowerRes = normalize(profile.resumeText);
    if (lowerRes.includes("snowflake")) {
      likelyQuestions.push("Explain Snowflake's 3-layer architecture and how compute & storage scale independently.");
    }
    if (lowerRes.includes("dbt")) {
      likelyQuestions.push("Walk through your DBT incremental models and how you handle late-arriving data or schema changes.");
    }
    if (lowerRes.includes("airflow")) {
      likelyQuestions.push("When do you choose Apache Airflow vs. native Snowflake Tasks?");
    }
    if (lowerRes.includes("cdc") || lowerRes.includes("dms") || lowerRes.includes("streams")) {
      likelyQuestions.push("Explain your CDC implementation end-to-end, including out-of-order events and Stream staleness.");
    }
    if (lowerRes.includes("scd")) {
      likelyQuestions.push("How did you design SCD Type 2 tables and optimize point-in-time queries?");
    }
    if (lowerRes.includes("aws") || lowerRes.includes("s3")) {
      likelyQuestions.push("How did you secure S3-to-Snowflake ingestion using Storage Integrations and IAM roles?");
    }
    if (!likelyQuestions.length) {
      likelyQuestions.push("Explain Snowflake Virtual Warehouses, Micro-partitions, and Time Travel.");
    }

    // Skill Gap Categorization (Step 4)
    const criticalMissing = missingFromJD.filter((s) => s.priority === "High");
    const weakSet = new Set((profile.weakAreas || []).map((w) => w.toLowerCase()));
    const highPriority = KB.skillCatalog.filter(
      (s) => s.priority === "High" && (!resumeNames.has(s.name) || weakSet.has(s.category.toLowerCase()))
    );
    const mediumPriority = KB.skillCatalog.filter((s) => s.priority === "Medium");
    const lowPriority = KB.skillCatalog.filter((s) => s.priority === "Low");

    const resumeGaps = [
      ...criticalMissing.map((s) => `Missing JD-required skill: ${s.name}`),
      ...(hasMetrics ? [] : ["Add quantified SLA, TB volume, or cost-saving metrics to each role."]),
      ...(lowerRes.includes("governance") || lowerRes.includes("rbac") ? [] : ["No mention of RBAC, Dynamic Data Masking, or Data Governance."])
    ];

    return {
      resumeStrengthScore,
      experienceFitScore,
      snowflakeMatchPct,
      jdMatchPct,
      detectedSkills: resumeSkills,
      missingSkills: missingFromJD,
      resumeGaps,
      riskFlags,
      likelyQuestions,
      skillGaps: { criticalMissing, highPriority, mediumPriority, lowPriority }
    };
  }

  function buildSearchQueries(profile) {
    const co = (profile.company || "Target Company").trim();
    const patterns = [
      `${co} Snowflake Data Engineer Interview`,
      `${co} Data Engineer Interview Questions`,
      `${co} Snowflake Developer Interview Experience`,
      `${co} ETL Developer Interview Questions`
    ];
    const sources = [
      { name: "Glassdoor", url: (q) => `https://www.google.com/search?q=site:glassdoor.com+${encodeURIComponent(q)}` },
      { name: "AmbitionBox", url: (q) => `https://www.google.com/search?q=site:ambitionbox.com+${encodeURIComponent(q)}` },
      { name: "LeetCode Discuss", url: (q) => `https://www.google.com/search?q=site:leetcode.com/discuss+${encodeURIComponent(q)}` },
      { name: "Reddit", url: (q) => `https://www.google.com/search?q=site:reddit.com+${encodeURIComponent(q)}` },
      { name: "Blind", url: (q) => `https://www.google.com/search?q=site:teamblind.com+${encodeURIComponent(q)}` },
      { name: "GeeksforGeeks", url: (q) => `https://www.google.com/search?q=site:geeksforgeeks.org+${encodeURIComponent(q)}` },
      { name: "Medium", url: (q) => `https://www.google.com/search?q=site:medium.com+${encodeURIComponent(q)}` },
      { name: "LinkedIn", url: (q) => `https://www.google.com/search?q=site:linkedin.com+${encodeURIComponent(q)}` }
    ];
    return { patterns, sources };
  }

  function generateRoadmap(profile, days = 15) {
    const coreTopics = [
      { title: "Snowflake Architecture & Virtual Warehouses", sub: ["Cloud Services Layer", "Compute Layer & Scaling", "Storage Layer & Micro-partitions"], q: 10, mock: 15 },
      { title: "Query Optimization & Pruning", sub: ["Query Profile Analysis", "Clustering Keys", "Search Optimization & Caching"], q: 12, mock: 15 },
      { title: "Data Ingestion & Snowpipe", sub: ["COPY INTO vs Snowpipe", "Snowpipe Streaming", "Storage Integrations & File Formats"], q: 10, mock: 15 },
      { title: "Streams, Tasks & CDC Patterns", sub: ["Stream Offsets & Staleness", "Serverless Tasks", "Idempotent MERGE & SCD Type 2"], q: 12, mock: 20 },
      { title: "DBT & Modern ELT", sub: ["Incremental Models", "Snapshots (SCD2)", "Testing & CI/CD Slim Builds"], q: 10, mock: 15 },
      { title: "SQL Mastery & Semi-Structured Data", sub: ["QUALIFY & Window Functions", "VARIANT & LATERAL FLATTEN", "Deduplication & Late-Arriving Facts"], q: 15, mock: 20 },
      { title: "System Design & FinOps", sub: ["10TB/day Ingestion Design", "Multi-Warehouse Isolation", "Resource Monitors & Cost Tuning"], q: 8, mock: 30 },
      { title: "Airflow & Python / Snowpark", sub: ["Airflow vs Snowflake Tasks", "Backfills & Idempotency", "Snowpark Vectorized UDFs"], q: 10, mock: 15 },
      { title: "Data Modeling & Governance", sub: ["Kimball vs Data Vault 2.0", "RBAC & Dynamic Masking", "Time Travel & Zero-Copy Cloning"], q: 10, mock: 20 },
      { title: "Mock Interviews & STAR Behavioral", sub: ["Resume Deep Dive", "Production Incident Stories", "Full 45-Min Simulation"], q: 8, mock: 45 }
    ];

    const plan = [];
    for (let d = 1; d <= days; d++) {
      const topic = coreTopics[(d - 1) % coreTopics.length];
      const phase = d <= Math.ceil(days * 0.4) ? "Foundation" : d <= Math.ceil(days * 0.8) ? "Deep Dive" : "Mock & Polish";
      plan.push({
        day: d,
        phase,
        title: topic.title,
        topics: topic.sub,
        practiceCount: topic.q,
        mockMinutes: topic.mock
      });
    }
    return plan;
  }

  function generateTMAY(profile, analysis) {
    const company = profile.company || "your company";
    const role = profile.jobTitle || "Senior Snowflake Data Engineer";
    const totalExp = profile.totalExp || 4;
    const sfExp = profile.snowflakeExp || 2;
    const topSkills = analysis.detectedSkills.slice(0, 5).map((s) => s.name).join(", ") || "Snowflake, SQL, DBT, Airflow";
    const firstBullet = (profile.resumeText || "")
      .split("\n")
      .find((l) => l.trim().startsWith("-") || l.trim().startsWith("•"))
      ?.replace(/^[-•]\s*/, "") || "architected scalable ELT pipelines on Snowflake reducing batch SLAs and compute spend";

    return {
      twoMin: {
        label: "2-Minute Version (HR / Recruiter Round)",
        sections: [
          { title: "Introduction", text: `Hi, I'm a Data Engineer with ${totalExp} years of experience building cloud data platforms, including ${sfExp} years specializing in Snowflake.` },
          { title: "Career Journey & Snowflake", text: `My core stack spans ${topSkills}. Most recently, I ${firstBullet}.` },
          { title: "Why This Company & Closing", text: `I'm excited about the ${role} role at ${company} because it combines high-scale Snowflake engineering with real business impact. I'd love to bring that experience to your team.` }
        ]
      },
      fiveMin: {
        label: "5-Minute Version (Hiring Manager Round)",
        sections: [
          { title: "Introduction", text: `I'm a Data Engineer with ${totalExp} years of end-to-end data platform experience and ${sfExp} years of deep hands-on Snowflake delivery.` },
          { title: "Career Journey", text: `I started in core SQL/ETL engineering and evolved into modern cloud ELT—owning ingestion, dimensional modeling, orchestration, and FinOps.` },
          { title: "Snowflake Experience", text: `In Snowflake, I've worked extensively with Snowpipe, Streams & Tasks, multi-cluster Virtual Warehouses, micro-partition pruning, and RBAC governance.` },
          { title: "Major Project & Business Impact", text: `A highlight project was when I ${firstBullet}. That directly improved data freshness for downstream analytics and cut monthly compute waste.` },
          { title: "Why This Company", text: `${company} operates at a scale where query performance, reliability, and cost discipline matter—which is exactly where I do my best work.` },
          { title: "Closing", text: `Happy to dive deeper into any of those pipelines or architectural tradeoffs.` }
        ]
      },
      tenMin: {
        label: "10-Minute Version (Senior Technical / Architect Round)",
        sections: [
          { title: "Introduction", text: `Over the past ${totalExp} years (${sfExp} years focused on Snowflake), I've specialized in designing resilient, cost-efficient cloud data architectures.` },
          { title: "Career Journey", text: `I progressed from building batch ETL scripts to leading legacy-to-Snowflake migrations, standardizing DBT + Airflow workflows, and mentoring junior engineers on SQL performance.` },
          { title: "Snowflake Experience (Under the Hood)", text: `Beyond writing SQL, I focus on Snowflake internals: diagnosing remote disk spilling in Query Profile, choosing between Clustering Keys vs Search Optimization, designing Stream+Task CDC with idempotent MERGEs, and enforcing workload isolation.` },
          { title: "Major Project Architecture", text: `In my flagship project, I ${firstBullet}. I separated ingest, transform, and BI warehouses, used transient staging tables to eliminate unnecessary Fail-safe storage, and implemented automated schema-drift checks.` },
          { title: "Business Impact", text: `The result was faster executive reporting SLAs, zero-downtime backfills, and measurable Snowflake credit savings.` },
          { title: "Why This Company", text: `The ${role} role at ${company} aligns with my strength in scaling Snowflake platforms while keeping FinOps and data quality front and center.` },
          { title: "Closing", text: `I'd be glad to whiteboard that architecture or walk through specific query optimizations.` }
        ]
      }
    };
  }

  function buildProperAnswer(question, roundType, answer, hits, verdict) {
    const qLower = normalize(question);
    const prefix =
      verdict === "Incomplete" && hits.length
        ? `Building on what you mentioned (${hits.slice(0, 3).join(", ")}), here is the complete proper answer you can give: `
        : "";

    // 1. Check adaptiveQuestions for closest match
    for (const topic of Object.keys(KB.adaptiveQuestions)) {
      for (const level of Object.keys(KB.adaptiveQuestions[topic])) {
        for (const item of KB.adaptiveQuestions[topic][level]) {
          const words = normalize(item.q).split(/\s+/).filter((w) => w.length > 4);
          const overlap = words.filter((w) => qLower.includes(w)).length;
          if (overlap >= 3) {
            return {
              properAnswer: `${prefix}${item.a}`,
              followUp: `Follow-up: Now that we covered that, how would you monitor or troubleshoot this in production if data volume 10x'd?`
            };
          }
        }
      }
    }

    // 2. Topic-aware concrete, first-person proper answers
    if (qLower.includes("10tb") || qLower.includes("real-time") || roundType.includes("System Design")) {
      return {
        properAnswer: `${prefix}To handle 10TB/day with <1 minute reporting latency, I would ingest events through Apache Kafka into Snowflake using the Snowpipe Streaming SDK so rows land directly without S3 staging delay. From the landing table, I'd use Dynamic Tables (TARGET_LAG = '1 minute') or Streams with Serverless Tasks to incrementally merge into Gold marts. I would isolate WH_INGEST, WH_TRANSFORM, and a multi-cluster WH_BI warehouse, and use Transient staging tables to eliminate unnecessary 7-day Fail-safe storage costs.`,
        followUp: "Follow-up: How would you handle a schema change or poison-pill JSON event in that streaming pipeline without stalling the SLA?"
      };
    }
    if (qLower.includes("star") || roundType.includes("Behavioral") || roundType.includes("Managerial")) {
      return {
        properAnswer: `${prefix}In my previous role, our nightly 12TB Snowflake pipeline missed the 7 AM executive SLA due to heavy remote disk spilling on a shared warehouse (Situation). I was responsible for restoring the SLA without increasing monthly credit spend (Task). I profiled the slowest MERGE queries in Query Profile, added a date-based clustering key to improve micro-partition pruning, separated BI and ETL into isolated warehouses with 60-second auto-suspend, and switched our staging tables to Transient (Action). As a result, runtime dropped from 5.5 hours to 40 minutes and monthly Snowflake credits decreased by 28% (Result).`,
        followUp: "Follow-up: What did you change in your team's process or alerting afterward so that same incident couldn't happen again?"
      };
    }
    if (qLower.includes("micro-partition") || qLower.includes("pruning") || qLower.includes("clustering")) {
      return {
        properAnswer: `${prefix}Snowflake automatically divides table data into immutable 50–500MB columnar micro-partitions and stores min/max column metadata in the Cloud Services layer. When a query runs, the optimizer uses that metadata to prune irrelevant micro-partitions and skip scanning them. I only add an explicit Clustering Key on multi-TB tables where natural ingestion order doesn't match common filter or join predicates, because automatic reclustering consumes serverless credits.`,
        followUp: "Follow-up: Why might adding a Clustering Key actually increase your Snowflake bill without improving query speed?"
      };
    }
    return {
      properAnswer: `${prefix}In my recent Snowflake project, I built an end-to-end ELT pipeline ingesting 5TB/day from AWS S3 via Snowpipe into Transient landing tables, then used Streams and Serverless Tasks with an idempotent MERGE (guarded by event_ts) to update SCD Type 2 Gold tables. I isolated ingestion, DBT transformation, and BI onto separate Virtual Warehouses with Resource Monitors and 60s auto-suspend, which cut pipeline latency from 4 hours to 30 minutes and reduced monthly compute spend by 25%.`,
      followUp: "Follow-up: Can you walk through the failure modes and credit-cost tradeoffs of that approach?"
    };
  }

  function evaluateAnswerLocally(question, answer, roundType, personaName) {
    const text = (answer || "").trim();
    const words = text.split(/\s+/).filter(Boolean).length;
    const lower = text.toLowerCase();

    const techTerms = [
      "micro-partition", "pruning", "warehouse", "cluster", "cache", "stream", "task",
      "snowpipe", "merge", "scd", "dbt", "incremental", "idempotent", "rbac", "masking",
      "transient", "time travel", "fail-safe", "spill", "iceberg", "kafka", "latency", "credit"
    ];
    const hits = techTerms.filter((t) => lower.includes(t));
    const hasWrongSignal = /\b(i don't know|not sure|no idea|skip|guess)\b/i.test(lower);

    const commScore = Math.min(95, Math.max(30, Math.round(42 + Math.min(words, 120) * 0.44)));
    const depthScore = hasWrongSignal
      ? 30
      : Math.min(96, Math.max(32, Math.round(38 + hits.length * 11 + Math.min(words, 80) * 0.2)));
    const confScore = hasWrongSignal
      ? 35
      : Math.min(94, Math.max(40, Math.round((commScore + depthScore) / 2)));

    let verdict = "Strong";
    if (hasWrongSignal || depthScore < 50 || words < 15) verdict = "Incorrect / Needs Correction";
    else if (depthScore < 75 || words < 35) verdict = "Incomplete";

    const improvements = [];
    if (words < 35) improvements.push("Your answer is too brief — expand with concrete architectural details and tradeoffs.");
    if (hits.length < 2 && roundType !== "Managerial / Behavioral") {
      improvements.push("Include specific Snowflake primitives (e.g., micro-partition pruning, Streams/Tasks, warehouse isolation, or credit impact).");
    }
    if (!/\d+%|\d+\s?(tb|gb|ms|sec|min|hours)/i.test(text)) {
      improvements.push("Quantify scale, latency, or cost impact (e.g., '10TB/day', '<60s SLA', '30% credit reduction').");
    }

    let star = null;
    if (roundType === "Managerial / Behavioral") {
      star = {
        Situation: /when|during|at my|project|team|incident/i.test(text) ? "Present" : "Missing — set the context/scale clearly.",
        Task: /goal|responsible|needed|sla|task|challenge/i.test(text) ? "Present" : "Missing — state your specific ownership.",
        Action: /i built|i designed|i implemented|i led|i tuned|we migrated/i.test(text) ? "Present" : "Missing — emphasize what YOU specifically did.",
        Result: /%|saved|reduced|improved|faster|zero|result/i.test(text) ? "Present" : "Missing — quantify the business outcome."
      };
    }

    const { properAnswer, followUp: contextualFollowUp } = buildProperAnswer(question, roundType, text, hits, verdict);
    const persona = KB.personas[personaName] || KB.personas["Friendly Interviewer"];
    const bestAnswer = verdict === "Strong" ? null : properAnswer;

    const followUp =
      verdict !== "Strong"
        ? contextualFollowUp
        : personaName === "Strict Architect"
        ? "Follow-up: What happens if a Task fails mid-run or a Stream goes stale past DATA_RETENTION_TIME_IN_DAYS?"
        : personaName === "Startup CTO"
        ? "Follow-up: How much does that design cost in Snowflake credits per month, and can we simplify it?"
        : contextualFollowUp;

    return {
      verdict,
      communication: commScore,
      technicalDepth: depthScore,
      confidence: confScore,
      properAnswer: bestAnswer,
      improvements: improvements.length ? improvements : ["Strong, well-structured answer! Keep practicing concise delivery."],
      star,
      followUp,
      personaNote: `Evaluated with ${personaName} (${persona.tone}) lens.`
    };
  }

  async function evaluateAnswerWithGemini(apiKey, model, question, answer, roundType, personaName) {
    const prompt = `You are a ${personaName} conducting a Snowflake Data Engineering mock interview (${roundType}).
Question: ${question}
Candidate Answer: ${answer}

If the answer is incorrect or incomplete, write a complete, first-person, interview-ready "properAnswer" that directly answers the question and corrects/expands on what the candidate actually wrote (do NOT give generic advice), and then ask a targeted "followUp" question.

Return ONLY valid JSON with keys:
{
  "verdict": "Strong" | "Incomplete" | "Incorrect / Needs Correction",
  "communication": number (0-100),
  "technicalDepth": number (0-100),
  "confidence": number (0-100),
  "properAnswer": string or null,
  "improvements": [string, string],
  "star": null or {"Situation": string, "Task": string, "Action": string, "Result": string},
  "followUp": string
}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(raw);
    return { ...parsed, personaNote: `Live Gemini (${model}) as ${personaName}` };
  }

  function computeReadiness(state, analysis) {
    const baseSF = analysis.snowflakeMatchPct || 50;
    const practicedCount = Object.keys(state.practicedQuestions || {}).length;
    const mockCount = (state.mockHistory || []).filter((m) => m.role === "eval").length;
    const roadmapDone = Object.values(state.roadmapDone || {}).filter(Boolean).length;

    const bonus = Math.min(25, practicedCount * 2 + mockCount * 4 + roadmapDone * 2);

    const domainScores = {
      Snowflake: Math.min(98, Math.max(45, Math.round(baseSF * 0.75 + bonus))),
      SQL: Math.min(96, Math.max(50, Math.round(analysis.jdMatchPct * 0.7 + 20 + practicedCount * 1.5))),
      "Data Modeling": Math.min(95, Math.max(48, Math.round(analysis.resumeStrengthScore * 0.75 + 10))),
      Python: Math.min(92, Math.max(42, (state.profile.weakAreas || []).includes("Python") ? 58 + bonus * 0.5 : 74 + bonus * 0.4)),
      "System Design": Math.min(94, Math.max(45, (state.profile.weakAreas || []).includes("System Design") ? 60 + bonus * 0.6 : 75 + bonus * 0.5))
    };

    const avg = Math.round(
      Object.values(domainScores).reduce((a, b) => a + b, 0) / Object.keys(domainScores).length
    );

    const sortedWeakest = Object.entries(domainScores)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 2)
      .map(([k]) => k);

    return { overall: avg, domainScores, recommendedFocus: sortedWeakest };
  }

  const LOCAL_BACKUP_KEY = "snowprep_question_backup_v1";

  function buildProfileKey(profile) {
    const raw = `${profile.company || "general"}-${profile.jobTitle || "de"}-${profile.totalExp || 0}`;
    return raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
  }

  function saveLocalQuestionBackup(profileKey, payload) {
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_BACKUP_KEY) || "{}");
      const prevLatest = existing[profileKey]?.latest || null;
      const prevHistory = existing[profileKey]?.history || [];
      existing[profileKey] = {
        latest: payload,
        backup: prevLatest,
        history: prevLatest ? [prevLatest, ...prevHistory].slice(0, 5) : prevHistory
      };
      localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(existing));
    } catch {
      // ignore storage quota errors
    }
  }

  function getLocalQuestionBackup(profileKey) {
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_BACKUP_KEY) || "{}");
      return existing[profileKey] || { latest: null, backup: null, history: [] };
    } catch {
      return { latest: null, backup: null, history: [] };
    }
  }

  async function fetchDynamicMockQuestions(profile, analysis, roundType, personaName, settings) {
    const profileKey = buildProfileKey(profile);
    const skills = (analysis?.detectedSkills || []).map((s) => s.name);
    const jdMissing = (analysis?.missingSkills || []).map((s) => s.name);
    const combinedSkills = [...new Set([...jdMissing, ...skills])];

    // 1. Try hosting server endpoint (/api/questions on Cloudflare Pages + KV backup)
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("/api/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profileKey,
            company: profile.company,
            companyType: profile.companyType,
            jobTitle: profile.jobTitle,
            skills: combinedSkills,
            roundType,
            persona: personaName
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.questions) && data.questions.length > 0) {
            saveLocalQuestionBackup(profileKey, {
              timestamp: data.timestamp,
              roundType,
              questions: data.questions
            });
            return data;
          }
        }
      } catch {
        // fall through to direct browser internet fetch
      }
    }

    // 2. Direct browser internet fetch (StackExchange CORS-enabled API)
    try {
      const focus = (combinedSkills[0] || "snowflake").split(" ")[0].toLowerCase();
      const query = focus.includes("snowflake") ? "snowflake" : `snowflake ${focus}`;
      const seUrl = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&q=${encodeURIComponent(query)}&site=stackoverflow&pagesize=5`;
      const seRes = await fetch(seUrl);
      if (seRes.ok) {
        const seData = await seRes.json();
        const questions = (seData.items || [])
          .filter((i) => i.title)
          .map((i) => ({
            question: `${i.title.replace(/\?+$/, "")}? Explain how you would handle this in ${profile.company || "production"} (${roundType}).`,
            sourceUrl: i.link,
            origin: "StackOverflow Live"
          }));
        if (questions.length > 0) {
          const now = new Date().toISOString();
          saveLocalQuestionBackup(profileKey, { timestamp: now, roundType, questions });
          return { source: "internet-live", kvBackedUp: false, timestamp: now, questions };
        }
      }
    } catch {
      // fall through to backup
    }

    // 3. Fallback to backed-up previous set
    const localBackup = getLocalQuestionBackup(profileKey);
    const fallback = localBackup.backup || localBackup.latest;
    if (fallback && Array.isArray(fallback.questions) && fallback.questions.length > 0) {
      return {
        source: "local-backup",
        kvBackedUp: false,
        timestamp: fallback.timestamp,
        questions: fallback.questions
      };
    }

    return { source: "offline-default", kvBackedUp: false, timestamp: new Date().toISOString(), questions: [] };
  }

  async function fetchServerBackupQuestions(profile) {
    const profileKey = buildProfileKey(profile);
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch(`/api/questions?profileKey=${encodeURIComponent(profileKey)}`);
        if (res.ok) return await res.json();
      } catch {
        // ignore
      }
    }
    return { kvConfigured: false, ...getLocalQuestionBackup(profileKey) };
  }

  return {
    analyzeResumeAndJD,
    buildSearchQueries,
    generateRoadmap,
    generateTMAY,
    evaluateAnswerLocally,
    evaluateAnswerWithGemini,
    computeReadiness,
    fetchDynamicMockQuestions,
    fetchServerBackupQuestions
  };
})();
