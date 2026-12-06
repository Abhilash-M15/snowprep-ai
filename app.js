(() => {
  const KB = window.SNOWPREP_KB;
  const Engine = window.SnowPrepEngine;
  const STORAGE_KEY = "snowprep_ai_state_v1";

  const ALL_ROUNDS = ["Technical", "Managerial", "System Design", "Coding", "HR"];
  const ALL_WEAK_AREAS = [
    "Snowflake Internals", "Query Optimization", "Streams & Tasks", "DBT",
    "Airflow", "Python", "SQL", "Data Modeling", "System Design", "FinOps"
  ];
  const TOPICS = Object.keys(KB.adaptiveQuestions);
  const LEVELS = ["Easy", "Hard", "Super Hard"];

  const VIEW_META = {
    intake: { title: "Step 1: Candidate Intake & Profile", sub: "We never assume anything — tell SnowPrep AI your exact target and background." },
    resume: { title: "Step 2: Resume Analysis & Risk Detection", sub: "Resume Strength, Snowflake Match, Risk Flags, and Likely Resume Questions." },
    intel: { title: "Step 3 & 10: Company Focus & Internet Intel", sub: "Tailored company strategy + targeted search queries across Glassdoor, Blind, Reddit & more." },
    gaps: { title: "Step 4: Skill Gap Analyzer", sub: "Resume vs. Job Description categorized into Critical, High, Medium, and Low priority." },
    roadmap: { title: "Step 5: Adaptive Learning Roadmap", sub: "7-Day, 15-Day, and 30-Day structured Snowflake interview prep plans." },
    tmay: { title: "Step 6: Tell Me About Yourself Generator", sub: "2-Min (HR), 5-Min (Manager), and 10-Min (Senior Technical) personalized scripts." },
    practice: { title: "Step 7 & 8: Topic-Wise Adaptive Question Engine", sub: "8 core topics across Easy, Hard, and Super Hard levels." },
    mock: { title: "Step 9: Interactive & Voice Mock Interview", sub: "5-Round simulator with AI Interviewer Personas, Voice mode, and STAR evaluator." },
    predictions: { title: "Step 11: Interview Prediction Engine", sub: "Top 25 Most Likely and Rare-but-Dangerous Snowflake interview questions." },
    sysdesign: { title: "Snowflake System Design Studio", sub: "Production-grade blueprints for CDC, 10TB/day real-time, Iceberg, Multi-Cloud & FinOps." },
    revision: { title: "Last-Night Revision Notes", sub: "25 Snowflake Concepts, 20 SQL Topics, and 10 System Design Patterns." },
    dashboard: { title: "Step 12: Final Readiness Dashboard", sub: "Your overall Interview Readiness Score, domain breakdown, and next focus areas." }
  };

  function defaultState() {
    return {
      currentView: "intake",
      profile: {
        company: "",
        companyType: "Product Company",
        jobTitle: "",
        totalExp: 3,
        snowflakeExp: 2,
        interviewDate: "",
        rounds: ["Technical", "System Design"],
        weakAreas: [],
        resumeText: "",
        jdText: ""
      },
      roadmapDays: 15,
      roadmapDone: {},
      tmayTab: "twoMin",
      practiceTopic: "Snowflake",
      practiceLevel: "Easy",
      practicedQuestions: {},
      mockPersona: "Strict Architect",
      mockRound: "Round 2: Technical Questions",
      mockHistory: [],
      mockVoiceEnabled: false,
      dynamicQuestions: [],
      dynamicSourceInfo: "",
      predictionTab: "top25",
      checkedPredictions: {},
      selectedBlueprint: "cdc",
      settings: {
        geminiKey: "",
        geminiModel: "gemini-2.5-flash"
      }
    };
  }

  let state = loadState();
  let activeRecognition = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateChrome();
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getAnalysis() {
    return Engine.analyzeResumeAndJD(state.profile);
  }

  function updateChrome() {
    const hasProfile = Boolean(state.profile.resumeText.trim() || state.profile.company.trim());
    const dot = document.querySelector("#sidebarProfilePill .status-dot");
    const pillText = document.getElementById("sidebarProfileText");
    if (hasProfile) {
      dot.classList.add("ready");
      pillText.textContent = `${state.profile.company || "Target"} • ${state.profile.jobTitle || "DE"}`;
    } else {
      dot.classList.remove("ready");
      pillText.textContent = "No profile loaded yet";
    }

    const analysis = getAnalysis();
    const readiness = Engine.computeReadiness(state, analysis);
    document.getElementById("topbarScore").textContent = `${readiness.overall}%`;

    const cdChip = document.getElementById("topbarCountdown");
    const cdText = document.getElementById("topbarDaysLeft");
    if (state.profile.interviewDate) {
      const diff = Math.ceil((new Date(state.profile.interviewDate) - new Date()) / 86400000);
      cdChip.classList.remove("hidden");
      cdText.textContent = diff >= 0 ? `${diff}d to interview` : "Interview date passed";
    } else {
      cdChip.classList.add("hidden");
    }

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === state.currentView);
    });

    const meta = VIEW_META[state.currentView] || VIEW_META.intake;
    document.getElementById("pageTitle").textContent = meta.title;
    document.getElementById("pageSubtitle").textContent = meta.sub;
  }

  function navigate(view) {
    state.currentView = view;
    saveState();
    render();
    document.getElementById("sidebar").classList.remove("open");
  }

  // ---------------- VIEW RENDERERS ----------------

  function extractLegacyDocText(buf) {
    const bytes = new Uint8Array(buf);
    // Check if actually DOCX (ZIP PK header)
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      return null; // caller will route to mammoth
    }
    const asciiHead = new TextDecoder("latin1").decode(bytes.slice(0, 64)).trimStart();
    if (asciiHead.startsWith("{\\rtf")) {
      const rtf = new TextDecoder("latin1").decode(bytes);
      return rtf
        .replace(/\\par[d]?/g, "\n")
        .replace(/\\tab/g, "\t")
        .replace(/\\'[0-9a-fA-F]{2}/g, " ")
        .replace(/\\[a-zA-Z]+-?\d* ?/g, "")
        .replace(/[{}]/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }
    if (/^<(!doctype|html|meta)/i.test(asciiHead)) {
      const html = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      const doc = new DOMParser().parseFromString(html, "text/html");
      return (doc.body?.innerText || doc.body?.textContent || "").trim();
    }

    // Binary OLE2 .doc: extract readable ASCII and UTF-16LE text runs
    const latin = new TextDecoder("latin1").decode(bytes);
    const utf16 = new TextDecoder("utf-16le", { fatal: false }).decode(bytes);
    const noise = /^(Microsoft|WordDocument|Root Entry|SummaryInformation|DocumentSummaryInformation|1Table|0Table|CompObj|Times New Roman|Calibri|Arial|Cambria|Normal|Default Paragraph Font|Table Normal|Heading \d+)$/i;

    const extractRuns = (str) =>
      (str.match(/[\x20-\x7E\r\n\t]{5,}/g) || [])
        .map((s) => s.replace(/\s+/g, " ").trim())
        .filter((s) => s.length >= 5 && /[a-zA-Z]{3,}/.test(s) && !noise.test(s));

    const utf16Runs = extractRuns(utf16);
    const asciiRuns = extractRuns(latin);
    const chosen = utf16Runs.length >= asciiRuns.length ? utf16Runs : asciiRuns;
    return [...new Set(chosen)].join("\n").trim();
  }

  function renderIntake(container) {
    const p = state.profile;
    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Candidate &amp; Target Role Intake</h2>
            <p class="muted">Fill in your details or load a realistic sample profile to explore all 12 coaching modules.</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-ghost btn-sm" id="resetIntakeBtn">↺ Reset Intake</button>
            <button class="btn btn-secondary btn-sm" id="loadSampleBtn">⚡ Load Sample Profile</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label for="companyInput">Target Company</label>
            <input type="text" id="companyInput" value="${esc(p.company)}" placeholder="e.g., Snowflake, Stripe, Capital One, TCS" />
          </div>
          <div class="form-group">
            <label for="companyTypeSelect">Company Category (Step 10 Focus)</label>
            <select id="companyTypeSelect">
              ${Object.keys(KB.companyProfiles).map((ct) => `<option value="${ct}" ${p.companyType === ct ? "selected" : ""}>${ct}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="jobTitleInput">Job Title</label>
            <input type="text" id="jobTitleInput" value="${esc(p.jobTitle)}" placeholder="e.g., Senior Snowflake Data Engineer" />
          </div>
          <div class="form-group">
            <label for="interviewDateInput">Interview Date (Optional)</label>
            <input type="date" id="interviewDateInput" value="${esc(p.interviewDate)}" />
          </div>
          <div class="form-group">
            <label for="totalExpInput">Total Years of Experience</label>
            <input type="number" id="totalExpInput" min="0" max="40" step="0.5" value="${esc(p.totalExp)}" />
          </div>
          <div class="form-group">
            <label for="sfExpInput">Relevant Snowflake Experience (Years)</label>
            <input type="number" id="sfExpInput" min="0" max="20" step="0.5" value="${esc(p.snowflakeExp)}" />
          </div>
        </div>

        <div class="form-group">
          <label>Interview Rounds Known</label>
          <div class="chip-group" id="roundsChips">
            ${ALL_ROUNDS.map((r) => `<button type="button" class="chip-toggle ${p.rounds.includes(r) ? "selected" : ""}" data-round="${r}">${r}</button>`).join("")}
          </div>
        </div>

        <div class="form-group">
          <label>Areas Where You Feel Weak</label>
          <div class="chip-group" id="weakChips">
            ${ALL_WEAK_AREAS.map((w) => `<button type="button" class="chip-toggle ${p.weakAreas.includes(w) ? "selected" : ""}" data-weak="${w}">${w}</button>`).join("")}
          </div>
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label for="resumeFileInput">Upload Resume (.pdf, .doc, .docx) or Paste Below</label>
            <input type="file" id="resumeFileInput" accept=".pdf,.doc,.docx" />
            <span class="muted" id="resumeParseStatus" style="font-size:0.78rem;"></span>
            <textarea id="resumeTextInput" rows="9" placeholder="Paste your resume text here...">${esc(p.resumeText)}</textarea>
          </div>
          <div class="form-group">
            <label for="jdTextInput">Paste Target Job Description</label>
            <textarea id="jdTextInput" rows="11" placeholder="Paste the job description here...">${esc(p.jdText)}</textarea>
          </div>
        </div>

        <div style="display:flex; gap:12px; justify-content:flex-end;">
          <button class="btn btn-primary" id="saveAndAnalyzeBtn">Save Profile &amp; Run Analysis →</button>
        </div>
      </div>
    `;

    container.querySelector("#resetIntakeBtn").onclick = () => {
      state.profile = defaultState().profile;
      saveState();
      render();
    };

    container.querySelector("#loadSampleBtn").onclick = () => {
      state.profile = JSON.parse(JSON.stringify(KB.sampleProfile));
      saveState();
      render();
    };

    container.querySelectorAll("[data-round]").forEach((btn) => {
      btn.onclick = () => {
        const val = btn.dataset.round;
        p.rounds = p.rounds.includes(val) ? p.rounds.filter((x) => x !== val) : [...p.rounds, val];
        btn.classList.toggle("selected");
        saveState();
      };
    });

    container.querySelectorAll("[data-weak]").forEach((btn) => {
      btn.onclick = () => {
        const val = btn.dataset.weak;
        p.weakAreas = p.weakAreas.includes(val) ? p.weakAreas.filter((x) => x !== val) : [...p.weakAreas, val];
        btn.classList.toggle("selected");
        saveState();
      };
    });

    container.querySelector("#resumeFileInput").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const statusEl = container.querySelector("#resumeParseStatus");
      const textArea = container.querySelector("#resumeTextInput");
      const name = file.name.toLowerCase();

      try {
        statusEl.textContent = `⏳ Extracting text from ${file.name}...`;
        if (name.endsWith(".pdf")) {
          if (!window.pdfjsLib) throw new Error("PDF parser failed to load.");
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          const buf = await file.arrayBuffer();
          const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
          let fullText = "";
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map((item) => item.str).join(" ") + "\n";
          }
          textArea.value = fullText.trim();
          statusEl.textContent = `✓ Extracted ${pdf.numPages} PDF page(s) from ${file.name}`;
        } else if (name.endsWith(".docx")) {
          if (!window.mammoth) throw new Error("Word (.docx) parser failed to load.");
          const buf = await file.arrayBuffer();
          const result = await window.mammoth.extractRawText({ arrayBuffer: buf });
          textArea.value = (result.value || "").trim();
          statusEl.textContent = `✓ Extracted text from Word file ${file.name}`;
        } else if (name.endsWith(".doc")) {
          const buf = await file.arrayBuffer();
          const extracted = extractLegacyDocText(buf);
          if (extracted === null && window.mammoth) {
            const result = await window.mammoth.extractRawText({ arrayBuffer: buf });
            textArea.value = (result.value || "").trim();
          } else {
            textArea.value = extracted || "";
          }
          statusEl.textContent = textArea.value
            ? `✓ Extracted text from .doc file ${file.name}`
            : `⚠ Could not find readable text in ${file.name}. Try saving as .docx or .pdf.`;
        } else {
          e.target.value = "";
          statusEl.textContent = "⚠ Unsupported file format. Please upload only .pdf, .doc, or .docx files.";
        }
      } catch (err) {
        statusEl.textContent = `⚠ Could not parse ${file.name}: ${err.message}. You can paste the text below.`;
      }
    };

    container.querySelector("#saveAndAnalyzeBtn").onclick = () => {
      state.profile.company = container.querySelector("#companyInput").value.trim();
      state.profile.companyType = container.querySelector("#companyTypeSelect").value;
      state.profile.jobTitle = container.querySelector("#jobTitleInput").value.trim();
      state.profile.interviewDate = container.querySelector("#interviewDateInput").value;
      state.profile.totalExp = Number(container.querySelector("#totalExpInput").value) || 0;
      state.profile.snowflakeExp = Number(container.querySelector("#sfExpInput").value) || 0;
      state.profile.resumeText = container.querySelector("#resumeTextInput").value;
      state.profile.jdText = container.querySelector("#jdTextInput").value;

      if (state.profile.interviewDate) {
        const daysLeft = Math.ceil((new Date(state.profile.interviewDate) - new Date()) / 86400000);
        state.roadmapDays = daysLeft <= 8 ? 7 : daysLeft <= 18 ? 15 : 30;
      }
      saveState();
      navigate("resume");
    };
  }

  function renderResume(container) {
    const a = getAnalysis();
    container.innerHTML = `
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="stat-card">
          <div class="stat-label">Resume Strength</div>
          <div class="stat-value">${a.resumeStrengthScore}%</div>
          <div class="progress-track"><div class="progress-fill" style="width:${a.resumeStrengthScore}%"></div></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Experience Fit</div>
          <div class="stat-value">${a.experienceFitScore}%</div>
          <div class="progress-track"><div class="progress-fill" style="width:${a.experienceFitScore}%"></div></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Snowflake Match</div>
          <div class="stat-value">${a.snowflakeMatchPct}%</div>
          <div class="progress-track"><div class="progress-fill" style="width:${a.snowflakeMatchPct}%"></div></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">JD Match</div>
          <div class="stat-value">${a.jdMatchPct}%</div>
          <div class="progress-track"><div class="progress-fill" style="width:${a.jdMatchPct}%"></div></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🛡 Resume Risk Detection</h2>
            <span class="badge ${a.riskFlags.length ? "badge-warning" : "badge-success"}">${a.riskFlags.length} Flags</span>
          </div>
          ${
            a.riskFlags.length
              ? `<ul class="clean-list">${a.riskFlags.map((r) => `
                  <li class="list-item">
                    <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                      <strong>${esc(r.title)}</strong>
                      <span class="badge ${r.severity === "High" ? "badge-danger" : "badge-warning"}">${r.severity}</span>
                    </div>
                    <div class="muted">${esc(r.detail)}</div>
                  </li>`).join("")}</ul>`
              : `<p class="muted">No major resume risks detected! All listed skills appear backed by project bullets.</p>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🎯 Likely Questions Based on Your Resume</h2>
          </div>
          <ul class="clean-list">
            ${a.likelyQuestions.map((q, i) => `<li class="list-item"><strong>Q${i + 1}.</strong> ${esc(q)}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="card" style="margin-top:18px;">
        <div class="card-header">
          <h2 class="card-title">Detected Skills &amp; Resume Gaps</h2>
        </div>
        <p><strong>Detected Stack:</strong></p>
        <div class="chip-group" style="margin-bottom:14px;">
          ${a.detectedSkills.map((s) => `<span class="badge badge-info">${esc(s.name)}</span>`).join("") || `<span class="muted">Paste your resume in Step 1 to detect skills.</span>`}
        </div>
        <p><strong>Resume Gaps to Address:</strong></p>
        <ul class="clean-list">
          ${a.resumeGaps.map((g) => `<li class="list-item">⚠ ${esc(g)}</li>`).join("") || `<li class="list-item">✅ Strong alignment with target Snowflake DE profile.</li>`}
        </ul>
      </div>
    `;
  }

  function renderIntel(container) {
    const cp = KB.companyProfiles[state.profile.companyType] || KB.companyProfiles["Product Company"];
    const { patterns, sources } = Engine.buildSearchQueries(state.profile);
    const co = state.profile.company || "Target Company";

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Step 10: Company Focus Strategy — ${esc(state.profile.companyType)}</h2>
            <p class="muted">${esc(cp.advice)}</p>
          </div>
          <span class="badge badge-purple">${esc(co)}</span>
        </div>
        <div class="grid-4" style="margin-top:12px;">
          ${Object.entries(cp.weights).map(([k, v]) => `
            <div class="stat-card">
              <div class="stat-label">${esc(k)}</div>
              <div class="stat-value">${v}%</div>
              <div class="progress-track"><div class="progress-fill" style="width:${v}%"></div></div>
            </div>`).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Step 3: Internet Feedback Mining Agent</h2>
          <span class="badge badge-info">8 Sources</span>
        </div>
        <p class="muted">Click any source below to launch curated interview experience searches for <strong>${esc(co)}</strong>:</p>
        <div style="display:flex; flex-direction:column; gap:14px; margin-top:12px;">
          ${patterns.map((pat) => `
            <div class="list-item">
              <div style="font-weight:600; margin-bottom:8px;">🔎 "${esc(pat)}"</div>
              <div class="chip-group">
                ${sources.map((src) => `<a class="btn btn-secondary btn-sm" href="${src.url(pat)}" target="_blank" rel="noopener noreferrer">${src.name} ↗</a>`).join("")}
              </div>
            </div>`).join("")}
        </div>
      </div>
    `;
  }

  function renderGaps(container) {
    const { skillGaps } = getAnalysis();
    const renderBucket = (title, badgeClass, items, emptyMsg) => `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${title}</h2>
          <span class="badge ${badgeClass}">${items.length}</span>
        </div>
        ${
          items.length
            ? `<ul class="clean-list">${items.map((s) => `<li class="list-item"><strong>${esc(s.name)}</strong> <span class="muted">(${esc(s.category)})</span></li>`).join("")}</ul>`
            : `<p class="muted">${emptyMsg}</p>`
        }
      </div>
    `;

    container.innerHTML = `
      <div class="grid-2">
        ${renderBucket("🚨 Critical Skills Missing (From JD)", "badge-danger", skillGaps.criticalMissing, "No critical JD skills missing!")}
        ${renderBucket("🔥 High Priority Topics", "badge-warning", skillGaps.highPriority, "All high-priority Snowflake topics covered.")}
        ${renderBucket("⚡ Medium Priority Topics", "badge-info", skillGaps.mediumPriority, "None")}
        ${renderBucket("📌 Low Priority Topics", "badge-purple", skillGaps.lowPriority, "None")}
      </div>
    `;
  }

  function renderRoadmap(container) {
    const plan = Engine.generateRoadmap(state.profile, state.roadmapDays);
    const doneCount = plan.filter((d) => state.roadmapDone[`${state.roadmapDays}-${d.day}`]).length;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Personalized Study Plan (${doneCount}/${plan.length} Days Completed)</h2>
            <p class="muted">Switch between 7-Day Sprint, 15-Day Balanced, or 30-Day Mastery plans.</p>
          </div>
          <div class="tabs" style="margin:0;">
            ${[7, 15, 30].map((d) => `<button class="tab-btn ${state.roadmapDays === d ? "active" : ""}" data-days="${d}">${d} Days</button>`).join("")}
          </div>
        </div>
        <div class="progress-track" style="margin-bottom:16px;">
          <div class="progress-fill" style="width:${Math.round((doneCount / plan.length) * 100)}%"></div>
        </div>

        <ul class="clean-list">
          ${plan.map((item) => {
            const key = `${state.roadmapDays}-${item.day}`;
            const checked = Boolean(state.roadmapDone[key]);
            return `
              <li class="list-item" style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                <label style="display:flex; gap:12px; align-items:flex-start; cursor:pointer; font-weight:400;">
                  <input type="checkbox" data-rkey="${key}" ${checked ? "checked" : ""} style="width:auto; margin-top:4px;" />
                  <div>
                    <div><strong>Day ${item.day}: ${esc(item.title)}</strong> <span class="badge badge-info">${item.phase}</span></div>
                    <div class="muted" style="margin-top:4px;">Topics: ${item.topics.map(esc).join(" • ")}</div>
                    <div class="muted" style="font-size:0.8rem; margin-top:2px;">Practice: ${item.practiceCount} Questions | Mock Interview: ${item.mockMinutes} mins</div>
                  </div>
                </label>
              </li>`;
          }).join("")}
        </ul>
      </div>
    `;

    container.querySelectorAll("[data-days]").forEach((btn) => {
      btn.onclick = () => {
        state.roadmapDays = Number(btn.dataset.days);
        saveState();
        render();
      };
    });

    container.querySelectorAll("[data-rkey]").forEach((cb) => {
      cb.onchange = () => {
        state.roadmapDone[cb.dataset.rkey] = cb.checked;
        saveState();
        render();
      };
    });
  }

  function renderTMAY(container) {
    const tmay = Engine.generateTMAY(state.profile, getAnalysis());
    const active = tmay[state.tmayTab] || tmay.twoMin;
    const fullScript = active.sections.map((s) => `${s.title}:\n${s.text}`).join("\n\n");

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="tabs" style="margin:0;">
            <button class="tab-btn ${state.tmayTab === "twoMin" ? "active" : ""}" data-tmay="twoMin">2-Min (HR)</button>
            <button class="tab-btn ${state.tmayTab === "fiveMin" ? "active" : ""}" data-tmay="fiveMin">5-Min (Manager)</button>
            <button class="tab-btn ${state.tmayTab === "tenMin" ? "active" : ""}" data-tmay="tenMin">10-Min (Senior Tech)</button>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-secondary btn-sm" id="speakTmayBtn">🔊 Listen</button>
            <button class="btn btn-primary btn-sm" id="copyTmayBtn">📋 Copy Script</button>
          </div>
        </div>
        <h3 style="margin:0 0 12px;">${esc(active.label)}</h3>
        <ul class="clean-list">
          ${active.sections.map((s) => `
            <li class="list-item">
              <div style="color:var(--accent); font-weight:600; font-size:0.85rem; margin-bottom:4px;">${esc(s.title)}</div>
              <div>${esc(s.text)}</div>
            </li>`).join("")}
        </ul>
      </div>
    `;

    container.querySelectorAll("[data-tmay]").forEach((btn) => {
      btn.onclick = () => {
        state.tmayTab = btn.dataset.tmay;
        saveState();
        render();
      };
    });

    container.querySelector("#copyTmayBtn").onclick = () => {
      navigator.clipboard?.writeText(fullScript);
      container.querySelector("#copyTmayBtn").textContent = "✓ Copied!";
    };

    container.querySelector("#speakTmayBtn").onclick = () => {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(fullScript);
      window.speechSynthesis.speak(utter);
    };
  }

  function renderPractice(container) {
    const topicQs = KB.adaptiveQuestions[state.practiceTopic]?.[state.practiceLevel] || [];

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Choose Topic &amp; Adaptive Difficulty</h2>
        </div>
        <div class="tabs">
          ${TOPICS.map((t) => `<button class="tab-btn ${state.practiceTopic === t ? "active" : ""}" data-topic="${t}">${t}</button>`).join("")}
        </div>
        <div class="tabs">
          ${LEVELS.map((l) => `<button class="tab-btn ${state.practiceLevel === l ? "active" : ""}" data-level="${l}">${l}</button>`).join("")}
        </div>

        ${topicQs.map((item, idx) => {
          const qKey = `${state.practiceTopic}-${state.practiceLevel}-${idx}`;
          const done = Boolean(state.practicedQuestions[qKey]);
          return `
            <div class="qa-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                <div>
                  <span class="badge ${state.practiceLevel === "Easy" ? "badge-success" : state.practiceLevel === "Hard" ? "badge-warning" : "badge-danger"}">${state.practiceLevel}</span>
                  <div style="font-weight:600; margin-top:6px;">${esc(item.q)}</div>
                </div>
                <button class="btn btn-sm ${done ? "btn-primary" : "btn-ghost"}" data-markq="${qKey}">${done ? "✓ Mastered" : "Mark Mastered"}</button>
              </div>
              <details style="margin-top:10px;">
                <summary style="cursor:pointer; color:var(--accent); font-size:0.85rem; font-weight:600;">Reveal Model Answer</summary>
                <div class="qa-answer">${esc(item.a)}</div>
              </details>
            </div>`;
        }).join("")}
      </div>
    `;

    container.querySelectorAll("[data-topic]").forEach((b) => {
      b.onclick = () => { state.practiceTopic = b.dataset.topic; saveState(); render(); };
    });
    container.querySelectorAll("[data-level]").forEach((b) => {
      b.onclick = () => { state.practiceLevel = b.dataset.level; saveState(); render(); };
    });
    container.querySelectorAll("[data-markq]").forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.markq;
        state.practicedQuestions[k] = !state.practicedQuestions[k];
        saveState();
        render();
      };
    });
  }

  function renderMock(container) {
    const rounds = [
      "Round 1: Resume Discussion",
      "Round 2: Technical Questions",
      "Round 3: Scenario Questions",
      "Round 4: System Design",
      "Round 5: Managerial / Behavioral"
    ];
    const persona = KB.personas[state.mockPersona];

    if (!state.mockHistory.length) {
      state.mockHistory.push({
        role: "interviewer",
        text: `[${state.mockPersona}] ${persona.intro} Let's start ${state.mockRound}: Tell me about a high-impact Snowflake pipeline or optimization you owned recently.`
      });
    }

    container.innerHTML = `
      <div class="card">
        <div class="grid-2">
          <div class="form-group">
            <label for="personaSelect">AI Interviewer Persona</label>
            <select id="personaSelect">
              ${Object.keys(KB.personas).map((p) => `<option value="${p}" ${state.mockPersona === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
            <span class="muted" style="font-size:0.78rem;">${esc(persona.style)}</span>
          </div>
          <div class="form-group">
            <label for="roundSelect">Interview Round</label>
            <select id="roundSelect">
              ${rounds.map((r) => `<option value="${r}" ${state.mockRound === r ? "selected" : ""}>${r}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="chat-box" id="mockChatBox">
          ${state.mockHistory.map((m) => {
            if (m.role === "interviewer") return `<div class="msg msg-interviewer"><strong>Interviewer:</strong> ${esc(m.text)}${m.sourceUrl ? ` <a href="${esc(m.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-size:0.78rem;">[${esc(m.origin || "Live Source")} ↗]</a>` : ""}</div>`;
            if (m.role === "candidate") return `<div class="msg msg-candidate"><strong>You:</strong> ${esc(m.text)}</div>`;
            const e = m.eval;
            const verdictBadge = e.verdict === "Strong"
              ? `<span class="badge badge-success">Strong</span>`
              : e.verdict === "Incomplete"
              ? `<span class="badge badge-warning">Incomplete</span>`
              : e.verdict
              ? `<span class="badge badge-danger">${esc(e.verdict)}</span>`
              : "";
            return `
              <div class="msg msg-eval">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <div><strong>📊 Instant Evaluation</strong> <span class="muted">(${esc(e.personaNote)})</span></div>
                  ${verdictBadge}
                </div>
                <div style="margin:6px 0;">Communication: <strong>${e.communication}%</strong> • Technical Depth: <strong>${e.technicalDepth}%</strong> • Confidence: <strong>${e.confidence}%</strong></div>
                ${e.properAnswer ? `<div style="margin:8px 0; padding:10px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.4);"><strong>✅ Proper Answer (Based on Your Response):</strong> ${esc(e.properAnswer)}</div>` : ""}
                <div><strong>Improvements:</strong> ${e.improvements.map(esc).join(" | ")}</div>
                ${e.star ? `<div style="margin-top:6px;"><strong>STAR Check:</strong> S: ${esc(e.star.Situation)} | T: ${esc(e.star.Task)} | A: ${esc(e.star.Action)} | R: ${esc(e.star.Result)}</div>` : ""}
              </div>`;
          }).join("")}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" id="fetchLiveQBtn">🌐 Fetch Dynamic Question (Internet)</button>
            <button class="btn btn-ghost btn-sm" id="loadBackupQBtn">📦 Load Server Backup Set</button>
          </div>
          <span class="muted" id="dynamicSourceStatus" style="font-size:0.78rem;">${esc(state.dynamicSourceInfo || "Ready to fetch profile/JD-tailored questions")}</span>
        </div>

        <div class="form-group">
          <textarea id="mockAnswerInput" rows="3" placeholder="Type your answer or use Voice Mic..."></textarea>
        </div>
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; gap:8px;">
            <button class="btn btn-secondary" id="voiceMicBtn">🎙 Start Voice Answer</button>
            <button class="btn btn-ghost" id="resetMockBtn">↺ New Session</button>
          </div>
          <button class="btn btn-primary" id="submitMockBtn">Submit Answer &amp; Score →</button>
        </div>
      </div>
    `;

    const chatBox = container.querySelector("#mockChatBox");
    chatBox.scrollTop = chatBox.scrollHeight;

    container.querySelector("#personaSelect").onchange = (e) => {
      state.mockPersona = e.target.value;
      saveState();
      render();
    };
    container.querySelector("#roundSelect").onchange = (e) => {
      state.mockRound = e.target.value;
      state.mockHistory.push({
        role: "interviewer",
        text: `Moving to ${state.mockRound}. ${
          state.mockRound.includes("Behavioral")
            ? "Tell me about a time a production pipeline failed right before an executive deadline. Use STAR."
            : state.mockRound.includes("System Design")
            ? "Design a 10TB/day near real-time Snowflake architecture with <1 minute reporting latency."
            : "Explain how micro-partition pruning and clustering keys work together in Snowflake."
        }`
      });
      saveState();
      render();
    };

    container.querySelector("#resetMockBtn").onclick = () => {
      state.mockHistory = [];
      saveState();
      render();
    };

    container.querySelector("#fetchLiveQBtn").onclick = async () => {
      const btn = container.querySelector("#fetchLiveQBtn");
      btn.disabled = true;
      btn.textContent = "⏳ Fetching from Internet...";
      const res = await Engine.fetchDynamicMockQuestions(
        state.profile,
        getAnalysis(),
        state.mockRound,
        state.mockPersona,
        state.settings
      );
      if (res.questions && res.questions.length) {
        const pick = res.questions[Math.floor(Math.random() * res.questions.length)];
        state.dynamicQuestions = res.questions;
        state.dynamicSourceInfo = `Source: ${res.source}${res.kvBackedUp ? " (Previous set backed up on server KV)" : ""}`;
        state.mockHistory.push({
          role: "interviewer",
          text: pick.question,
          sourceUrl: pick.sourceUrl,
          origin: pick.origin
        });
      } else {
        state.dynamicSourceInfo = "Could not reach internet or backup; using built-in question.";
      }
      saveState();
      render();
    };

    container.querySelector("#loadBackupQBtn").onclick = async () => {
      const data = await Engine.fetchServerBackupQuestions(state.profile);
      const backupSet = data.backup || data.latest;
      if (backupSet && Array.isArray(backupSet.questions) && backupSet.questions.length) {
        const pick = backupSet.questions[Math.floor(Math.random() * backupSet.questions.length)];
        state.dynamicSourceInfo = `Loaded backed-up question (${data.kvConfigured ? "Server KV" : "Local Backup"} from ${new Date(backupSet.timestamp).toLocaleString()})`;
        state.mockHistory.push({
          role: "interviewer",
          text: `[Backup] ${pick.question}`,
          sourceUrl: pick.sourceUrl,
          origin: pick.origin || "Backup"
        });
        saveState();
        render();
      } else {
        alert("No previous question set backed up yet. Fetch a live question first!");
      }
    };

    const micBtn = container.querySelector("#voiceMicBtn");
    micBtn.onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        alert("Speech Recognition is not supported in this browser. Please type your answer.");
        return;
      }
      if (activeRecognition) {
        activeRecognition.stop();
        activeRecognition = null;
        micBtn.textContent = "🎙 Start Voice Answer";
        return;
      }
      activeRecognition = new SR();
      activeRecognition.continuous = true;
      activeRecognition.interimResults = true;
      micBtn.innerHTML = `<span class="voice-pulse"></span> Listening... (Click to Stop)`;
      activeRecognition.onresult = (ev) => {
        let transcript = "";
        for (let i = 0; i < ev.results.length; i++) transcript += ev.results[i][0].transcript + " ";
        container.querySelector("#mockAnswerInput").value = transcript.trim();
      };
      activeRecognition.onend = () => {
        activeRecognition = null;
        micBtn.textContent = "🎙 Start Voice Answer";
      };
      activeRecognition.start();
    };

    container.querySelector("#submitMockBtn").onclick = async () => {
      const ans = container.querySelector("#mockAnswerInput").value.trim();
      if (!ans) return;
      const lastQ = [...state.mockHistory].reverse().find((m) => m.role === "interviewer")?.text || "Snowflake Question";
      state.mockHistory.push({ role: "candidate", text: ans });

      let evaluation;
      if (state.settings.geminiKey) {
        try {
          evaluation = await Engine.evaluateAnswerWithGemini(
            state.settings.geminiKey,
            state.settings.geminiModel,
            lastQ,
            ans,
            state.mockRound,
            state.mockPersona
          );
        } catch {
          evaluation = Engine.evaluateAnswerLocally(lastQ, ans, state.mockRound, state.mockPersona);
        }
      } else {
        evaluation = Engine.evaluateAnswerLocally(lastQ, ans, state.mockRound, state.mockPersona);
      }

      state.mockHistory.push({ role: "eval", eval: evaluation });
      state.mockHistory.push({ role: "interviewer", text: evaluation.followUp });
      saveState();
      render();
    };
  }

  function renderPredictions(container) {
    const isTop = state.predictionTab === "top25";
    const list = isTop ? KB.predictions.top25 : KB.predictions.rareDangerous;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="tabs" style="margin:0;">
            <button class="tab-btn ${isTop ? "active" : ""}" data-ptab="top25">Top 25 Most Likely</button>
            <button class="tab-btn ${!isTop ? "active" : ""}" data-ptab="rare">Rare but Dangerous (${KB.predictions.rareDangerous.length})</button>
          </div>
        </div>
        <ul class="clean-list">
          ${list.map((q, idx) => {
            const key = `${state.predictionTab}-${idx}`;
            const checked = Boolean(state.checkedPredictions[key]);
            return `
              <li class="list-item">
                <label style="display:flex; gap:10px; align-items:center; cursor:pointer; font-weight:400;">
                  <input type="checkbox" data-pkey="${key}" ${checked ? "checked" : ""} style="width:auto;" />
                  <span><strong>#${idx + 1}</strong> ${esc(q)}</span>
                </label>
              </li>`;
          }).join("")}
        </ul>
      </div>
    `;

    container.querySelectorAll("[data-ptab]").forEach((b) => {
      b.onclick = () => { state.predictionTab = b.dataset.ptab; saveState(); render(); };
    });
    container.querySelectorAll("[data-pkey]").forEach((cb) => {
      cb.onchange = () => { state.checkedPredictions[cb.dataset.pkey] = cb.checked; saveState(); };
    });
  }

  function renderSysDesign(container) {
    const bp = KB.systemDesignBlueprints.find((b) => b.id === state.selectedBlueprint) || KB.systemDesignBlueprints[0];
    container.innerHTML = `
      <div class="card">
        <div class="tabs">
          ${KB.systemDesignBlueprints.map((b) => `<button class="tab-btn ${b.id === bp.id ? "active" : ""}" data-bp="${b.id}">${esc(b.title.split("(")[0].trim())}</button>`).join("")}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <h2 class="card-title">${esc(bp.title)}</h2>
          <span class="badge badge-info">Target SLA: ${esc(bp.sla)}</span>
        </div>

        <div class="arch-flow">
          ${bp.flow.map((node, i) => `<div class="arch-node">${esc(node)}</div>${i < bp.flow.length - 1 ? `<span class="arch-arrow">→</span>` : ""}`).join("")}
        </div>

        <div class="grid-2">
          <div>
            <h4>Key Architectural Decisions</h4>
            <ul class="clean-list">${bp.keyDecisions.map((d) => `<li class="list-item">✅ ${esc(d)}</li>`).join("")}</ul>
          </div>
          <div>
            <h4>Common Pitfalls to Mention</h4>
            <ul class="clean-list">${bp.pitfalls.map((p) => `<li class="list-item">⚠ ${esc(p)}</li>`).join("")}</ul>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-bp]").forEach((b) => {
      b.onclick = () => { state.selectedBlueprint = b.dataset.bp; saveState(); render(); };
    });
  }

  function renderRevision(container) {
    const rn = KB.revisionNotes;
    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Last Night Before Interview — Cheat Sheet</h2>
          <button class="btn btn-primary btn-sm" id="printNotesBtn">🖨 Print / Save PDF</button>
        </div>
        <div class="grid-3">
          <div>
            <h4>25 Snowflake Concepts</h4>
            <ul class="clean-list">${rn.snowflake25.map((x) => `<li class="list-item" style="font-size:0.83rem;">${esc(x)}</li>`).join("")}</ul>
          </div>
          <div>
            <h4>20 SQL Topics</h4>
            <ul class="clean-list">${rn.sql20.map((x) => `<li class="list-item" style="font-size:0.83rem;">${esc(x)}</li>`).join("")}</ul>
          </div>
          <div>
            <h4>10 System Design Patterns</h4>
            <ul class="clean-list">${rn.patterns10.map((x) => `<li class="list-item" style="font-size:0.83rem;">${esc(x)}</li>`).join("")}</ul>
          </div>
        </div>
      </div>
    `;
    container.querySelector("#printNotesBtn").onclick = () => window.print();
  }

  function renderDashboard(container) {
    const analysis = getAnalysis();
    const r = Engine.computeReadiness(state, analysis);

    container.innerHTML = `
      <div class="grid-2">
        <div class="card" style="display:flex; align-items:center; gap:24px;">
          <svg width="130" height="130" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="50" fill="none" stroke="#1e293b" stroke-width="12" />
            <circle cx="60" cy="60" r="50" fill="none" stroke="#29b5e8" stroke-width="12"
              stroke-dasharray="${Math.round((r.overall / 100) * 314)} 314"
              stroke-linecap="round" transform="rotate(-90 60 60)" />
            <text x="60" y="66" text-anchor="middle" fill="#fff" font-size="22" font-weight="700">${r.overall}%</text>
          </svg>
          <div>
            <h2 class="card-title" style="font-size:1.25rem;">Interview Readiness Score</h2>
            <p class="muted">Target: <strong>${esc(state.profile.company || "Not set")}</strong> (${esc(state.profile.companyType)})</p>
            <div><strong>Recommended Focus:</strong> <span class="badge badge-warning">${r.recommendedFocus.map(esc).join(" & ")}</span></div>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title" style="margin-bottom:12px;">Domain Breakdown</h2>
          ${Object.entries(r.domainScores).map(([domain, score]) => `
            <div style="margin-bottom:10px;">
              <div style="display:flex; justify-content:space-between; font-size:0.86rem;">
                <span>${esc(domain)}</span><strong>${score}%</strong>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${score}%"></div></div>
            </div>`).join("")}
        </div>
      </div>
    `;
  }

  function render() {
    updateChrome();
    const container = document.getElementById("viewContainer");
    const map = {
      intake: renderIntake,
      resume: renderResume,
      intel: renderIntel,
      gaps: renderGaps,
      roadmap: renderRoadmap,
      tmay: renderTMAY,
      practice: renderPractice,
      mock: renderMock,
      predictions: renderPredictions,
      sysdesign: renderSysDesign,
      revision: renderRevision,
      dashboard: renderDashboard
    };
    (map[state.currentView] || renderIntake)(container);
  }

  // Global Listeners
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.onclick = () => navigate(btn.dataset.view);
  });

  document.getElementById("mobileMenuBtn").onclick = () => {
    document.getElementById("sidebar").classList.toggle("open");
  };

  document.getElementById("completeResetBtn").onclick = () => {
    const preservedSettings = { ...state.settings };
    state = defaultState();
    state.settings = preservedSettings;
    saveState();
    render();
  };

  const modal = document.getElementById("settingsModal");
  document.getElementById("openSettingsBtn").onclick = () => {
    document.getElementById("geminiKeyInput").value = state.settings.geminiKey || "";
    document.getElementById("geminiModelSelect").value = state.settings.geminiModel || "gemini-2.5-flash";
    modal.classList.remove("hidden");
  };
  document.getElementById("closeSettingsBtn").onclick = () => modal.classList.add("hidden");
  document.getElementById("saveSettingsBtn").onclick = () => {
    state.settings.geminiKey = document.getElementById("geminiKeyInput").value.trim();
    state.settings.geminiModel = document.getElementById("geminiModelSelect").value;
    saveState();
    modal.classList.add("hidden");
  };
  document.getElementById("clearDataBtn").onclick = () => {
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState();
    modal.classList.add("hidden");
    render();
  };

  render();

  // ---------------- 3-SCREEN CONCURRENCY GUARD & 30-MIN IDLE LOOP ----------------
  const TAB_SESSION_KEY = "snowprep_tab_session_id";
  const IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
  const HEARTBEAT_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes

  function newSessionId() {
    return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  // Duplicated tabs clone sessionStorage but reset window.name; detect and assign a fresh ID
  let tabSessionId = sessionStorage.getItem(TAB_SESSION_KEY);
  const expectedWindowName = tabSessionId ? `snowprep:${tabSessionId}` : "";
  if (!tabSessionId || window.name !== expectedWindowName) {
    tabSessionId = newSessionId();
    sessionStorage.setItem(TAB_SESSION_KEY, tabSessionId);
  }
  window.name = `snowprep:${tabSessionId}`;

  // Belt-and-suspenders: if another live tab in this browser already owns this ID, fork a new one
  if ("BroadcastChannel" in window) {
    const bc = new BroadcastChannel("snowprep_tab_presence");
    bc.onmessage = (ev) => {
      if (ev.data?.type === "ping" && ev.data.id === tabSessionId) {
        bc.postMessage({ type: "pong", id: tabSessionId });
      } else if (ev.data?.type === "pong" && ev.data.id === tabSessionId) {
        tabSessionId = newSessionId();
        sessionStorage.setItem(TAB_SESSION_KEY, tabSessionId);
        window.name = `snowprep:${tabSessionId}`;
        claimSession();
      }
    };
    bc.postMessage({ type: "ping", id: tabSessionId });
  }

  let sessionLocked = false;
  let lastActivityAt = Date.now();
  let lastHeartbeatAt = 0;

  function showSessionLock(reason, detail) {
    sessionLocked = true;
    let overlay = document.getElementById("sessionLockOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "sessionLockOverlay";
      overlay.className = "session-lock-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = `
      <div class="session-lock-card">
        <div class="session-lock-icon">🔒</div>
        <h2 style="margin:0 0 8px;">${esc(reason)}</h2>
        <p class="muted" style="margin:0 0 18px;">${esc(detail)}</p>
        <button class="btn btn-primary" id="rejoinSessionBtn">↻ Retry / Rejoin Session</button>
      </div>
    `;
    overlay.querySelector("#rejoinSessionBtn").onclick = async () => {
      const btn = overlay.querySelector("#rejoinSessionBtn");
      btn.disabled = true;
      btn.textContent = "Checking available slot...";
      lastActivityAt = Date.now();
      const ok = await claimSession();
      if (!ok) {
        btn.disabled = false;
        btn.textContent = "↻ Retry / Rejoin Session";
      }
    };
  }

  function hideSessionLock() {
    sessionLocked = false;
    const overlay = document.getElementById("sessionLockOverlay");
    if (overlay) overlay.remove();
  }

  async function claimSession() {
    if (window.location.protocol === "file:") return true;
    try {
      const res = await fetch("/api/session/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: tabSessionId })
      });
      if (res.status === 429) {
        showSessionLock(
          "Maximum 3 Active Screens Reached",
          "SnowPrep AI is already open on 3 other tabs, browsers, or devices. Close one of them (or wait for 30 minutes of inactivity) and click Retry."
        );
        return false;
      }
      if (res.ok) {
        lastHeartbeatAt = Date.now();
        hideSessionLock();
        return true;
      }
    } catch {
      // If offline/unreachable, allow cached PWA shell to work locally
    }
    return true;
  }

  function releaseSessionBeacon() {
    if (window.location.protocol === "file:" || !navigator.sendBeacon) return;
    const blob = new Blob([JSON.stringify({ sessionId: tabSessionId })], { type: "application/json" });
    navigator.sendBeacon("/api/session/release", blob);
  }

  async function releaseSessionNow() {
    if (window.location.protocol === "file:") return;
    try {
      await fetch("/api/session/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: tabSessionId })
      });
    } catch {
      // ignore
    }
  }

  ["mousemove", "keydown", "click", "scroll", "touchstart"].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (!sessionLocked) lastActivityAt = Date.now();
    }, { passive: true });
  });

  setInterval(async () => {
    if (sessionLocked || window.location.protocol === "file:") return;
    const now = Date.now();
    if (now - lastActivityAt >= IDLE_LIMIT_MS) {
      await releaseSessionNow();
      showSessionLock(
        "Session Released Due to Inactivity",
        "You were inactive for more than 30 minutes, so your slot was freed for other screens. Click below to rejoin if a slot (max 3) is available."
      );
      return;
    }
    if (now - lastHeartbeatAt >= HEARTBEAT_INTERVAL_MS && lastActivityAt > lastHeartbeatAt) {
      try {
        const res = await fetch("/api/session/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: tabSessionId })
        });
        if (res.status === 429) {
          showSessionLock(
            "Session Expired — 3/3 Screens Active",
            "Your slot expired and 3 other screens are currently active. Close another screen and click Retry."
          );
        } else if (res.ok) {
          lastHeartbeatAt = now;
        }
      } catch {
        // ignore transient network errors
      }
    }
  }, 30000);

  window.addEventListener("pagehide", releaseSessionBeacon);
  claimSession();

  // PWA Service Worker & Install Prompt
  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }

  let deferredInstallPrompt = null;
  const installBtn = document.getElementById("installPwaBtn");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn) installBtn.classList.remove("hidden");
  });
  if (installBtn) {
    installBtn.onclick = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installBtn.classList.add("hidden");
    };
  }
})();
