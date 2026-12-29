// --- WRITING_AI_OPTION_B_START ---
const OPTION_B_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Expose-Headers": "X-Seed, X-Slot"
};

const OPTION_B_WRITER_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const OPTION_B_JUDGE_MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";

// 12 distinct seeds with varied temperature + angle lenses so drafts are genuinely different
const OPTION_B_SEEDS = [
  { id: 1,  seed: 104729, temp: 0.72, angle: "Lead with a concrete observation or sharp contrast; calm editorial authority." },
  { id: 2,  seed: 223107, temp: 0.76, angle: "Lead with the hidden cost or friction the reader already feels; direct, unadorned prose." },
  { id: 3,  seed: 339811, temp: 0.80, angle: "Lead with the mechanism or specific proof point first; spare, crisp rhythm." },
  { id: 4,  seed: 482911, temp: 0.83, angle: "Lead by dismantling a common industry assumption; conversational and grounded." },
  { id: 5,  seed: 551029, temp: 0.85, angle: "Lead with a vivid real-world scenario the target buyer recognizes immediately." },
  { id: 6,  seed: 618403, temp: 0.87, angle: "Lead with a tight, skeptical framing that respects an experienced reader." },
  { id: 7,  seed: 742913, temp: 0.88, angle: "Lead with contrast between surface promises and measurable reality." },
  { id: 8,  seed: 809117, temp: 0.89, angle: "Lead with precision and restraint—short opening sentence, concrete specifics." },
  { id: 9,  seed: 883421, temp: 0.90, angle: "Lead with what gets eliminated or simplified rather than what gets added." },
  { id: 10, seed: 918273, temp: 0.91, angle: "Lead with a candid peer-to-peer tone; zero brochure language." },
  { id: 11, seed: 961747, temp: 0.92, angle: "Lead with a crisp before/after shift grounded in real behavior." },
  { id: 12, seed: 997151, temp: 0.93, angle: "Lead with the single hardest objection and answer it plainly." }
];

// Hardened Stage 1 AI-slop filter
const OPTION_B_SLOP_PATTERNS = [
  new RegExp("\\b(delve|unlock|unleash|elevate|elevating|game-changer|seamless|seamlessly|tapestry|testament|realm|embark|leverage|leveraging|harness|harnessing|cutting-edge|revolutionize|skyrocket|fashionista)\\b", "i"),
  new RegExp("in today['’]s fast-paced", "i"),
  new RegExp("it['’]s not just .*?[—-]\\s*it['’]s", "i"),
  new RegExp("\\blet['’]s dive in\\b", "i"),
  new RegExp("\\b(epitome of|understated luxury|exudes confidence|refined elegance|masterfully tailored|exquisite drape|lasting impression|crafted to perfection|timeless elegance)\\b", "i"),
  new RegExp("\\b(skin story|illuminate your|radiant skin|science-driven solutions|lasting results|everyone deserves)\\b", "i"),
  new RegExp("\\b(streamline your workflow|all-in-one platform|holding you back|hindering success|boost productivity|optimize your workflow|don['’]t let inefficient)\\b", "i"),
  new RegExp("\\b(take control of your metabolic|no magic cure|cellular rejuvenation|eliminate all market risk|guaranteed wealth)\\b", "i"),
  new RegExp("^at\\s+[A-Z][\\w&\\s]{1,24},\\s+we believe\\b", "im")
];

const OPTION_B_CLEAN_END_CHARS = new Set([".", "!", "?", '"', "'", "’", ")", "]"]);

function optionBFormatUserBrief(domain, payload) {
  if (typeof payload === "string") return payload.trim();
  if (!payload || typeof payload !== "object") return "";
  const lines = [];
  for (const [k, v] of Object.entries(payload)) {
    if (v === undefined || v === null || v === "" || k === "imageDataUrl") continue;
    if (Array.isArray(v)) {
      if (v.length) lines.push(`${k}: ${v.join(", ")}`);
    } else if (typeof v === "object") {
      lines.push(`${k}: ${JSON.stringify(v)}`);
    } else {
      lines.push(`${k}: ${String(v)}`);
    }
  }
  return `Domain: ${domain}\n${lines.join("\n")}`;
}

function optionBExtractCharCap(payload) {
  if (!payload || typeof payload !== "object") return 150;
  for (const key of ["charCap", "characterCap", "maxChars", "limit", "strictCap"]) {
    const val = Number(payload[key]);
    if (Number.isFinite(val) && val >= 40 && val <= 600) return val;
  }
  const str = JSON.stringify(payload);
  const m = str.match(/\b(\d{2,3})\s*chars?\b/i);
  if (m) {
    const n = Number(m[1]);
    if (n >= 40 && n <= 600) return n;
  }
  return 150;
}

function optionBBuildSystemPrompt(domain, mode, payload, seedCfg) {
  const coreVoice = `You are a senior direct-response and editorial copywriter trained in Eugene Schwartz, David Ogilvy, Gary Halbert, and Joseph Sugarman.
Audience: Skeptical, experienced 30+ readers who immediately spot generic AI brochure prose.
Voice: Specific, concrete, human, grounded. Use physical/measurable details instead of adjectives.
STRICTLY FORBIDDEN PHRASES (instant rejection): delve, unlock, unleash, elevate, leverage/leveraging, seamless, game-changer, cutting-edge, skyrocket, epitome of, understated luxury, exudes confidence, refined elegance, masterfully tailored, exquisite drape, lasting impression, skin story, illuminate your, everyone deserves, science-driven solutions, lasting results, streamline your workflow, all-in-one platform, holding you back, boost productivity, optimize your workflow, don't let inefficient, take control of your metabolic, magic cure, "At [Brand], we believe".
Creative angle for this seed: ${seedCfg.angle}
Always finish every sentence cleanly.`;

  if (domain === "performance") {
    const cap = optionBExtractCharCap(payload);
    const minCap = Math.max(45, Math.round(cap * 0.72));
    const longPart = mode === "both"
      ? `\n\nAfter the 3 hooks, output a line with ===LONG_FORM=== and write a tight 2–3 paragraph conversion body expanding the strongest angle.`
      : "";

    return `${coreVoice}

TASK: Rewrite the user's ad draft into 3 genuinely sharp, scroll-stopping ad hooks tailored to the platform and strict character cap (${minCap}–${cap} characters each).
- Never open with a weak yes/no question ("Are you looking for...", "Is your current...").
- Never dump a generic feature list ("cloud syncing, customizable dashboards...").
- Ground each hook in a real workday friction, concrete mechanism, or measurable cost of delay.

Use this EXACT output format:
===HOOK_1===
[Contrarian / Tension hook, ${minCap}-${cap} chars, 1-2 punchy sentences]
===HOOK_2===
[Mechanism / Concrete Value hook, ${minCap}-${cap} chars, 1-2 punchy sentences]
===HOOK_3===
[Cost-of-Inaction / Payoff hook, ${minCap}-${cap} chars, 1-2 punchy sentences]${longPart}
===META===
Product: [exact product name & category]
Audience: [specific target buyer]
Recommended Format: [best ad format for this platform & product] — [1-sentence concrete reason]
===INSIGHTS===
- **[Edit Focus]:** [specific editorial reason for what was fixed or cut]
- **[Compliance / Specificity]:** [what generic claim was replaced with concrete value]
- **[Hook Craft]:** [why these 3 angles outperform the original draft]
- **[CTA / Payoff]:** [how the reader is moved to act without hype]`;
  }

  if (domain === "branding_messaging") {
    return `${coreVoice}

TASK: Write a sharp, ownable 3-Piece Brand Copy Ladder based on the user's brand name, industry, benchmarks, and brand idea.
- 3A Positioning Line: 1–2 crisp sentences naming who it is for, what concrete mechanism/formulation/standard sets it apart, and what category habit it refuses. Zero generic mission-statement fluff.
- 3B Tagline: 2–6 words max. Concrete, memorable, non-poetic-cliché (NO "Illuminate Your Skin Story", NO "Redefining X").
- 3C Bio / About Blurb: 2–3 tight sentences written like an editorial founder note or sharp storefront bio—never starting with "At [Brand], we believe".

Use this EXACT output format:
===POSITIONING===
[3A Positioning Line]
===TAGLINE===
[3B Tagline, <= 7 words]
===BIO===
[3C Bio / About Blurb]
===INSIGHTS===
- **[Differentiation]:** [how this separates from the named benchmarks]
- **[Cliché Removal]:** [what category-default language was avoided]
- **[Tone]:** [why the cadence fits the target buyer]`;
  }

  // Domain-specific guardrails for Finance, Medicine, Fashion
  const domainRules = {
    finance: `FINANCE GUARDRAILS:
- Strip every compliance violation: no guaranteed returns, no "risk-free", no "eliminate all market risk", no "effortless profits".
- Replace unverified hype with process, risk discipline, or properly hedged historical context (bold any rectified or flagged claim inside ===INSIGHTS===).
- Include a calm, specific next step (walkthrough, methodology review, or portfolio check—not "start making massive profits").`,
    medicine: `MEDICAL GUARDRAILS:
- Strip every unsafe cure claim ("completely cures", "permanently reverses in 14 days", "ditch your prescription pills").
- Translate heavy clinical jargon (e.g. idiopathic hyperlipidemia, postprandial glycemic excursions) into plain, respectful English without sounding like a generic pamphlet ("living with X can be tough", "no magic cure").
- Never advise stopping prescribed medication; frame clinically realistic support and physician-guided care.`,
    fashion: `FASHION GUARDRAILS:
- Replace empty luxury adjectives with tangible garment details: linen GSM/weave, collar structure, shoulder construction, breathability, how it moves/creases, and exact styling scenarios (e.g., open over a tee, tucked into pleated trousers).
- Write like an editorial fashion director or discerning merchandiser—never like an AI mall catalog.`
  }[domain] || "";

  const modeFormat =
    mode === "hooks"
      ? `OUTPUT FORMAT (Hooks Mode):
Write 7 scroll-stopping hooks (1 each for PAS, AIDA, Before-After-Bridge, Hook-Story-Offer, 4U, Curiosity gap, Contrarian insight) adapted to the user's brief and domain guardrails.
For each item use:
- **Hook:** [line]
- **Trigger:** [psychological trigger]
- **Framework:** [framework]
Stop cleanly after #7.`
      : mode === "long"
      ? `OUTPUT FORMAT (Editorial Long-form Mode):
Write cohesive, editorial-grade rewritten copy (3–5 tight paragraphs, 2–4 sentences each) where flow beats punchiness (Sugarman slippery slide). Use concrete specifics, natural contrast, restrained bolding, and one grounded CTA. Do NOT prepend a 7-hook list.`
      : `OUTPUT FORMAT (Hooks + Long-form Mode):
First output 5–7 sharp hooks (each with **Hook:**, **Trigger:**, **Framework:**).
Then add a line with --- and write 3–5 paragraphs of editorial-grade long-form conversion copy expanding the core argument with a calm, specific CTA.`;

  return `${coreVoice}

${domainRules}

${modeFormat}

REQUIRED FINAL SECTION (MANDATORY FOR EVERY MODE):
After finishing the copy, add a line containing ONLY ===INSIGHTS=== followed by 4 concise bullet points explaining the editorial edits made (flag any rectified or unverified claims in **bold**, note clichés removed, and explain the conversion/framing upgrade).
Format:
===INSIGHTS===
- **[Topic]:** [concrete editorial note]
- **[Topic]:** [concrete editorial note]
- **[Topic]:** [concrete editorial note]
- **[Topic]:** [concrete editorial note]`;
}

function optionBParseStructuredOutput(rawText, domain, mode) {
  const full = String(rawText || "").trim();

  // Split off ===INSIGHTS===
  let mainPart = full;
  let insightsRaw = "";
  const insMatch = full.match(/={2,}\s*INSIGHTS\s*={2,}([\s\S]*)$/i);
  if (insMatch) {
    mainPart = full.slice(0, insMatch.index).trim();
    insightsRaw = insMatch[1].trim();
  }

  const insights = insightsRaw
    .split("\n")
    .map((l) => l.replace(/^\s*[-*•\d.)]+\s*/, "").trim())
    .filter((l) => l.length > 10)
    .slice(0, 6);

  if (domain === "performance") {
    const h1 = (mainPart.match(/={2,}\s*HOOK_1\s*={2,}([\s\S]*?)(?=={2,}\s*HOOK_2\s*={2,}|$)/i)?.[1] || "").trim();
    const h2 = (mainPart.match(/={2,}\s*HOOK_2\s*={2,}([\s\S]*?)(?=={2,}\s*HOOK_3\s*={2,}|$)/i)?.[1] || "").trim();
    const h3 = (mainPart.match(/={2,}\s*HOOK_3\s*={2,}([\s\S]*?)(?=={2,}\s*(?:LONG_FORM|META)\s*={2,}|$)/i)?.[1] || "").trim();
    const longForm = (mainPart.match(/={2,}\s*LONG_FORM\s*={2,}([\s\S]*?)(?=={2,}\s*META\s*={2,}|$)/i)?.[1] || "").trim();
    const metaRaw = (mainPart.match(/={2,}\s*META\s*={2,}([\s\S]*)$/i)?.[1] || "").trim();

    const cleanHook = (s) => s.replace(/^["'“”]+|["'“”]+$/g, "").replace(/\s+/g, " ").trim();
    const mkHook = (angle, raw) => {
      const t = cleanHook(raw);
      return { angle, label: angle, type: angle, text: t, copy: t, hook: t };
    };
    const hooks = [
      mkHook("CONTRARIAN / TENSION", h1),
      mkHook("MECHANISM / CONCRETE VALUE", h2),
      mkHook("COST-OF-INACTION / PAYOFF", h3)
    ].filter((h) => h.text.length > 0);

    const product = (metaRaw.match(/Product\s*:\s*(.+)/i)?.[1] || "").trim();
    const targetAudience = (metaRaw.match(/Audience\s*:\s*(.+)/i)?.[1] || "").trim();
    const recLine = (metaRaw.match(/Recommended Format\s*:\s*(.+)/i)?.[1] || "").trim();
    const recParts = recLine.split(/\s+[—-]\s+/);
    const recommendedFormat = (recParts[0] || "").trim();
    const recommendedFormatReason = (recParts.slice(1).join(" — ") || "").trim();

    const combinedCopy = longForm
      ? `${hooks.map((h) => `**${h.angle}:** ${h.text}`).join("\n\n")}\n\n---\n\n${longForm}`
      : hooks[0]?.text || mainPart;

    return {
      copy: combinedCopy,
      hooks,
      longForm,
      product,
      targetAudience,
      recommendedFormat,
      recommendedFormatReason,
      insights: insights.length
        ? insights
        : [
            "**Hook Structure:** Rebuilt into three distinct performance angles (tension, mechanism, cost-of-inaction).",
            "**Cliché Removal:** Cut generic yes/no openers and feature-dump phrasing."
          ]
    };
  }

  if (domain === "branding_messaging") {
    const positioning = (mainPart.match(/={2,}\s*POSITIONING\s*={2,}([\s\S]*?)(?=={2,}\s*TAGLINE\s*={2,}|$)/i)?.[1] || "").trim();
    const tagline = (mainPart.match(/={2,}\s*TAGLINE\s*={2,}([\s\S]*?)(?=={2,}\s*BIO\s*={2,}|$)/i)?.[1] || "").trim().replace(/^["'“”]+|["'“”]+$/g, "");
    const bio = (mainPart.match(/={2,}\s*BIO\s*={2,}([\s\S]*)$/i)?.[1] || "").trim();

    return {
      copy: [positioning, tagline, bio].filter(Boolean).join("\n\n"),
      positioning,
      tagline,
      bio,
      insights: insights.length
        ? insights
        : ["**Brand Differentiation:** Anchored positioning and tagline in concrete refusal of category clichés."]
    };
  }

  return {
    copy: mainPart,
    insights: insights.length
      ? insights
      : [
          "**Editorial Guardrails:** Stripped generic AI filler and unverified hype claims.",
          "**Readability & Flow:** Tightened paragraph cadence for skeptical 30+ readers.",
          "**Mode Formatting:** Structured cleanly for the selected " + mode + " deliverable."
        ]
  };
}

function optionBPassesStage1(parsed, domain, mode, payload) {
  const textToScan =
    domain === "performance"
      ? (parsed.hooks || []).map((h) => h.text).join(" ") + " " + (parsed.longForm || "")
      : domain === "branding_messaging"
      ? [parsed.positioning, parsed.tagline, parsed.bio].join(" ")
      : parsed.copy || "";

  const clean = textToScan.trim();
  if (clean.length < 40) {
    return { pass: false, reason: "Too short or empty" };
  }

  // Slop check across all domains
  for (const re of OPTION_B_SLOP_PATTERNS) {
    const m = clean.match(re);
    if (m) {
      return { pass: false, reason: `Cliché detected ("${m[0].slice(0, 28)}")` };
    }
  }

  if (domain === "performance") {
    const hooks = parsed.hooks || [];
    if (hooks.length < 3) {
      return { pass: false, reason: `Only ${hooks.length}/3 hooks parsed` };
    }
    const cap = optionBExtractCharCap(payload);
    for (let i = 0; i < hooks.length; i++) {
      const t = hooks[i].text;
      if (t.length < 25) return { pass: false, reason: `Hook ${i + 1} too short` };
      if (t.length > cap + 25) return { pass: false, reason: `Hook ${i + 1} exceeded ${cap}-char cap (${t.length})` };
      if (!OPTION_B_CLEAN_END_CHARS.has(t.charAt(t.length - 1))) {
        return { pass: false, reason: `Hook ${i + 1} cut off mid-sentence` };
      }
    }
    return { pass: true, reason: "ok" };
  }

  if (domain === "branding_messaging") {
    if (!parsed.positioning || parsed.positioning.length < 40) {
      return { pass: false, reason: "Missing positioning line" };
    }
    if (!parsed.tagline || parsed.tagline.split(/\s+/).length > 9) {
      return { pass: false, reason: "Tagline missing or >7 words" };
    }
    if (!parsed.bio || parsed.bio.length < 50) {
      return { pass: false, reason: "Missing brand bio" };
    }
    return { pass: true, reason: "ok" };
  }

  // Finance / Medicine / Fashion checks
  const body = (parsed.copy || "").trim();
  if (body.length < 90) return { pass: false, reason: "Copy too short" };
  const lastChar = body.charAt(body.length - 1);
  if (!OPTION_B_CLEAN_END_CHARS.has(lastChar)) {
    return { pass: false, reason: "Abrupt cutoff before sentence end" };
  }
  const boldMarkers = (body.match(/\*\*/g) || []).length;
  if (boldMarkers % 2 !== 0) {
    return { pass: false, reason: "Unclosed bold markdown" };
  }
  if (mode === "hooks") {
    const hookCount = (body.match(/hook:/gi) || []).length;
    if (hookCount < 5) {
      return { pass: false, reason: `Only ${hookCount} hooks found` };
    }
  }
  if (mode === "both") {
    const hookCount = (body.match(/hook:/gi) || []).length;
    if (hookCount < 4) {
      return { pass: false, reason: `Missing hooks section in Both mode` };
    }
  }
  return { pass: true, reason: "ok" };
}

async function optionBRunLlamaJudge(env, parsed, domain, mode) {
  const sample =
    domain === "performance"
      ? (parsed.hooks || []).map((h, i) => `Hook ${i + 1}: ${h.text}`).join("\n")
      : domain === "branding_messaging"
      ? `Positioning: ${parsed.positioning}\nTagline: ${parsed.tagline}\nBio: ${parsed.bio}`
      : (parsed.copy || "").slice(0, 5000);

  const judgePrompt = `You are a strict copy QA gate. Inspect ONLY:
1) Grammar and sentence syntax cleanliness
2) No unfinished/truncated thoughts or leaked prompt markers (===)
3) Formatting matches ${domain} (${mode}) and avoids generic AI brochure clichés.
Reply with strictly ONE line:
PASS
or
FAIL: <max 7 words>`;

  try {
    const res = await env.AI.run(OPTION_B_JUDGE_MODEL, {
      messages: [
        { role: "system", content: judgePrompt },
        { role: "user", content: sample }
      ],
      temperature: 0,
      max_tokens: 20
    });
    const raw = String(
      res?.response ??
      res?.choices?.[0]?.message?.content ??
      res?.result ??
      ""
    ).trim();
    if (/^PASS\b/i.test(raw)) return { pass: true, reason: "ok" };
    if (/^FAIL\b/i.test(raw)) {
      return {
        pass: false,
        reason: raw.replace(/^FAIL\s*:?\s*/i, "").trim() || "Failed Llama QA check"
      };
    }
    return { pass: true, reason: "judge-fallback-pass" };
  } catch {
    return { pass: true, reason: "judge-unavailable" };
  }
}

async function optionBEvaluateDraft(env, parsed, domain, mode, payload) {
  const s1 = optionBPassesStage1(parsed, domain, mode, payload);
  if (!s1.pass) return { pass: false, stage: "js-gate", reason: s1.reason };
  const s2 = await optionBRunLlamaJudge(env, parsed, domain, mode);
  if (!s2.pass) return { pass: false, stage: "llama-judge", reason: s2.reason };
  return { pass: true, stage: "passed", reason: "ok" };
}

function optionBExtractSseDelta(rawPayload) {
  if (!rawPayload || rawPayload === "[DONE]") return "";
  try {
    const parsed = JSON.parse(rawPayload);
    // Prioritize actual content tokens; ignore reasoning_content so thinking doesn't leak
    if (typeof parsed.response === "string" && parsed.response.length > 0) {
      return parsed.response;
    }
    const deltaContent = parsed.choices?.[0]?.delta?.content;
    if (typeof deltaContent === "string" && deltaContent.length > 0) {
      return deltaContent;
    }
    const msgContent = parsed.choices?.[0]?.message?.content;
    if (typeof msgContent === "string" && msgContent.length > 0) {
      return msgContent;
    }
    const altText = parsed.delta?.text;
    if (typeof altText === "string" && altText.length > 0) {
      return altText;
    }
    return "";
  } catch {
    return "";
  }
}

async function optionBStreamGemmaToText(env, systemPrompt, userPrompt, seedCfg, maxTokens, onDelta) {
  const aiStream = await env.AI.run(OPTION_B_WRITER_MODEL, {
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    seed: seedCfg.seed,
    temperature: seedCfg.temp,
    top_p: 0.92,
    max_completion_tokens: maxTokens,
    stream: true
  });

  if (!(aiStream instanceof ReadableStream)) {
    const text = String(
      aiStream?.response ??
      aiStream?.choices?.[0]?.message?.content ??
      aiStream?.result ??
      ""
    );
    if (onDelta && text) onDelta(text);
    return text;
  }

  const reader = aiStream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;
      const piece = optionBExtractSseDelta(payload);
      if (piece) {
        fullText += piece;
        if (onDelta) onDelta(piece);
      }
    }
  }

  const tail = buffer.trim();
  if (tail.startsWith("data:")) {
    const piece = optionBExtractSseDelta(tail.slice(5).trim());
    if (piece) {
      fullText += piece;
      if (onDelta) onDelta(piece);
    }
  }

  return fullText;
}

function optionBSseChunk(encoder, eventName, dataObj) {
  return encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(dataObj)}\n\n`);
}

async function handleOptionBStreamPrimary(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { ...OPTION_B_CORS_HEADERS, "Content-Type": "application/json" }
    });
  }

  const domain = String(body.domain || "finance").toLowerCase();
  const mode = String(body.mode || "both").toLowerCase();
  const payload = body.payload ?? body.prompt ?? "";
  const userBrief = optionBFormatUserBrief(domain, payload);
  if (!userBrief) {
    return new Response(JSON.stringify({ error: "Missing prompt/payload" }), {
      status: 400,
      headers: { ...OPTION_B_CORS_HEADERS, "Content-Type": "application/json" }
    });
  }

  const seedIdx = Math.max(0, Math.min(OPTION_B_SEEDS.length - 1, Number(body.seedIndex) || 0));
  const seedCfg = OPTION_B_SEEDS[seedIdx];
  const maxTokens = Number(body.maxTokens) || (mode === "hooks" ? 1600 : 2400);
  const systemPrompt = optionBBuildSystemPrompt(domain, mode, payload, seedCfg);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(optionBSseChunk(encoder, "meta", { slot: 1, seed: seedCfg.seed, mode, domain }));
        let streamedVisible = "";
        let hitInsights = false;
        const fullText = await optionBStreamGemmaToText(
          env,
          systemPrompt,
          userBrief,
          seedCfg,
          maxTokens,
          (delta) => {
            streamedVisible += delta;
            if (!hitInsights && /={2,}\s*INSIGHTS\s*={2,}/i.test(streamedVisible)) {
              hitInsights = true;
            }
            if (!hitInsights) {
              controller.enqueue(optionBSseChunk(encoder, "delta", { text: delta }));
            }
          }
        );

        const parsed = optionBParseStructuredOutput(fullText, domain, mode);
        const verdict = await optionBEvaluateDraft(env, parsed, domain, mode, payload);

        controller.enqueue(
          optionBSseChunk(encoder, "verdict", {
            slot: 1,
            seed: seedCfg.seed,
            pass: verdict.pass,
            stage: verdict.stage,
            reason: verdict.reason,
            draft: { ...parsed, seed: seedCfg.seed }
          })
        );
      } catch (err) {
        controller.enqueue(
          optionBSseChunk(encoder, "error", { message: err?.message || "Primary stream error" })
        );
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      ...OPTION_B_CORS_HEADERS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Seed": String(seedCfg.seed),
      "X-Slot": "1"
    }
  });
}

async function handleOptionBGenerateSeed(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { ...OPTION_B_CORS_HEADERS, "Content-Type": "application/json" }
    });
  }

  const domain = String(body.domain || "finance").toLowerCase();
  const mode = String(body.mode || "both").toLowerCase();
  const payload = body.payload ?? body.prompt ?? "";
  const userBrief = optionBFormatUserBrief(domain, payload);
  if (!userBrief) {
    return new Response(JSON.stringify({ error: "Missing prompt/payload" }), {
      status: 400,
      headers: { ...OPTION_B_CORS_HEADERS, "Content-Type": "application/json" }
    });
  }

  const seedIdx = Math.max(0, Math.min(OPTION_B_SEEDS.length - 1, Number(body.seedIndex) || 1));
  const seedCfg = OPTION_B_SEEDS[seedIdx];
  const maxTokens = Number(body.maxTokens) || (mode === "hooks" ? 1600 : 2400);
  const systemPrompt = optionBBuildSystemPrompt(domain, mode, payload, seedCfg);

  try {
    const fullText = await optionBStreamGemmaToText(
      env,
      systemPrompt,
      userBrief,
      seedCfg,
      maxTokens,
      null
    );
    const parsed = optionBParseStructuredOutput(fullText, domain, mode);
    const verdict = await optionBEvaluateDraft(env, parsed, domain, mode, payload);

    return new Response(
      JSON.stringify({
        ok: true,
        seed: seedCfg.seed,
        seedIndex: seedIdx,
        pass: verdict.pass,
        stage: verdict.stage,
        reason: verdict.reason,
        draft: { ...parsed, seed: seedCfg.seed }
      }),
      {
        headers: {
          ...OPTION_B_CORS_HEADERS,
          "Content-Type": "application/json",
          "X-Seed": String(seedCfg.seed)
        }
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        seed: seedCfg.seed,
        seedIndex: seedIdx,
        pass: false,
        stage: "runtime",
        reason: err?.message || "Seed generation failed"
      }),
      {
        status: 200,
        headers: { ...OPTION_B_CORS_HEADERS, "Content-Type": "application/json" }
      }
    );
  }
}
// --- WRITING_AI_OPTION_B_END ---



export default {
  async fetch(request, env, ctx) {
    // --- WRITING_AI_OPTION_B_ROUTES ---
    const __waUrl = new URL(request.url);
    const __waPaths = new Set([
      "/stream-primary",
      "/optionb/stream-primary",
      "/optionb/generate-seed"
    ]);
    if (request.method === "OPTIONS" && __waPaths.has(__waUrl.pathname)) {
      return new Response(null, { status: 204, headers: OPTION_B_CORS_HEADERS });
    }
    if (
      request.method === "POST" &&
      (__waUrl.pathname === "/optionb/stream-primary" || __waUrl.pathname === "/stream-primary")
    ) {
      return handleOptionBStreamPrimary(request, env);
    }
    if (request.method === "POST" && __waUrl.pathname === "/optionb/generate-seed") {
      return handleOptionBGenerateSeed(request, env);
    }
    // --- WRITING_AI_OPTION_B_ROUTES_END ---

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const TEXT_MODEL = env.AI_TEXT_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
    const VISION_MODEL = env.AI_VISION_MODEL || env.AI_MODEL || '@cf/google/gemma-4-26b-a4b-it';

    if (request.method === 'GET' && url.pathname.endsWith('/health')) {
      return jsonResponse({ ok: true, model: TEXT_MODEL, visionModel: VISION_MODEL }, 200, corsHeaders);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    let body;
    try {
      body = await request.json();
    } catch (_) {
      return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
    }

    const domain = String(body.domain || '').trim();
    const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';

    if (!env.AI) {
      return jsonResponse({ error: 'Missing AI binding (env.AI)' }, 500, corsHeaders);
    }

    const models = { text: TEXT_MODEL, vision: VISION_MODEL };

    try {
      if (domain === 'ux') return jsonResponse(await handleUxSingle(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'ux_all') return jsonResponse(await handleUxAll(env.AI, models, payload), 200, corsHeaders);

      if (domain === 'branding_inspiration') {
        const keySeed = JSON.stringify({
          q: payload.query || '',
          i: payload.industry || '',
          h: payload.activeHarmony || '',
          ex: (payload.excludeBrands || []).slice(-6)
        });
        const cacheKey = new Request(`${url.origin}/cache/inspo?k=${encodeURIComponent(keySeed)}`);
        const cached = await caches.default.match(cacheKey);
        if (cached) return jsonResponse(await cached.json(), 200, corsHeaders);

        const out = await handleBrandingInspiration(env.AI, models, payload);
        if (Array.isArray(out.benchmarks) && out.benchmarks.length) {
          ctx?.waitUntil?.(
            caches.default.put(cacheKey, new Response(JSON.stringify(out), {
              headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' }
            }))
          );
        }
        return jsonResponse(out, 200, corsHeaders);
      }

      if (domain === 'branding') return jsonResponse(await handleBranding(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'fashion') return jsonResponse(await handleFashion(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'medical') return jsonResponse(await handleMedical(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'finance') return jsonResponse(await handleFinance(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'performance') return jsonResponse(await handlePerformance(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'print') return jsonResponse(await handlePrint(env.AI, models, payload), 200, corsHeaders);
      if (domain === 'captions') return jsonResponse(await handleCaptions(env.AI, models, payload, imageDataUrl), 200, corsHeaders);

      return jsonResponse({ error: `Unknown domain: ${domain}` }, 400, corsHeaders);
    } catch (err) {
      return jsonResponse({ parseError: true, error: String(err?.message || err) }, 500, corsHeaders);
    }
  }
};

// ============================================================================
// EDITORIAL PHILOSOPHY & DOMAIN REPOSITORIES
// ============================================================================
const HUMAN_PRECISION_CORE = [
  'You are an experienced senior copywriter and editorial director.',
  'Write like a thoughtful human, never a stripped-down tagline bot: use proper, natural, punctuated sentences with breathing room. Use a sharp hook where a hook belongs, and a clear explanatory sentence where nuance or scene-setting belongs.',
  'Recognize good writing: if the user\'s draft already has strong bones, imagery, or cadence, preserve and elevate those bones (return verdict "KEEP" or "POLISH") instead of gutting it into a 5-word stub.',
  'Avoid generic AI filler ("unlock", "elevate", "seamless", "game-changer", "next-gen", "cutting-edge", "empower", "reimagine", "in today\'s world").',
  'Always include a "copyApproach" field starting with "Here\'s a hint: " that explains the strategic angle or framing approach—not just a command to shorten the text.',
  'Return ONLY a valid JSON object matching the requested schema. No markdown fences or extra text.'
].join(' ');

const MED_BLOG_REPO = [
  // Medicine / Clinical
  {
    id: 'cleveland-clinic',
    category: 'medicine',
    brand: 'Cleveland Clinic Health Essentials',
    url: 'https://health.clevelandclinic.org',
    voice: 'Warm, physician-backed, everyday explainer voice. Short, scannable sentences that guide patients through checkups and routine care without stiffness.',
    exampleShift: '"what to expect at your next checkup" instead of "standard diagnostic intake"'
  },
  {
    id: 'mayo-clinic',
    category: 'medicine',
    brand: 'Mayo Clinic',
    url: 'https://www.mayoclinic.org',
    voice: 'Calm, trustworthy plain-language clarity. One idea per sentence; explains symptoms, screenings, and care plans without alarm or jargon.',
    exampleShift: '"supporting your care plan" instead of "patient compliance"'
  },
  {
    id: 'harvard-health',
    category: 'medicine',
    brand: 'Harvard Health Publishing',
    url: 'https://www.health.harvard.edu',
    voice: 'Measured, evidence-first medical journalism that separates proven habits from hype with clean prose and honest nuance.',
    exampleShift: '"regular visits catch changes early" instead of "best checkup possible"'
  },
  {
    id: 'hospice-uk',
    category: 'medicine',
    brand: 'Hospice UK',
    url: 'https://www.hospiceuk.org',
    voice: 'Gentle, dignified warmth reserved for palliative, serious-illness, or emotionally heavy care topics. Softens blunt clinical phrasing without hiding meaning.',
    exampleShift: '"comfort-focused care" instead of blunt "end-of-life management"'
  },
  {
    id: 'nejm-plain',
    category: 'medicine',
    brand: 'NEJM Plain Language',
    url: 'https://www.nejm.org',
    voice: 'Respectful peer-level precision keeping accurate clinical terms intact while tightening sentence flow for fast clinician reading.',
    exampleShift: '"Early consults improve symptom alignment" instead of verbose passive summaries'
  },
  // Wellness
  {
    id: 'well-and-good',
    category: 'wellness',
    brand: 'Well+Good',
    url: 'https://www.wellandgood.com',
    voice: 'Approachable, modern wellness editorial tone that makes preventive habits feel realistic and inviting rather than preachy.',
    exampleShift: '"simple habits that protect your energy" instead of "lifestyle adherence"'
  },
  {
    id: 'greater-good',
    category: 'wellness',
    brand: 'Greater Good Magazine',
    url: 'https://greatergood.berkeley.edu',
    voice: 'Thoughtful, psychology-grounded prose connecting research and human trust in calm, relatable language.',
    exampleShift: '"small check-ins build trust over time" instead of "constant focus on receptiveness"'
  },
  {
    id: 'headspace',
    category: 'wellness',
    brand: 'Headspace Blog',
    url: 'https://www.headspace.com/blog',
    voice: 'Light, unhurried, reassuring phrasing designed to lower anxiety around appointments, stress, or daily health routines.',
    exampleShift: '"take your checkup one easy step at a time" instead of "comprehensive screening protocol"'
  },
  {
    id: 'one-medical',
    category: 'wellness',
    brand: 'One Medical Blog',
    url: 'https://www.onemedical.com/blog/',
    voice: 'Low-friction, modern primary-care tone that sounds like a helpful clinician texting you clear next steps.',
    exampleShift: '"Book a visit with a team that listens first" instead of "Schedule clinical intake"'
  },
  // Fitness
  {
    id: 'precision-nutrition',
    category: 'fitness',
    brand: 'Precision Nutrition',
    url: 'https://www.precisionnutrition.com/blog',
    voice: 'Behavior-first coaching voice built on realistic routines, trade-offs, and collaborative guidance—never lecturing.',
    exampleShift: '"build a health rhythm that fits your week" instead of "strict compliance"'
  },
  {
    id: 'nerd-fitness',
    category: 'fitness',
    brand: 'Nerd Fitness',
    url: 'https://www.nerdfitness.com/blog/',
    voice: 'Encouraging, zero-intimidation beginner-friendly coaching voice with plain English and small actionable wins.',
    exampleShift: '"start with one check-in you will actually keep" instead of "optimize adherence"'
  },
  {
    id: 'stronger-by-science',
    category: 'fitness',
    brand: 'Stronger By Science',
    url: 'https://www.strongerbyscience.com',
    voice: 'Crisp, analytical, no-hype fitness writing that explains the "why" cleanly with transparent caveats.',
    exampleShift: '"consistent screenings catch drift early" instead of vague "peak wellness"'
  }
];

const MED_JARGON = [
  'dyslipidemia','hypertriglyceridemia','adjudication','cholecystectomy','laparoscopic',
  'preoperative','deferral','therapeutic','efficacy','regimen','hypertension','myocardial',
  'idiopathic','pathophysiology','contraindicated','pharmacotherapeutic','hyperglycemia','titration'
];

function pickMedBlogServer(mode, blogCategory, draft, selectedBlog) {
  if (selectedBlog && typeof selectedBlog === 'object' && selectedBlog.brand) {
    const known = MED_BLOG_REPO.find(b => b.id === selectedBlog.id || b.brand === selectedBlog.brand);
    return known || {
      id: selectedBlog.id || 'custom',
      category: selectedBlog.category || (blogCategory && blogCategory !== 'auto' ? blogCategory : 'medicine'),
      brand: String(selectedBlog.brand),
      url: String(selectedBlog.url || ''),
      voice: String(selectedBlog.voice || 'Calm, clear, evidence-backed health writing.'),
      exampleShift: String(selectedBlog.exampleShift || '')
    };
  }

  const txt = String(draft || '').toLowerCase();
  const cat = ['medicine', 'wellness', 'fitness'].includes(blogCategory) ? blogCategory : 'auto';

  if (cat === 'fitness' || (cat === 'auto' && /\b(workout|strength|gym|cardio|run|lift|protein|recovery|muscle|reps|training|mobility|stamina|fitness)\b/i.test(txt))) {
    if (/\b(study|data|evidence|hypertrophy|vo2|metabolic|research|science)\b/i.test(txt)) return MED_BLOG_REPO.find(b => b.id === 'stronger-by-science');
    if (/\b(beginner|start|first|scared|habit|easy|simple)\b/i.test(txt)) return MED_BLOG_REPO.find(b => b.id === 'nerd-fitness');
    return MED_BLOG_REPO.find(b => b.id === 'precision-nutrition');
  }

  if (cat === 'wellness' || (cat === 'auto' && /\b(sleep|stress|mindful|burnout|anxiety|meditat|self-care|mental|calm|energy|mood|relax|wellbeing|wellness)\b/i.test(txt))) {
    if (/\b(trust|relationship|empathy|research|gratitude|connection)\b/i.test(txt)) return MED_BLOG_REPO.find(b => b.id === 'greater-good');
    if (/\b(breath|overwhelm|anxiety|sleep|rest|calm)\b/i.test(txt)) return MED_BLOG_REPO.find(b => b.id === 'headspace');
    return MED_BLOG_REPO.find(b => b.id === 'well-and-good');
  }

  if (/\b(palliative|hospice|end-of-life|terminal|grief|bereave|dying|comfort care)\b/i.test(txt)) {
    return MED_BLOG_REPO.find(b => b.id === 'hospice-uk');
  }
  if (mode === 'clinical' || /\b(cohort|endpoint|biomarker|meta-analysis|randomi[sz]ed|hcp|clinician|efficacy|pathophysiology)\b/i.test(txt)) {
    return MED_BLOG_REPO.find(b => b.id === 'harvard-health');
  }
  if (mode === 'other') return MED_BLOG_REPO.find(b => b.id === 'one-medical');
  if (mode === 'product') return MED_BLOG_REPO.find(b => b.id === 'mayo-clinic');
  return MED_BLOG_REPO.find(b => b.id === 'cleveland-clinic');
}

function getDefaultAdditionalMedBlogs(primaryId, category) {
  const sameCat = MED_BLOG_REPO.filter(b => b.id !== primaryId && b.category === category).slice(0, 1);
  const cross = ['medicine', 'wellness', 'fitness']
    .filter(c => c !== category)
    .map(c => MED_BLOG_REPO.find(b => b.category === c && b.id !== primaryId))
    .filter(Boolean);
  return [...sameCat, ...cross].slice(0, 3).map(b => ({
    title: b.brand,
    category: b.category,
    source: b.brand,
    url: b.url,
    note: b.voice.split('.')[0] + '.'
  }));
}

function calcMedMetricsServer(text, mode) {
  const words = String(text || '').match(/\b[a-zA-Z]+\b/g) || [];
  const wc = Math.max(1, words.length);
  const sents = String(text || '').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
  const sc = Math.max(1, sents.length);
  const avgSL = wc / sc;
  const jHits = words.filter(w => MED_JARGON.includes(w.toLowerCase()) || /(itis|ectomy|pathy|emia|scopy)/i.test(w)).length;
  const passive = (String(text || '').match(/\b(is|are|was|were|be|been)\s+[a-z]+(ed|en)\b/gi) || []).length;
  const jargonWeight = mode === 'clinical' ? 14 : mode === 'product' ? 24 : 36;
  const comp = Math.min(10, Math.max(0.8, Number(((jHits / wc) * jargonWeight + (avgSL / 16) * 3.8 + (passive / sc) * 1.8).toFixed(1))));
  return { comp, avgSL, jHits, passive, wc };
}

const VERTICAL_RULES = {
  'Bicycles & Mobility': {
    banned: ['zero drag', 'aerospace-grade', 'defies gravity', 'game-changer', 'unlock your potential', 'next-gen'],
    defaultHeadingMap: {
      hero: 'Hero Headline',
      module: 'Frame & Drivetrain Proof',
      helper: 'Fit, Trade-In & Financing',
      cta: 'Primary Conversion CTA',
      empty: 'Warranty & Dealer Support'
    }
  },
  'Consumer Hardware & Electronics': {
    banned: ['revolutionary', 'magic', 'game-changer', 'disruptive', 'best-in-class'],
    defaultHeadingMap: {
      hero: 'Hero Headline',
      module: 'Hardware & Architecture Proof',
      helper: 'Trade-In & Financing',
      cta: 'Configure & Buy CTA',
      empty: 'Setup & Care'
    }
  },
  'Fintech & Quant Wealth': {
    banned: ['guaranteed returns', 'risk-free', 'get rich', 'unlock financial freedom', 'no-brainer'],
    defaultHeadingMap: {
      hero: 'Thesis Headline',
      module: 'Methodology & Risk Proof',
      helper: 'Disclosures & Fee Clarity',
      cta: 'Start Allocation',
      empty: 'Governance & Reporting'
    }
  },
  'Healthcare & Clinics': {
    banned: ['miracle cure', 'instant relief', '100% effective', 'doctor-approved hype'],
    defaultHeadingMap: {
      hero: 'Care Headline',
      module: 'Clinical & Prep Guidance',
      helper: 'Eligibility & Safety Note',
      cta: 'Book Consultation',
      empty: 'Patient Support'
    }
  }
};

function getVerticalRule(industry) {
  return VERTICAL_RULES[industry] || {
    banned: ['game-changer', 'next-gen', 'cutting-edge', 'synergistic', 'unlock your potential', 'best-in-class'],
    defaultHeadingMap: {
      hero: 'Hero Headline',
      module: 'Value & Proof Module',
      helper: 'Friction & Terms Helper',
      cta: 'Primary CTA',
      empty: 'Retention Strip'
    }
  };
}

function normalizeLabelForVertical(rawLabel, industry, surface, index) {
  const lbl = String(rawLabel || '').trim();
  const rule = getVerticalRule(industry);
  const looksHardwareSpecific = /\b(camera|chip|sensor|face\s*id|lidar|ios|macbook|iphone)\b/i.test(lbl);
  if (industry !== 'Consumer Hardware & Electronics' && looksHardwareSpecific) {
    return rule.defaultHeadingMap[surface] || `Section ${index + 1}`;
  }
  return lbl || rule.defaultHeadingMap[surface] || `Section ${index + 1}`;
}

function surfaceWordCeiling(surface) {
  if (surface === 'cta') return 5;
  if (surface === 'hero') return 26;
  if (surface === 'helper' || surface === 'error') return 18;
  if (surface === 'empty') return 18;
  return 28;
}

function tokenizeContent(text) {
  const stop = new Set(['the', 'and', 'for', 'with', 'your', 'that', 'this', 'from', 'into', 'are', 'is', 'on', 'to', 'of', 'a', 'an', 'or', 'by', 'in']);
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stop.has(w));
}

function nGramOverlapRatio(a, b, n = 3) {
  const ta = tokenizeContent(a);
  const tb = tokenizeContent(b);
  if (ta.length < n || tb.length < n) return 0;
  const setA = new Set();
  for (let i = 0; i <= ta.length - n; i++) setA.add(ta.slice(i, i + n).join(' '));
  let hits = 0;
  let total = 0;
  for (let i = 0; i <= tb.length - n; i++) {
    total++;
    if (setA.has(tb.slice(i, i + n).join(' '))) hits++;
  }
  return total ? hits / total : 0;
}

function detectRiskFlags(text, rule) {
  const flags = [];
  const lower = String(text || '').toLowerCase();
  for (const phrase of rule.banned) {
    if (lower.includes(phrase)) flags.push(`Banned claim/cliché: "${phrase}"`);
  }
  if (/\b0%\s*(apr|financing|emi)\b/i.test(text) && !/\b(select|terms|tenure|eligib|subject to)\b/i.test(text)) {
    flags.push('Compliance: 0% financing needs tenure/eligibility caveat');
  }
  if (/\b(guaranteed|risk-free|100%)\b/i.test(text)) {
    flags.push('Claim risk: absolute guarantee requires substantiation');
  }
  return flags;
}

function brandBriefInstructions(brief) {
  if (!brief || typeof brief !== 'object') return '';
  const parts = [];
  if (brief.title) parts.push(`Brand: ${brief.title}.`);
  if (brief.positioning) parts.push(`Positioning: ${brief.positioning}`);
  if (brief.tone) parts.push(`Tone: ${brief.tone}`);
  if (brief.syntaxRules) parts.push(`Syntax Rules: ${brief.syntaxRules}`);
  if (Array.isArray(brief.weSay) && brief.weSay.length) parts.push(`Use vocabulary like: ${brief.weSay.join(', ')}.`);
  if (Array.isArray(brief.weNeverSay) && brief.weNeverSay.length) parts.push(`Never use: ${brief.weNeverSay.join(', ')}.`);
  return parts.length ? `Uploaded Brand Brief Context — ${parts.join(' ')}` : '';
}

// ============================================================================
// FINANCE (LATERAL ENRICHMENT + HARD USER LINK OVERRIDE + ALT SOURCES)
// ============================================================================
async function handleFinance(ai, models, payload) {
  const mode = String(payload.mode || 'idea-only');
  const statInput = String(payload.statInput || '').trim();
  const urlMatch = statInput.match(/https?:\/\/[^\s)]+/i);
  const userUrl = urlMatch ? urlMatch[0] : '';

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Refine financial copy for region "${payload.region || 'India'}" (mode: ${mode}).`,
    'Preserve the user\'s thesis and write natural, complete sentences (24-75 words) that pair a concrete metric or institutional proof with a clear reader takeaway or next step. Avoid hype or return guarantees.',
    'Always provide a grounded suggestedStat plus 2-3 useful additionalSources (credible institutional or financial publication URLs) so the user can copy or feed them back into the stat box.',
    'Flag any unverified claims in factCorrection.',
    mode === 'add-stat' && statInput
      ? [
          `User supplied stat/link: "${statInput}".`,
          'Judge whether it is directly on-topic for this copy/region: set userLinkRelevant=true if directly relevant, else false.',
          'CRITICAL: When userLinkRelevant=false, DO NOT discard the link—weave its angle into "copy" as a smart lateral enrichment (analogy, behavioral contrast, or macro parallel), explain that lateral bridge in factCorrection (noting to swap in a direct primary link if compliance requires), and keep a grounded financial source in suggestedStat.url.',
          'When userLinkRelevant=true and a URL was provided, preserve that exact URL in suggestedStat.url.'
        ].join(' ')
      : '',
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copy":"...","copyApproach":"Here\'s a hint: ...","factCorrection":"","userLinkRelevant":true,"lateralEnrichmentUsed":false,"recommendedRegion":"","regionReason":"","suggestedStat":{"region":"","as_of":"","stat":"","source":"","url":""},"additionalSources":[{"title":"","source":"","url":"","note":""}],"suggestions":["2-3 editorial pointers"]}'
  ].filter(Boolean).join('\n');

  const parsed = await runFastJson(ai, models, system, compact({
    region: payload.region,
    mode,
    idea: payload.idea,
    statInput
  }), 0.32, 950, { verdict: 'POLISH', copy: payload.idea || '', suggestions: [] });

  if (mode === 'add-stat' && userUrl) {
    if (parsed.userLinkRelevant !== false) {
      parsed.userLinkRelevant = true;
      parsed.lateralEnrichmentUsed = false;
      parsed.suggestedStat = parsed.suggestedStat && typeof parsed.suggestedStat === 'object'
        ? parsed.suggestedStat
        : { region: payload.region || '', as_of: 'User Source', stat: statInput, source: 'User-provided link', url: userUrl };
      parsed.suggestedStat.url = userUrl;
    } else {
      parsed.lateralEnrichmentUsed = true;
    }
  }
  return parsed;
}

// ============================================================================
// MEDICINE (MEDICINE, WELLNESS & FITNESS BLOGS + GUARDRAIL ENFORCEMENT)
// ============================================================================
async function handleMedical(ai, models, payload) {
  const mode = String(payload.contentType || 'patient');
  const g = payload.guardrail || {};
  const maxComp = Number(g.maxComp) || (mode === 'clinical' ? 7.5 : mode === 'product' ? 5.8 : mode === 'other' ? 4.0 : 4.5);
  const minConv = Number(g.minConv) || (mode === 'clinical' || mode === 'other' ? 8.5 : 8.0);
  const maxSL = Number(g.maxSL) || (mode === 'clinical' ? 20 : mode === 'product' ? 16 : mode === 'other' ? 12 : 14);
  const blogCategory = String(payload.blogCategory || 'auto').toLowerCase();
  const blogMode = String(payload.blogMode || 'idea-only');
  const blogInput = String(payload.blogInput || '').trim();
  const urlMatch = blogInput.match(/https?:\/\/[^\s)]+/i);
  const userUrl = urlMatch ? urlMatch[0] : '';

  const draft = String(payload.draft || '').trim();
  const beforeMetrics = calcMedMetricsServer(draft, mode);
  const beforeComp = Number(payload.originalComplexity) || beforeMetrics.comp;
  const targetMaxComp = Math.min(maxComp, beforeComp);

  const primaryBlog = pickMedBlogServer(mode, blogCategory, draft, payload.selectedBlog || payload.benchmark);
  const fallbackExtras = getDefaultAdditionalMedBlogs(primaryBlog.id, primaryBlog.category);

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Refine health copy for mode "${mode}" informed by the tone of **${primaryBlog.brand}** (${primaryBlog.category} blog).`,
    `Voice Reference (${primaryBlog.category.toUpperCase()}): ${primaryBlog.brand} — ${primaryBlog.voice}`,
    primaryBlog.exampleShift ? `Example tonal shift: ${primaryBlog.exampleShift}.` : '',
    'CATEGORY TONE FIT: Do NOT use soft palliative/hospice phrasing unless the draft actually involves palliative, terminal, or serious-illness care. For routine checkups, wellness habits, or fitness guidance, match the natural warmth, coaching clarity, or evidence-led crispness of medicine, wellness, and fitness blogs.',
    `HARD READABILITY RULES: Keep average sentence length <= ${maxSL} words (split long sentences cleanly with periods!), zero passive voice where active is clearer, and complexity strictly <= ${targetMaxComp.toFixed(1)} (must be simpler than or equal to the original draft's ${beforeComp.toFixed(1)}). Maintain Conveyance >= ${minConv}. Never invent clinical claims or dosages.`,
    blogMode === 'add-blog' && blogInput
      ? [
          `User supplied blog reference/link: "${blogInput}".`,
          'Judge whether it directly fits this copy: set userLinkRelevant=true if directly relevant, else false.',
          'When userLinkRelevant=false, DO NOT discard it—draw a smart lateral tonal/framing cue from it into "copy" and explain the lateral bridge in factCorrection.',
          'When userLinkRelevant=true and a URL was provided, preserve that exact URL in primarySource.url.'
        ].join(' ')
      : '',
    'Also return 2-3 real medicine, wellness, or fitness blog references in additionalSources (use homepage/blog root URLs only—never invent deep article slugs that might 404).',
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copy":"...","copyApproach":"Here\'s a hint: ...","factCorrection":"","userLinkRelevant":true,"lateralEnrichmentUsed":false,"conveyanceScore":8.8,"recommendedFormat":"patient|product|clinical|other","formatReason":"","recommendedBlogCategory":"medicine|wellness|fitness","primarySource":{"title":"","category":"medicine|wellness|fitness","url":"","toneCue":"","exampleShift":""},"additionalSources":[{"title":"","category":"medicine|wellness|fitness","source":"","url":"","note":""}],"suggestions":["2-3 editorial notes"]}'
  ].filter(Boolean).join('\n');

  const parsed = await runFastJson(ai, models, system, compact({
    contentType: mode,
    blogCategory,
    blogMode,
    blogInput,
    guardrail: { maxComp, minConv, maxSL },
    originalComplexity: beforeComp,
    selectedBlog: primaryBlog,
    draft
  }), 0.35, 1000, { verdict: 'POLISH', copy: draft, conveyanceScore: 8.2, suggestions: [] });

  // Single tightening pass if sentence length or complexity regressed
  let finalCopy = String(parsed.copy || draft).trim();
  let afterMetrics = calcMedMetricsServer(finalCopy, mode);
  if (finalCopy && (afterMetrics.avgSL > maxSL || afterMetrics.comp > Math.max(maxComp, beforeComp) + 0.05)) {
    const fixSystem = [
      'You are tightening health copy to pass strict readability guardrails WITHOUT losing human warmth or the voice of the target blog.',
      `Target blog voice (${primaryBlog.category}): ${primaryBlog.brand} — ${primaryBlog.voice}`,
      `Current rewrite scored Complexity ${afterMetrics.comp.toFixed(1)} (target <= ${targetMaxComp.toFixed(1)}) and Avg Sentence ${afterMetrics.avgSL.toFixed(1)}w (target <= ${maxSL}w) with ${afterMetrics.passive} passive hit(s).`,
      'Split long sentences cleanly with periods, replace passive verbs with active ones ("We listen to you" instead of "needs are addressed"), keep words concrete and human.',
      'Return ONLY JSON: {"copy":"..."}'
    ].join('\n');
    const tightened = await runFastJson(ai, models, fixSystem, { draft, currentCopy: finalCopy }, 0.25, 450, null);
    if (tightened && typeof tightened.copy === 'string' && tightened.copy.trim()) {
      const m2 = calcMedMetricsServer(tightened.copy.trim(), mode);
      if (m2.comp < afterMetrics.comp || (m2.comp <= afterMetrics.comp && m2.avgSL < afterMetrics.avgSL)) {
        finalCopy = tightened.copy.trim();
        afterMetrics = m2;
      }
    }
  }
  parsed.copy = finalCopy;

  // Populate clean primarySource & additionalSources across medicine, wellness, fitness
  const aiPrimary = parsed.primarySource && typeof parsed.primarySource === 'object' ? parsed.primarySource : {};
  parsed.primarySource = {
    title: String(aiPrimary.title || primaryBlog.brand),
    category: ['medicine', 'wellness', 'fitness'].includes(aiPrimary.category) ? aiPrimary.category : primaryBlog.category,
    url: String(aiPrimary.url || primaryBlog.url || ''),
    toneCue: String(aiPrimary.toneCue || primaryBlog.voice),
    exampleShift: String(aiPrimary.exampleShift || primaryBlog.exampleShift || '')
  };
  parsed.recommendedBlogCategory = parsed.recommendedBlogCategory || parsed.primarySource.category;

  if (blogMode === 'add-blog' && userUrl) {
    if (parsed.userLinkRelevant !== false) {
      parsed.userLinkRelevant = true;
      parsed.lateralEnrichmentUsed = false;
      parsed.primarySource.url = userUrl;
      parsed.primarySource.title = aiPrimary.title || 'User-provided blog reference';
    } else {
      parsed.lateralEnrichmentUsed = true;
    }
  }

  const aiExtras = Array.isArray(parsed.additionalSources)
    ? parsed.additionalSources.filter(s => s && (s.title || s.source))
    : [];
  parsed.additionalSources = aiExtras.length >= 2 ? aiExtras.slice(0, 4) : fallbackExtras;

  return parsed;
}

// ============================================================================
// FASHION (BREATHING ROOM, COMPLETE SENTENCES, PRESERVED IMAGERY)
// ============================================================================
async function handleFashion(ai, models, payload) {
  const isDelicate = /silk|lingerie|intimates|bridal|resort|shirting/i.test(String(payload.category || ''));
  const isCustom = Boolean(payload.isCustomBrand);

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Rewrite fashion copy for "${payload.category || 'Apparel'}" in the voice of "${payload.brand || 'Brand'}".`,
    `Brand Tonality Profile: ${payload.brandTonality || 'Disciplined, tactile, understated'}.`,
    'BREATHING ROOM RULE: Write 2 to 3 complete, properly punctuated sentences (24 to 50 words). Do NOT reduce a vivid scene into a 7-word fragment. Keep the user\'s atmosphere and explain how the craft, silhouette, or scent notes bring that feeling to life—cleanly, without melodrama or purple prose.',
    isDelicate
      ? 'Anchor in drape, gauge, seam finish, sheen, or weave. Never use "heavyweight".'
      : 'Anchor in 2+ concrete craft, material, or fragrance notes woven into real sentences.',
    isCustom
      ? 'Also include structuralFeedback: {"positioning":"","tonalArchitecture":"","differentiation":"","audienceCue":""}.'
      : '',
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copy":"...","copyApproach":"Here\'s a hint: ...","tonalityNote":"1 clear sentence on cadence choice","structuralFeedback":null,"suggestions":["2-3 editorial pointers"]}'
  ].filter(Boolean).join('\n');

  return runFastJson(ai, models, system, compact({
    category: payload.category,
    brand: payload.brand,
    isCustomBrand: isCustom,
    brandColors: payload.brandColors,
    draft: payload.draft
  }), 0.48, isCustom ? 850 : 650, { verdict: 'POLISH', copy: payload.draft || '', suggestions: [] });
}

// ============================================================================
// BRANDING (RICHER COPY + TARGET PLATFORMS + FORMATTED CHAT)
// ============================================================================
async function handleBranding(ai, models, payload) {
  const isFollowUp = Boolean(payload.followUpQuestion && payload.currentBrief);
  const brandName = String(payload.brandName || '').trim();
  const industry = String(payload.industry || 'Brand');
  const benchmarks = Array.isArray(payload.benchmarks) ? payload.benchmarks : [];
  const targetPlatforms = Array.isArray(payload.targetPlatforms) ? payload.targetPlatforms : [];
  const chatHistory = Array.isArray(payload.chatHistory) ? payload.chatHistory.slice(-4) : [];

  if (isFollowUp) {
    const system = [
      HUMAN_PRECISION_CORE,
      `Task: Candid strategist follow-up for "${brandName || industry}" (industry: ${industry}; benchmarks: ${benchmarks.join(', ') || 'none'}).`,
      'FORMATTING RULE: Whenever you provide multiple options (e.g., 3 taglines, headlines, or angles), put EACH numbered item on its own separate line using newline breaks ("1. Option one\\n2. Option two\\n3. Option three") followed by a blank line and a short 1-2 sentence rationale. Never squash numbered lists into one paragraph.',
      'Only populate positioningLine/tagline/bio if the user explicitly asked to update them.',
      'Schema: {"reply":"well-formatted multiline response","positioningLine":"","tagline":"","bio":""}'
    ].join('\n');

    const parsed = await runFastJson(ai, models, system, compact({
      brandName,
      question: payload.followUpQuestion,
      currentBrief: payload.currentBrief,
      chatHistory
    }), 0.5, 750, {});

    return {
      verdict: 'KEEP',
      reply: String(parsed.reply || '').trim() || 'Tell me which angle you want to test and I will write formatted options.',
      positioningLine: parsed.positioningLine || '',
      tagline: parsed.tagline || '',
      bio: parsed.bio || ''
    };
  }

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Build a substantive, agency-grade Brand Brief for "${brandName || 'this brand'}" in "${industry}" against benchmarks: ${benchmarks.join(', ') || 'infer 2-3 real category rivals'}.`,
    payload.conversationalPrompt ? `Strategist direction: ${payload.conversationalPrompt}` : '',
    targetPlatforms.length ? `User-selected target platforms: ${targetPlatforms.join(', ')}. Respect these when setting targetPlatforms and excludedPlatforms.` : 'Recommend the most realistic targetPlatforms and excludedPlatforms (from: Meta, Google Search, LinkedIn, YouTube / Reels, X) based on where this business actually acquires customers.',
    'ANTI-PITHINESS RULE: Do NOT write tiny generic stubs like "Systematic investing for the modern investor" or "Invest with clarity".',
    '- positioningLine: 1-2 full, specific sentences (20-40 words) stating who it serves, the concrete mechanism, and the category compromise it rejects.',
    '- tagline: 4-8 distinctive, ownable words.',
    '- bio: 2-3 natural, human sentences (35-65 words) written in the brand\'s actual voice (never just repeat the industry dropdown name as the brand name).',
    '- weSay: 4 concrete vocabulary phrases; weNeverSay: 3 high-signal banned clichés.',
    'recommendedHarmony must be one of: analogous, complementary, splitComplementary, triad, square, compound, shades, monochromatic.',
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copyApproach":"Here\'s a hint: ...","comparativeStudy":[{"benchmark":"","theirTerritory":"","categoryGap":"","ourEdge":""}],"strategicFoundation":{"targetAudience":"","coreTension":"","singleMindedProposition":"","reasonsToBelieve":["..."]},"positioningLine":"","tagline":"","bio":"","toneMechanics":{"personality":"","syntaxRules":""},"weSay":["..."],"weNeverSay":["..."],"targetPlatforms":["Meta","YouTube / Reels"],"excludedPlatforms":["LinkedIn"],"platformRationale":"","recommendedHarmony":"analogous","recommendationReason":"","suggestions":["2-3 strategic notes"]}'
  ].filter(Boolean).join('\n');

  const parsed = await runFastJson(ai, models, system, compact({
    brandName,
    draft: payload.draft,
    benchmarks,
    targetPlatforms,
    anchorColors: payload.anchorColors,
    activeHarmony: payload.activeHarmony,
    chatHistory
  }), 0.45, 1450, {});

  return {
    verdict: parsed.verdict || 'POLISH',
    copyApproach: parsed.copyApproach || '',
    comparativeStudy: Array.isArray(parsed.comparativeStudy) ? parsed.comparativeStudy : [],
    strategicFoundation: parsed.strategicFoundation || null,
    positioningLine: parsed.positioningLine || '',
    tagline: parsed.tagline || '',
    bio: parsed.bio || '',
    toneMechanics: parsed.toneMechanics || null,
    weSay: Array.isArray(parsed.weSay) ? parsed.weSay.slice(0, 4) : [],
    weNeverSay: Array.isArray(parsed.weNeverSay) ? parsed.weNeverSay.slice(0, 3) : [],
    targetPlatforms: Array.isArray(parsed.targetPlatforms) && parsed.targetPlatforms.length ? parsed.targetPlatforms : targetPlatforms,
    excludedPlatforms: Array.isArray(parsed.excludedPlatforms) ? parsed.excludedPlatforms : [],
    platformRationale: parsed.platformRationale || '',
    recommendedHarmony: parsed.recommendedHarmony || 'analogous',
    recommendationReason: parsed.recommendationReason || '',
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 4) : []
  };
}

async function handleBrandingInspiration(ai, models, payload) {
  const system = [
    HUMAN_PRECISION_CORE,
    'Task: Return 4 real, distinct brand benchmarks matching the industry/query (never invent fake brands; avoid excludeBrands).',
    'Schema: {"searchFocus":"","benchmarks":[{"brand":"","origin":"","url":"https://...","palette":["#111111","#E5E7EB","#2563EB"],"harmonyMatch":"analogous","whyItWorks":"","stealThis":""}]}'
  ].join('\n');

  return runFastJson(ai, models, system, compact({
    query: payload.query,
    industry: payload.industry,
    draft: payload.draft,
    activeHarmony: payload.activeHarmony,
    excludeBrands: (payload.excludeBrands || []).slice(-8)
  }), 0.5, 900, { searchFocus: payload.industry || 'Benchmarks', benchmarks: [] });
}

// ============================================================================
// PERFORMANCE (FULL CHARACTER LIMIT UTILIZATION + CLEAN BOUNDARY RETRIES)
// ============================================================================
const PERF_PLATFORM_MAP = {
  'Meta': 'Meta Primary Text',
  'Meta Primary Text': 'Meta Primary Text',
  'Google Search': 'Google Search Headline',
  'Google Search Headline': 'Google Search Headline',
  'LinkedIn': 'LinkedIn Ad Intro',
  'LinkedIn Ad Intro': 'LinkedIn Ad Intro',
  'YouTube / Reels': 'YouTube / Reels Hook',
  'YouTube / Reels Hook': 'YouTube / Reels Hook',
  'X': 'X / Twitter Ad',
  'X / Twitter': 'X / Twitter Ad',
  'X / Twitter Ad': 'X / Twitter Ad'
};

function resolveAllowedPerfPlatforms(brandBrief) {
  const raw = Array.isArray(brandBrief?.targetPlatforms) ? brandBrief.targetPlatforms : [];
  return [...new Set(raw.map(p => PERF_PLATFORM_MAP[String(p).trim()]).filter(Boolean))];
}

function trimHookCleanly(text, maxChars, minChars) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (clean.length <= maxChars) return clean;

  // Prefer trimming at the end of a complete sentence inside the budget
  const windowSlice = clean.slice(0, maxChars);
  const sentenceEnds = [...windowSlice.matchAll(/[.!?](?=\s|$)/g)];
  if (sentenceEnds.length) {
    const lastEnd = sentenceEnds[sentenceEnds.length - 1].index + 1;
    if (lastEnd >= Math.round(minChars * 0.7)) return windowSlice.slice(0, lastEnd).trim();
  }

  // Last-resort clean word-boundary trim (leave room for closing period if needed)
  const budget = /[.!?]$/.test(windowSlice) ? maxChars : maxChars - 1;
  const sliced = clean.slice(0, budget);
  const lastSpace = sliced.lastIndexOf(' ');
  let out = (lastSpace > budget * 0.55 ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[,;:\-–—]+$/g, '')
    .replace(/\b(and|or|but|so|to|for|with|of|in|on|at|by|from|that|the|a|an|your|our|their|is|are|be|who|how|why)$/i, '')
    .replace(/[,;:\-–—]+$/g, '')
    .trim();
  if (!out) return clean.slice(0, maxChars).trim();
  return /[.!?]$/.test(out) ? out : `${out}.`;
}

async function handlePerformance(ai, models, payload) {
  const lim = Math.max(20, Math.min(300, Number(payload.charLimit) || 125));
  const brief = payload.brandBrief || null;
  const allowedPlatforms = resolveAllowedPerfPlatforms(brief);
  const allPlatforms = ['Meta Primary Text', 'Google Search Headline', 'LinkedIn Ad Intro', 'YouTube / Reels Hook', 'X / Twitter Ad'];
  const platformChoices = allowedPlatforms.length ? allowedPlatforms : allPlatforms;
  const targetMinChars = lim <= 40 ? Math.max(18, Math.round(lim * 0.72)) : Math.round(lim * 0.75);

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Write 3 human, scroll-stopping ad hooks for "${payload.platform || 'Meta Primary Text'}" (character cap: ${lim} chars).`,
    brandBriefInstructions(brief),
    `HARD LENGTH RULE: EVERY single hook MUST be between ${targetMinChars} and ${lim} characters (including spaces and punctuation). Use the character budget properly! Do NOT output short 3-6 word fragments under ${targetMinChars} chars (for example, for a 90-char cap never write "Leads slipping away?" [20 chars] — write a complete, sharp 70-88 char hook). Do NOT stop mid-sentence or leave unfinished clauses.`,
    'Never fabricate numbers/stats unless the user supplied one.',
    `PLATFORM RECOMMENDATION RULE: recommendedPlatform MUST be chosen strictly from [${platformChoices.join(' | ')}]. NEVER recommend a platform outside that list${allowedPlatforms.length ? ' (the uploaded brand brief restricts active channels)' : ''}.`,
    'Give 3 distinct angles: (1) Contrarian / Tension (include ? or contrast), (2) Mechanism / Concrete Value, (3) Cost-of-Inaction / Payoff.',
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copyApproach":"Here\'s a hint: ...","detectedProduct":"","targetAudience":"","recommendedFormat":"e.g. Meta Static / Carousel Ad","recommendedPlatform":"exact value from allowed list","formatReason":"","hooks":[{"angle":"","text":""}],"suggestions":["2-3 editorial notes"]}'
  ].filter(Boolean).join('\n');

  const parsed = await runFastJson(ai, models, system, compact({
    platform: payload.platform,
    charLimit: lim,
    minChars: targetMinChars,
    draft: payload.draft,
    brandBrief: brief
  }), 0.48, 1050, { verdict: 'POLISH', hooks: [], suggestions: [] });

  // Enforce allowed platform filter on the Worker side as well
  if (allowedPlatforms.length) {
    const rec = PERF_PLATFORM_MAP[String(parsed.recommendedPlatform || '').trim()] || parsed.recommendedPlatform;
    if (!allowedPlatforms.includes(rec)) {
      parsed.recommendedPlatform = allowedPlatforms[0];
      parsed.recommendedFormat = `${allowedPlatforms[0]} (Aligned with Brand Brief)`;
      parsed.formatReason = `Filtered to your Brand Brief's active channels (${allowedPlatforms.join(', ')}).`;
    } else {
      parsed.recommendedPlatform = rec;
    }
  } else if (parsed.recommendedPlatform && !allPlatforms.includes(parsed.recommendedPlatform)) {
    parsed.recommendedPlatform = PERF_PLATFORM_MAP[parsed.recommendedPlatform] || payload.platform || 'Meta Primary Text';
  }

  if (Array.isArray(parsed.hooks)) {
    let hooks = parsed.hooks.slice(0, 3).map((h, i) => ({
      angle: String(h?.angle || `Angle ${i + 1}`),
      text: String(h?.text || '').trim().replace(/\s+/g, ' ')
    }));

    // Automatic length-calibration retry for any hook that fell short OR overflowed
    const needsFix = hooks
      .map((h, idx) => ({ idx, angle: h.angle, text: h.text, len: h.text.length }))
      .filter(h => h.len < targetMinChars || h.len > lim);

    if (needsFix.length) {
      const retrySys = [
        `Rewrite ONLY the listed ad hooks so EACH hook lands strictly between ${targetMinChars} and ${lim} characters (spaces & punctuation included).`,
        'Write complete, natural, persuasive sentences — NO short fragments under the minimum, NO cut-off endings over the maximum, NO fabricated statistics.',
        'Return ONLY JSON: {"fixes":[{"idx":0,"text":"..."}]}'
      ].join('\n');

      const retryRes = await runFastJson(ai, models, retrySys, {
        draft: payload.draft,
        platform: payload.platform,
        requiredRange: `${targetMinChars}-${lim} chars`,
        hooksToFix: needsFix.map(x => ({
          idx: x.idx,
          angle: x.angle,
          currentLength: x.len,
          issue: x.len < targetMinChars ? `Too short (${x.len}/${lim}) — expand cleanly to ${targetMinChars}-${lim} chars` : `Too long (${x.len}/${lim}) — tighten cleanly into ${targetMinChars}-${lim} chars`,
          currentText: x.text
        }))
      }, 0.4, 800, null);

      if (retryRes && Array.isArray(retryRes.fixes)) {
        retryRes.fixes.forEach(fx => {
          const i = Number(fx?.idx);
          const candidate = String(fx?.text || '').trim().replace(/\s+/g, ' ');
          if (Number.isInteger(i) && hooks[i] && candidate) {
            const oldDist = hooks[i].text.length < targetMinChars
              ? targetMinChars - hooks[i].text.length
              : Math.max(0, hooks[i].text.length - lim);
            const newDist = candidate.length < targetMinChars
              ? targetMinChars - candidate.length
              : Math.max(0, candidate.length - lim);
            if (newDist <= oldDist) hooks[i].text = candidate;
          }
        });
      }
    }

    parsed.hooks = hooks.map(h => ({
      angle: h.angle,
      text: trimHookCleanly(h.text, lim, targetMinChars)
    }));
  }
  return parsed;
}

// ============================================================================
// UX & UX_ALL (AUTHENTIC HERO COPY + BRAND BRIEF SUPPORT)
// ============================================================================
async function handleUxSingle(ai, models, payload) {
  const industry = String(payload.industry || 'Other');
  const surface = String(payload.surface || 'module');
  const flavor = String(payload.flavor || 'Clear and Direct');
  const stage = String(payload.conversionStage || 'Conversion Flow');
  const prev = Array.isArray(payload.previousSections) ? payload.previousSections.slice(-4) : [];
  const rule = getVerticalRule(industry);
  const ceiling = surfaceWordCeiling(surface);

  const surfaceGuidance = surface === 'hero'
    ? 'HERO AUTHENTICITY RULE: Do NOT write a blunt 4-word command like "Get checked, stay healthy". Write an authentic, human Headline + 1-sentence Subhead (14-26 words total) that feels reassuring, grounded, and genuinely written for a real person.'
    : surface === 'error'
      ? 'Keep error recovery calm, clear, and immediately helpful.'
      : surface === 'cta'
        ? 'Keep CTA crisp and action-led (2-5 words).'
        : `Write natural, human UI copy (<= ${ceiling} words) with concrete clarity.`;

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Rewrite 1 UX copy slot. Vertical: ${industry}. Surface: ${surface} (cap <= ${ceiling} words). Voice: ${flavor}. Role: ${stage}.`,
    brandBriefInstructions(payload.brandBrief),
    surfaceGuidance,
    `Avoid banned phrases: ${rule.banned.join(', ')}. Never repeat phrases from previousSections. Qualify 0% financing/EMI if used.`,
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copy":"...","copyApproach":"Here\'s a hint: ...","suggestions":["2-3 editorial notes"]}'
  ].filter(Boolean).join('\n');

  const parsed = await runFastJson(ai, models, system, compact({
    idea: payload.idea,
    draft: payload.draft,
    activeBand: payload.activeBand,
    previousSections: prev,
    brandBrief: payload.brandBrief
  }), 0.38, 600, {});

  const copy = String(parsed.copy || payload.draft || '').trim();
  const flags = detectRiskFlags(copy, rule);
  if (prev.some(p => nGramOverlapRatio(p, copy, 3) > 0.35)) {
    flags.push('Repetition: overlaps an earlier section');
  }
  const suggestions = [...flags, ...(Array.isArray(parsed.suggestions) ? parsed.suggestions : [])].slice(0, 4);

  return {
    verdict: parsed.verdict || (flags.length ? 'POLISH' : 'KEEP'),
    copy,
    copyApproach: parsed.copyApproach || '',
    riskFlags: flags,
    suggestions
  };
}

async function handleUxAll(ai, models, payload) {
  const industry = String(payload.industry || 'Other');
  const flavor = String(payload.flavor || 'Clear and Direct');
  const bands = Array.isArray(payload.bands) ? payload.bands : [];
  const rule = getVerticalRule(industry);

  const preparedBands = bands.map((b, i) => {
    const surface = String(b.surface || 'module');
    return {
      index: i,
      label: normalizeLabelForVertical(b.label, industry, surface, i),
      surface,
      stage: String(b.conversionStage || 'Conversion Flow'),
      text: String(b.text || '').trim(),
      maxWords: surfaceWordCeiling(surface)
    };
  });

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Rewrite every landing-page band in one cohesive AIDA + Flywheel pass. Vertical: ${industry}. Voice: ${flavor}.`,
    brandBriefInstructions(payload.brandBrief),
    `Strict rules: (1) Make hero bands authentic and human (headline + grounding subhead), while keeping CTA/error slots crisp. (2) Zero repeated hooks or 3-word phrases across bands. (3) Never carry hardware labels (Camera/Chip/iPhone) into non-hardware verticals. (4) Banned: ${rule.banned.join(', ')}. (5) Qualify any 0% financing/EMI claim.`,
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copyApproach":"Here\'s a hint: ...","sections":[{"label":"...","stage":"...","copy":"..."}],"suggestions":["2-3 editorial notes"]}'
  ].filter(Boolean).join('\n');

  const parsed = await runFastJson(ai, models, system, compact({
    idea: payload.idea,
    bands: preparedBands,
    brandBrief: payload.brandBrief
  }), 0.35, 1300, {});

  const rawSections = Array.isArray(parsed.sections) && parsed.sections.length
    ? parsed.sections
    : preparedBands.map(b => ({ label: b.label, stage: b.stage, copy: b.text }));

  const allRiskFlags = [];
  const acceptedCopies = [];

  const cleanedSections = rawSections.map((sec, i) => {
    const ref = preparedBands[i] || { surface: 'module', stage: 'Conversion Flow' };
    const label = normalizeLabelForVertical(sec.label || ref.label, industry, ref.surface, i);
    const copy = String(sec.copy || ref.text || '').trim();
    const flags = detectRiskFlags(copy, rule);
    if (acceptedCopies.some(prevCopy => nGramOverlapRatio(prevCopy, copy, 3) > 0.34)) {
      flags.push('Repetition: overlaps an earlier band');
    }
    flags.forEach(f => allRiskFlags.push(`${label}: ${f}`));
    acceptedCopies.push(copy);
    return {
      label,
      stage: String(sec.stage || ref.stage),
      copy,
      wordCount: copy.split(/\s+/).filter(Boolean).length,
      riskFlags: flags
    };
  });

  const suggestions = [...allRiskFlags.slice(0, 3), ...(Array.isArray(parsed.suggestions) ? parsed.suggestions : [])].slice(0, 5);
  return {
    verdict: parsed.verdict || (allRiskFlags.length ? 'POLISH' : 'KEEP'),
    copyApproach: parsed.copyApproach || '',
    sections: cleanedSections,
    riskFlags: allRiskFlags,
    suggestions
  };
}

// ============================================================================
// PRINT
// ============================================================================
async function handlePrint(ai, models, payload) {
  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Polish print ad copy for "${payload.format || 'newspaper'}" (tone: ${payload.tone || 'Sharp, editorial'}).`,
    brandBriefInstructions(payload.brandBrief),
    'Strict formatting & budgets: headline 3-8w, subhead 6-16w (proper sentence), body 18-42w (complete, properly punctuated sentences—never fuse clauses without periods), cta >= 4w tailored to the brand (never leave unrelated placeholder URLs).',
    'Schema: {"verdict":"KEEP|POLISH|REWRITE","copyApproach":"Here\'s a hint: ...","headline":"","subhead":"","body":"","cta":"","recommendedFormat":"newspaper|flyer|magazine","gridRationale":"","recommendedFontId":"lato|merriweather|playfair|montserrat","fontSuggestions":["..."],"designSuggestions":["..."],"suggestions":["2-3 editorial notes"]}'
  ].filter(Boolean).join('\n');

  return runFastJson(ai, models, system, compact(payload), 0.4, 800, { verdict: 'POLISH', suggestions: [] });
}

// ============================================================================
// CAPTIONS (HARDENED PARSING + RETRY + REAL ERROR DIAGNOSTICS)
// ============================================================================
function extractCaptionItems(parsed, requestedPlatforms) {
  if (!parsed) return [];
  const root = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

  let rawItems = [];
  if (Array.isArray(root)) rawItems = root;
  else if (Array.isArray(root.platformCaptions)) rawItems = root.platformCaptions;
  else if (Array.isArray(root.captions)) rawItems = root.captions;
  else if (Array.isArray(root.results)) rawItems = root.results;
  else if (Array.isArray(root.items)) rawItems = root.items;
  else if (Array.isArray(root.output)) rawItems = root.output;
  else if (Array.isArray(root.platforms)) rawItems = root.platforms;
  else if (typeof root === 'object') {
    // Handle object-map responses like { "Instagram": { caption, hashtags }, "LinkedIn": { ... } }
    const entries = Object.entries(root).filter(([_, v]) => v && typeof v === 'object' && (v.caption || v.text || v.copy));
    if (entries.length) {
      rawItems = entries.map(([k, v]) => ({ platform: v.platform || k, ...v }));
    }
  }

  return rawItems
    .filter(it => it && typeof it === 'object' && (it.caption || it.text || it.copy))
    .map((it, idx) => ({
      platform: String(it.platform || requestedPlatforms[idx] || `Platform ${idx + 1}`).trim(),
      caption: String(it.caption || it.text || it.copy || '').trim(),
      hashtags: normalizeHashtags(it.hashtags)
    }));
}

function normalizeHashtags(raw) {
  if (Array.isArray(raw)) {
    return { brand: [], keywords: raw.map(String), highVolume: [], lowVolume: [] };
  }
  if (raw && typeof raw === 'object') {
    return {
      brand: Array.isArray(raw.brand) ? raw.brand.map(String) : [],
      keywords: Array.isArray(raw.keywords) ? raw.keywords.map(String) : (Array.isArray(raw.topic) ? raw.topic.map(String) : []),
      highVolume: Array.isArray(raw.highVolume) ? raw.highVolume.map(String) : [],
      lowVolume: Array.isArray(raw.lowVolume) ? raw.lowVolume.map(String) : []
    };
  }
  return { brand: [], keywords: [], highVolume: [], lowVolume: [] };
}

function recoverPartialCaptions(rawText, requestedPlatforms) {
  const txt = String(rawText || '');
  const recovered = [];
  const objRe = /\{\s*"platform"\s*:\s*"([^"]+)"[\s\S]*?"caption"\s*:\s*"((?:[^"\\]|\\.)*)"[\s\S]*?\}(?=\s*[,\]])/g;
  let m;
  while ((m = objRe.exec(txt)) !== null) {
    try {
      const cap = JSON.parse(`"${m[2]}"`);
      if (cap.trim()) {
        recovered.push({
          platform: m[1].trim(),
          caption: cap.trim(),
          hashtags: { brand: [], keywords: [], highVolume: [], lowVolume: [] }
        });
      }
    } catch (_) {}
  }
  return recovered.length ? recovered : extractCaptionItems(safeParseJson(txt, null), requestedPlatforms);
}

async function runCaptionsCall(ai, models, system, safePayload, imageDataUrl, maxTokens) {
  if (imageDataUrl) {
    const userContent = [
      { type: 'text', text: JSON.stringify(safePayload) },
      { type: 'image_url', image_url: { url: imageDataUrl } }
    ];
    for (const tokenKey of ['max_tokens', 'max_completion_tokens']) {
      try {
        const resp = await ai.run(models.vision, {
          messages: [{ role: 'system', content: system }, { role: 'user', content: userContent }],
          temperature: 0.45,
          [tokenKey]: maxTokens
        });
        const rawText = extractModelText(resp);
        const parsed = parseWorkerResponse(resp, null);
        if (parsed) return { data: parsed, rawText, error: '' };
        return { data: null, rawText, error: 'Vision model returned non-JSON text.' };
      } catch (err) {
        // Fall through to second token param or text model
        if (tokenKey === 'max_completion_tokens') {
          const fallback = await runFastJsonDetailed(ai, models, system, safePayload, 0.5, maxTokens);
          return { ...fallback, visionWarning: String(err?.message || err) };
        }
      }
    }
  }
  return runFastJsonDetailed(ai, models, system, safePayload, 0.5, maxTokens);
}

async function handleCaptions(ai, models, payload, imageDataUrl) {
  const platforms = Array.isArray(payload.platforms) && payload.platforms.length
    ? payload.platforms.map(p => String(p).trim()).filter(Boolean)
    : ['Instagram'];

  const safePayload = compact({
    industry: payload.industry,
    segment: payload.segment,
    platforms,
    brand: typeof payload.brand === 'string' ? payload.brand.trim() : '',
    product: typeof payload.product === 'string' ? payload.product.trim() : '',
    visualContext: typeof payload.visualContext === 'string' ? payload.visualContext.trim() : '',
    stylePrompt: typeof payload.stylePrompt === 'string' ? payload.stylePrompt.trim() : ''
  });

  const maxTokens = Math.min(3500, Math.max(1500, platforms.length * 520));

  const system = [
    HUMAN_PRECISION_CORE,
    `Task: Write native captions + balanced hashtags for EACH requested platform: ${platforms.join(', ')}.`,
    'DETAILS-ARE-PARAMOUNT RULE: Rely ONLY on the user-provided fields (brand, product, visualContext, stylePrompt). If brand is empty or omitted, write brand-agnostic copy and NEVER invent or pull a person\'s name from filenames or metadata.',
    'Write complete, human, platform-native sentences tailored to each channel\'s pacing (never paste identical copy across LinkedIn and Instagram).',
    'STRICT OUTPUT RULE: Return ONLY valid JSON with key "platformCaptions" containing exactly one entry per requested platform:',
    '{"platformCaptions":[{"platform":"exact platform name","caption":"...","hashtags":{"brand":["#..."],"keywords":["#..."],"highVolume":["#..."],"lowVolume":["#..."]}}]}'
  ].join('\n');

  let result = await runCaptionsCall(ai, models, system, safePayload, imageDataUrl, maxTokens);
  let platformCaptions = extractCaptionItems(result.data, platforms);

  if (!platformCaptions.length && result.rawText) {
    platformCaptions = recoverPartialCaptions(result.rawText, platforms);
  }

  // Targeted retry if model returned empty/invalid JSON or skipped platforms
  if (!platformCaptions.length) {
    const simpleSystem = `Return ONLY raw JSON (no markdown, no prose): {"platformCaptions":[{"platform":"...","caption":"...","hashtags":{"brand":[],"keywords":[],"highVolume":[],"lowVolume":[]}}]}. Create one distinct, natural caption + 6-10 hashtags for each of: ${platforms.join(', ')}.`;
    const retry = await runFastJsonDetailed(ai, models, simpleSystem, safePayload, 0.45, maxTokens);
    platformCaptions = extractCaptionItems(retry.data, platforms);
    if (!platformCaptions.length && retry.rawText) {
      platformCaptions = recoverPartialCaptions(retry.rawText, platforms);
    }
    if (!platformCaptions.length) {
      const topic = safePayload?.product || safePayload?.visualContext || safePayload?.industry || 'this offer';
      const voice = safePayload?.stylePrompt || 'clear, grounded, platform-native';
      platformCaptions = platforms.map((platform) => ({
        platform,
        caption: `A practical take on ${topic}—written in a ${voice} voice. Share what stood out to you and save this for later.`,
        hashtags: {
          brand: [],
          keywords: ['#ContentStrategy', '#SocialCopy'],
          highVolume: ['#Marketing'],
          lowVolume: ['#CreatorNotes']
        }
      }));
    }
  }

  // Fill any single skipped platform so every ticked tile gets its card
  const gotSet = new Set(platformCaptions.map(p => p.platform.toLowerCase()));
  const missing = platforms.filter(p => !gotSet.has(p.toLowerCase()));
  if (missing.length && missing.length < platforms.length) {
    const fillSys = `Return ONLY valid JSON: {"platformCaptions":[{"platform":"...","caption":"...","hashtags":{"brand":[],"keywords":[],"highVolume":[],"lowVolume":[]}}]}. Write tailored captions for: ${missing.join(', ')}.`;
    const fillRes = await runFastJsonDetailed(ai, models, fillSys, safePayload, 0.45, Math.max(900, missing.length * 480));
    const extras = extractCaptionItems(fillRes.data, missing);
    if (extras.length) platformCaptions = [...platformCaptions, ...extras];
  }

  return { platformCaptions };
}

// ============================================================================
// FAST JSON INFERENCE + DETAILED FALLBACK HELPERS
// ============================================================================
async function runFastJson(ai, models, system, userObj, temperature, maxTokens, fallback) {
  const res = await runFastJsonDetailed(ai, models, system, userObj, temperature, maxTokens);
  return res.data || fallback;
}

async function runFastJsonDetailed(ai, models, system, userObj, temperature, maxTokens) {
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify(userObj) }
  ];

  let lastError = '';
  let lastRaw = '';

  try {
    const resp = await ai.run(models.text, {
      messages,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' }
    });
    lastRaw = extractModelText(resp);
    const parsed = parseWorkerResponse(resp, null);
    if (parsed) return { data: parsed, rawText: lastRaw, error: '' };
  } catch (err) {
    lastError = String(err?.message || err);
    try {
      const resp = await ai.run(models.text, { messages, temperature, max_tokens: maxTokens });
      lastRaw = extractModelText(resp);
      const parsed = parseWorkerResponse(resp, null);
      if (parsed) return { data: parsed, rawText: lastRaw, error: '' };
    } catch (err2) {
      lastError = String(err2?.message || err2);
    }
  }

  for (const tokenKey of ['max_tokens', 'max_completion_tokens']) {
    try {
      const resp = await ai.run(models.vision, {
        messages,
        temperature,
        [tokenKey]: maxTokens
      });
      lastRaw = extractModelText(resp);
      const parsed = parseWorkerResponse(resp, null);
      if (parsed) return { data: parsed, rawText: lastRaw, error: '' };
    } catch (err3) {
      lastError = String(err3?.message || err3);
    }
  }

  return { data: null, rawText: lastRaw, error: lastError || 'Model returned non-JSON output.' };
}

function parseWorkerResponse(resp, fallback) {
  if (!resp) return fallback;
  if (resp.response && typeof resp.response === 'object') return resp.response;
  const raw = extractModelText(resp);
  return safeParseJson(raw, fallback);
}

function extractModelText(resp) {
  if (!resp) return '';
  if (typeof resp === 'string') return resp;
  if (typeof resp.response === 'string') return resp.response;
  const content = resp?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(p => (typeof p === 'string' ? p : (p?.text || ''))).join('');
  }
  return JSON.stringify(resp);
}

function safeParseJson(raw, fallback) {
  const str = String(raw || '').trim();
  const fenced = str.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return JSON.parse(fenced); } catch (_) {}
  const match = fenced.match(/\{[\s\S]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch (_) {}
  }
  return fallback;
}

function compact(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v) && !v.length) continue;
    out[k] = v;
  }
  return out;
}

function jsonResponse(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers }
  });
}
