// worker-performance.js — Self-contained Performance brief + 7-framework engine

const PERF_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const PERF_PLATFORM_CATALOG = {
  meta: {
    id: "meta",
    label: "Meta (FB / IG)",
    formats: [
      { id: "meta_feed_primary", label: "Feed Primary Text", limit: 125, note: "Visible before 'See More' on mobile" },
      { id: "meta_feed_headline", label: "Feed Headline", limit: 40, note: "IG / general (27 chars safe for FB Feed)" },
      { id: "meta_reels_primary", label: "Reels Primary Text", limit: 44, note: "40 FB Reels / 44–72 IG Reels visible" }
    ]
  },
  google: {
    id: "google",
    label: "Google Ads",
    formats: [
      { id: "google_rsa_headline", label: "RSA Headline", limit: 30, note: "Hard cap; up to 15 headlines" },
      { id: "google_rsa_desc", label: "RSA Description", limit: 90, note: "Hard cap; up to 4 descriptions" },
      { id: "google_dg_headline", label: "Demand Gen Headline", limit: 40, note: "Hard cap (keep ≥1 ≤30 for Display)" }
    ]
  },
  linkedin: {
    id: "linkedin",
    label: "LinkedIn Ads",
    formats: [
      { id: "linkedin_intro", label: "Single Image / Doc Intro", limit: 150, note: "Visible before truncation (3,000 max)" },
      { id: "linkedin_headline", label: "Ad Headline", limit: 70, note: "Hard cap; no expansion" },
      { id: "linkedin_message_subject", label: "Message Ad Subject", limit: 60, note: "InMail / Message Ad subject line" }
    ]
  },
  youtube: {
    id: "youtube",
    label: "YouTube Ads",
    formats: [
      { id: "youtube_shorts_headline", label: "Shorts / In-Feed Headline", limit: 40, note: "2-line feed & Shorts-safe headline" },
      { id: "youtube_video_desc", label: "Video Description Line", limit: 35, note: "Single line (2×35 max on Shorts/In-Feed)" },
      { id: "youtube_bumper_headline", label: "In-Stream / Bumper Headline", limit: 15, note: "Hard cap for 6s bumper & in-stream" }
    ]
  },
  x: {
    id: "x",
    label: "X (Twitter) Ads",
    formats: [
      { id: "x_post_copy", label: "Promoted Post Copy", limit: 257, note: "280 max minus 23-char link" },
      { id: "x_card_headline", label: "Website Card Headline", limit: 70, note: "Hard cap (50 safe on mobile)" },
      { id: "x_poll_option", label: "Poll Option", limit: 25, note: "Hard cap per option (2–4 options)" }
    ]
  }
};

export const PERF_FRAMEWORKS = [
  "PAS (Problem-Agitate-Solve)",
  "AIDA (Attention-Interest-Desire-Action)",
  "Before-After-Bridge (BAB)",
  "Hook-Story-Offer (HSO)",
  "4U (Useful-Urgent-Unique-Ultra-specific)",
  "Curiosity Gap",
  "Contrarian Insight"
];

const PERF_SEEDS = [104729, 223107, 339811, 482911, 551029, 618403, 742913, 809117];

// Explicit mention regexes — avoids false positives like "Google Docs" or "Google Sheets"
const PLATFORM_DETECT_RE = {
  meta: /\b(meta|facebook|fb\s+ads?|instagram|ig\s+ads?|reels)\b/i,
  google: /\b(google\s*ads?|google\s+search|adwords|rsa|responsive\s+search|pmax|performance\s+max|demand\s+gen|search\s+ads?)\b|\bgoogle\b(?!\s*(?:docs?|sheets?|drive|analytics|workspace|meet|slides|calendar|tag|fonts|chrome|maps|apps?\s+script))/i,
  linkedin: /\b(linkedin|inmail)\b/i,
  youtube: /\b(youtube|yt\s+ads?|shorts)\b/i,
  x: /\b(twitter|x\.com|promoted\s+posts?|x\s+ads?|x\s+threads?)\b|\bX\b(?=\s*[,/&()–—-]|\s+and\b|\s+ads?\b|$)/
};

const SLOP_PATTERNS = [
  /\b(delve|unlock|unleash|elevate|game-changer|seamless|tapestry|testament|realm|embark|leverage|harness|cutting-edge|revolutionize|skyrocket|next-gen|synergy|empowering|world-class)\b/i,
  /in today['’]s fast-paced world/i,
  /\blet['’]s dive in\b/i,
  /\[insert[^\]]*\]|\{\{[^}]+\}\}|<\s*(?:brand|product|offer|cta)[^>]*>/i
];

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...PERF_CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" }
  });
}

function getModels(env) {
  return {
    writer: env?.AI_WRITER_MODEL || "@cf/google/gemma-4-26b-a4b-it",
    judge: env?.AI_JUDGE_MODEL || "@cf/meta/llama-3.1-8b-instruct-fp8-fast"
  };
}

function extractModelText(res) {
  if (typeof res === "string") return res;
  if (typeof res?.response === "string") return res.response;
  if (typeof res?.result?.response === "string") return res.result.response;
  if (typeof res?.result === "string") return res.result;
  if (typeof res?.choices?.[0]?.message?.content === "string") return res.choices[0].message.content;
  return "";
}

function safeParseJson(raw) {
  if (!raw) return null;
  let cleaned = String(raw).trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {}

  const start = cleaned.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inStr = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && inStr) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(cleaned.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function detectExplicitPlatforms(rawText, snapshotPlatforms) {
  const source = `${rawText || ""}\n${(snapshotPlatforms || []).join(", ")}`;
  const hits = [];
  for (const [key, re] of Object.entries(PLATFORM_DETECT_RE)) {
    if (re.test(source)) hits.push(key);
  }
  return hits;
}

function sanitizeHookText(text) {
  return String(text || "")
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function trimCleanlyToLimit(text, limit) {
  const clean = sanitizeHookText(text);
  if (clean.length <= limit) return clean;
  const sliced = clean.slice(0, limit);
  const lastSpace = sliced.lastIndexOf(" ");
  let out = lastSpace > Math.floor(limit * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  out = out.replace(/[\s,;:–—-]+$/g, "").trim();
  return out;
}

function runRegexGate(text, charLimit, seenSet) {
  const clean = sanitizeHookText(text);
  if (!clean) return { pass: false, reason: "Empty output" };
  if (/^\s*[\[{]/.test(clean) && /[\]}]\s*$/.test(clean)) {
    return { pass: false, reason: "Raw JSON leak" };
  }
  if (clean.length > charLimit) {
    return { pass: false, reason: `Over cap (${clean.length}/${charLimit})` };
  }
  const minFloor = charLimit <= 25 ? Math.min(6, charLimit) : Math.max(10, Math.floor(charLimit * 0.35));
  if (clean.length < minFloor) {
    return { pass: false, reason: `Too short (${clean.length}/${charLimit})` };
  }
  const boldCount = (clean.match(/\*\*/g) || []).length;
  if (boldCount % 2 !== 0) {
    return { pass: false, reason: "Unclosed markdown bold" };
  }
  for (const re of SLOP_PATTERNS) {
    const m = clean.match(re);
    if (m) return { pass: false, reason: `Banned phrase: "${m[0]}"` };
  }
  const norm = clean.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (seenSet && seenSet.has(norm)) {
    return { pass: false, reason: "Duplicate variation" };
  }
  if (seenSet) seenSet.add(norm);
  return { pass: true, reason: "ok" };
}

async function runBatchedLlamaJudge(env, judgeModel, items, format) {
  if (!items.length) return { verdicts: new Map(), warning: "" };

  const judgeSystem = [
    "You are a strict copy-editing QA gate. Inspect ONLY grammar, sentence completeness, syntax, and obvious typos.",
    "Do NOT reject short headlines for lacking periods, and do NOT critique creative style.",
    `Target placement: ${format.platformLabel} — ${format.formatLabel} (max ${format.charLimit} chars).`,
    "Return ONLY raw JSON (no markdown fences) matching:",
    '{"results":[{"id":1,"pass":true,"reason":"ok"}]}'
  ].join("\n");

  try {
    const res = await env.AI.run(judgeModel, {
      messages: [
        { role: "system", content: judgeSystem },
        {
          role: "user",
          content: JSON.stringify(items.map((it) => ({ id: it.id, framework: it.framework, text: it.text })))
        }
      ],
      temperature: 0,
      max_tokens: Math.min(1200, 80 + items.length * 42)
    });

    const parsed = safeParseJson(extractModelText(res));
    const map = new Map();
    if (Array.isArray(parsed?.results)) {
      for (const row of parsed.results) {
        const id = Number(row?.id);
        if (!Number.isFinite(id)) continue;
        map.set(id, {
          pass: row.pass !== false,
          reason: String(row.reason || (row.pass === false ? "Grammar/syntax issue" : "ok")).trim()
        });
      }
      return { verdicts: map, warning: "" };
    }
    return { verdicts: new Map(), warning: "Judge returned non-JSON; Stage 1 regex gate applied." };
  } catch (err) {
    return {
      verdicts: new Map(),
      warning: `Judge unavailable (${String(err?.message || err).slice(0, 80)}); Stage 1 regex gate applied.`
    };
  }
}

async function handlePerformanceBrief(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const rawText = String(body?.rawText || body?.text || "").trim();
  const sourceLabel = String(body?.sourceLabel || "Brand Brief").trim();
  const snapshot = body?.brandTabSnapshot && typeof body.brandTabSnapshot === "object" ? body.brandTabSnapshot : null;

  if (!rawText && !snapshot) {
    return jsonResp({ ok: false, error: "Missing brief text or branding snapshot" }, 400);
  }

  const explicitKeys = detectExplicitPlatforms(rawText, snapshot?.targetPlatforms || []);
  const { writer } = getModels(env);

  const catalogGuide = Object.entries(PERF_PLATFORM_CATALOG)
    .map(([key, p]) => `${key} (${p.label}): ${p.formats.map((f) => `${f.id}=${f.label} (${f.limit})`).join(", ")}`)
    .join("\n");

  const sysPrompt = [
    "You are a senior performance marketing strategist extracting structured fields from a brand brief.",
    "STRICT GROUNDING: Extract ONLY facts supported by the brief text. Do NOT invent platforms, stats, or claims.",
    "Only include platform keys from this exact list IF explicitly mentioned in the brief:",
    "meta, google, linkedin, youtube, x",
    "Available format IDs and default caps:",
    catalogGuide,
    "If the brief explicitly states a custom character limit for a format, record it in formatOverrides.",
    "Return ONLY raw JSON (no markdown fences) matching this exact schema:",
    JSON.stringify({
      title: "",
      productIdea: "",
      verticals: "",
      targetAudience: "",
      messagingStrategy: "",
      tone: "",
      weSay: [],
      weNeverSay: [],
      detectedPlatforms: [],
      formatOverrides: [{ formatId: "google_rsa_headline", limit: 30 }]
    })
  ].join("\n");

  try {
    const aiRes = await env.AI.run(writer, {
      messages: [
        { role: "system", content: sysPrompt },
        {
          role: "user",
          content: JSON.stringify({
            sourceLabel,
            explicitPlatformHints: explicitKeys,
            rawText: rawText.slice(0, 16000)
          })
        }
      ],
      temperature: 0.15,
      top_p: 0.9,
      max_completion_tokens: 1300,
      stream: false,
      chat_template_kwargs: { enable_thinking: false }
    });

    const parsed = safeParseJson(extractModelText(aiRes));
    if (!parsed || typeof parsed !== "object") {
      return jsonResp({ ok: false, error: "Gemma 4 returned non-JSON brief output. Try again." }, 200);
    }

    // Strict intersection/reconciliation: never allow hallucinated platforms not in brief text
    const aiPlatSet = new Set(
      (Array.isArray(parsed.detectedPlatforms) ? parsed.detectedPlatforms : [])
        .map((p) => String(p || "").toLowerCase().trim())
        .filter((k) => k in PERF_PLATFORM_CATALOG)
    );
    const verifiedPlatforms = explicitKeys.length
      ? explicitKeys
      : [...aiPlatSet];

    const overrideMap = {};
    if (Array.isArray(parsed.formatOverrides)) {
      for (const row of parsed.formatOverrides) {
        const fid = String(row?.formatId || "").trim();
        const lim = Math.round(Number(row?.limit));
        if (fid && Number.isFinite(lim) && lim >= 10 && lim <= 1000) {
          overrideMap[fid] = lim;
        }
      }
    }

    return jsonResp({
      ok: true,
      parsedBrief: {
        title: String(parsed.title || snapshot?.title || sourceLabel).trim(),
        productIdea: String(parsed.productIdea || snapshot?.idea || "").trim(),
        verticals: String(parsed.verticals || snapshot?.industry || "").trim(),
        targetAudience: String(parsed.targetAudience || "").trim(),
        messagingStrategy: String(parsed.messagingStrategy || snapshot?.positioning || "").trim(),
        tone: String(parsed.tone || snapshot?.tone || "").trim(),
        weSay: Array.isArray(parsed.weSay) ? parsed.weSay.map(String).filter(Boolean).slice(0, 8) : [],
        weNeverSay: Array.isArray(parsed.weNeverSay) ? parsed.weNeverSay.map(String).filter(Boolean).slice(0, 8) : [],
        detectedPlatforms: verifiedPlatforms,
        formatOverrides: overrideMap
      },
      meta: {
        model: writer,
        sourceLabel,
        explicitPlatformMatches: explicitKeys,
        noPlatformDetected: verifiedPlatforms.length === 0
      }
    });
  } catch (err) {
    return jsonResp({ ok: false, error: `Brief parsing failed: ${String(err?.message || err)}` }, 200);
  }
}

async function handlePerformanceHooks(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const fmtIn = body?.format && typeof body.format === "object" ? body.format : {};
  const brief = body?.brief && typeof body.brief === "object" ? body.brief : {};
  const modifier = String(body?.modifier || "").trim();

  // Strictly cap variations per framework to 1..3
  const variantsPerFramework = Math.min(3, Math.max(1, Math.floor(Number(body?.variantsPerFramework) || 1)));
  const charLimit = Math.min(1000, Math.max(10, Math.round(Number(fmtIn.charLimit) || 125)));

  const format = {
    platform: String(fmtIn.platform || "meta").trim(),
    platformLabel: String(fmtIn.platformLabel || "Meta (FB / IG)").trim(),
    formatId: String(fmtIn.formatId || "custom").trim(),
    formatLabel: String(fmtIn.formatLabel || "Ad Copy").trim(),
    charLimit,
    note: String(fmtIn.note || "").trim()
  };

  const hasContent = Boolean(
    String(brief.productIdea || "").trim() ||
    String(brief.messagingStrategy || "").trim() ||
    modifier
  );
  if (!hasContent) {
    return jsonResp({ ok: false, error: "Provide product idea, messaging strategy, or a modifier first." }, 400);
  }

  const { writer, judge } = getModels(env);
  const seed = PERF_SEEDS[Math.floor(Math.random() * PERF_SEEDS.length)];
  const minTarget = charLimit <= 25 ? Math.max(8, charLimit - 8) : Math.max(12, Math.floor(charLimit * 0.65));

  const writerSys = [
    "You are a senior direct-response performance copywriter.",
    `Write ad copy tailored natively to ${format.platformLabel} — ${format.formatLabel}.`,
    `HARD CHARACTER LIMIT: ${charLimit} characters per line (target ${minTarget}–${charLimit} chars, counting spaces and punctuation).`,
    format.note ? `Placement note: ${format.note}` : "",
    `Generate EXACTLY ${variantsPerFramework} distinct variation(s) for EACH of these 7 frameworks:`,
    PERF_FRAMEWORKS.map((fw, i) => `${i + 1}. ${fw}`).join("\n"),
    "Rules:",
    "- Write specifically for this placement and reader mindset (do NOT write generic slogans).",
    "- Zero clichés: never use unlock, unleash, elevate, leverage, seamless, game-changer, cutting-edge, tapestry, synergy.",
    "- Zero bracketed placeholders. Zero hashtags unless writing X Promoted Post Copy.",
    modifier ? `MODIFIER OVERRIDE (HIGHEST PRIORITY): ${modifier}` : "",
    "Return ONLY raw JSON (no markdown fences) matching this exact schema:",
    '{"frameworkGroups":[{"framework":"PAS (Problem-Agitate-Solve)","variants":["line 1"]}]}'
  ].filter(Boolean).join("\n");

  const maxTokens = Math.min(3400, 480 + 7 * variantsPerFramework * Math.max(90, Math.ceil(charLimit * 0.6)));

  try {
    const aiRes = await env.AI.run(writer, {
      messages: [
        { role: "system", content: writerSys },
        {
          role: "user",
          content: JSON.stringify({
            productIdea: String(brief.productIdea || "").slice(0, 1200),
            verticals: String(brief.verticals || "").slice(0, 400),
            targetAudience: String(brief.targetAudience || "").slice(0, 400),
            messagingStrategy: String(brief.messagingStrategy || "").slice(0, 2200),
            tone: String(brief.tone || "").slice(0, 400),
            weSay: Array.isArray(brief.weSay) ? brief.weSay.slice(0, 8) : [],
            weNeverSay: Array.isArray(brief.weNeverSay) ? brief.weNeverSay.slice(0, 8) : [],
            modifier,
            requiredVariantsPerFramework: variantsPerFramework
          })
        }
      ],
      seed,
      temperature: 0.72,
      top_p: 0.92,
      max_completion_tokens: maxTokens,
      stream: false,
      chat_template_kwargs: { enable_thinking: false }
    });

    const parsed = safeParseJson(extractModelText(aiRes));
    const rawGroups = Array.isArray(parsed?.frameworkGroups) ? parsed.frameworkGroups : [];
    if (!rawGroups.length) {
      return jsonResp({ ok: false, error: "Gemma 4 returned non-JSON hooks output. Retry this format." }, 200);
    }

    // Align strictly to the 7 required frameworks x variantsPerFramework
    const slots = [];
    let nextId = 1;
    PERF_FRAMEWORKS.forEach((fw, fi) => {
      const match =
        rawGroups.find((g) => String(g?.framework || "").toLowerCase().startsWith(fw.slice(0, 4).toLowerCase())) ||
        rawGroups[fi] ||
        { variants: [] };
      const arr = Array.isArray(match.variants) ? match.variants : [];
      for (let vi = 0; vi < variantsPerFramework; vi++) {
        slots.push({
          id: nextId++,
          fi,
          vi,
          framework: fw,
          text: sanitizeHookText(arr[vi] || ""),
          status: "PENDING",
          stage: "",
          reason: "",
          repaired: false,
          seed
        });
      }
    });

    // Stage 1: Deterministic JS Regex Gate
    const seen = new Set();
    const regexSurvivors = [];
    for (const slot of slots) {
      const gate = runRegexGate(slot.text, charLimit, seen);
      if (gate.pass) {
        slot.status = "PASS";
        slot.stage = "regex-pass";
        slot.reason = "ok";
        regexSurvivors.push(slot);
      } else {
        slot.status = "FAIL";
        slot.stage = "regex";
        slot.reason = gate.reason;
      }
    }

    // Stage 2: Single Batched Llama QA Judge on Stage-1 survivors
    const judgeRes = await runBatchedLlamaJudge(env, judge, regexSurvivors, format);
    for (const slot of regexSurvivors) {
      const v = judgeRes.verdicts.get(slot.id);
      if (v && !v.pass) {
        slot.status = "FAIL";
        slot.stage = "llama-judge";
        slot.reason = v.reason;
      } else {
        slot.status = "PASS";
        slot.stage = v ? "llama-pass" : "regex-pass";
        slot.reason = v ? v.reason : "ok";
      }
    }

    // Single targeted Gemma 4 repair pass for any failed slots
    const failed = slots.filter((s) => s.status === "FAIL");
    let repairCount = 0;
    if (failed.length) {
      repairCount = failed.length;
      const repairSys = [
        `Fix the following ${format.platformLabel} — ${format.formatLabel} ad copy items.`,
        `HARD CAP: ${charLimit} characters each (aim for ${minTarget}–${charLimit} chars).`,
        "Respect the failure reason on every item. Avoid clichés and placeholders.",
        "Return ONLY raw JSON:",
        '{"repairs":[{"id":1,"text":"fixed line"}]}'
      ].join("\n");

      try {
        const repRes = await env.AI.run(writer, {
          messages: [
            { role: "system", content: repairSys },
            {
              role: "user",
              content: JSON.stringify({
                productIdea: String(brief.productIdea || "").slice(0, 600),
                modifier,
                items: failed.map((f) => ({
                  id: f.id,
                  framework: f.framework,
                  currentText: f.text,
                  issue: f.reason
                }))
              })
            }
          ],
          seed: seed + 17,
          temperature: 0.45,
          max_completion_tokens: Math.min(2000, 260 + failed.length * Math.max(85, Math.ceil(charLimit * 0.6))),
          stream: false,
          chat_template_kwargs: { enable_thinking: false }
        });

        const repParsed = safeParseJson(extractModelText(repRes));
        const repMap = new Map(
          (Array.isArray(repParsed?.repairs) ? repParsed.repairs : []).map((r) => [Number(r?.id), sanitizeHookText(r?.text)])
        );

        for (const slot of failed) {
          const candidate = repMap.get(slot.id);
          if (!candidate) continue;
          const gate = runRegexGate(candidate, charLimit, null);
          if (gate.pass) {
            slot.text = candidate;
            slot.status = "REPAIRED";
            slot.stage = "repaired-regex-pass";
            slot.reason = "Fixed & passed regex gate";
            slot.repaired = true;
          } else {
            slot.text = candidate.length > charLimit ? trimCleanlyToLimit(candidate, charLimit) : candidate;
            slot.status = "REVIEW";
            slot.stage = "regex-after-repair";
            slot.reason = gate.reason;
            slot.repaired = true;
          }
        }
      } catch {
        // Leave original failed slots with word-boundary safety trim if over limit
        for (const slot of failed) {
          if (slot.text.length > charLimit) {
            slot.text = trimCleanlyToLimit(slot.text, charLimit);
          }
          slot.status = "REVIEW";
        }
      }
    }

    const frameworkGroups = PERF_FRAMEWORKS.map((fw, fi) => ({
      framework: fw,
      variants: slots
        .filter((s) => s.fi === fi)
        .sort((a, b) => a.vi - b.vi)
        .map((s) => ({
          index: s.vi + 1,
          text: s.text,
          chars: s.text.length,
          status: s.status,
          stage: s.stage,
          reason: s.reason,
          repaired: s.repaired,
          seed: s.seed
        }))
    }));

    const passedCount = slots.filter((s) => s.status === "PASS" || s.status === "REPAIRED").length;

    return jsonResp({
      ok: true,
      format,
      frameworkGroups,
      meta: {
        writerModel: writer,
        judgeModel: judge,
        seed,
        variantsPerFramework,
        passedCount,
        totalCount: slots.length,
        repairedAttempted: repairCount,
        judgeWarning: judgeRes.warning || ""
      }
    });
  } catch (err) {
    return jsonResp({ ok: false, error: `Hook generation failed: ${String(err?.message || err)}` }, 200);
  }
}

export async function handlePerformanceRoutes(request, env) {
  const url = new URL(request.url);
  if (
    url.pathname !== "/optionb/performance-brief" &&
    url.pathname !== "/optionb/performance-hooks"
  ) {
    return null;
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: PERF_CORS_HEADERS });
  }
  if (request.method !== "POST") {
    return jsonResp({ ok: false, error: "Method not allowed" }, 405);
  }

  if (url.pathname === "/optionb/performance-brief") {
    return handlePerformanceBrief(request, env);
  }
  return handlePerformanceHooks(request, env);
}
