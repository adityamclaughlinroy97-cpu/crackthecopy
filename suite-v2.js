/* suite-v2.js — Branding 4-Box Brief, UX v2 (Dynamic Wireframe Slots + Enhanced Export), Print Ad Smart Template Generator */
(() => {
  if (window.__ctcSuiteV2Mounted) return;

  const DEFAULT_WORKER_URL = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs";
  const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";
  const MAMMOTH_URL = "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.1/mammoth.browser.min.js";

  const PLATFORM_CATALOG = window.__ctcPerfPlatformCatalog || {
    meta: {
      id: "meta", label: "Meta (FB / IG)",
      formats: [
        { id: "meta_feed_primary", label: "Feed Primary Text", limit: 125, note: "Visible before 'See More' on mobile" },
        { id: "meta_feed_headline", label: "Feed Headline", limit: 40, note: "IG / general (27 chars safe for FB Feed)" },
        { id: "meta_reels_primary", label: "Reels Primary Text", limit: 44, note: "40 FB Reels / 44–72 IG Reels visible" }
      ]
    },
    google: {
      id: "google", label: "Google Ads",
      formats: [
        { id: "google_rsa_headline", label: "RSA Headline", limit: 30, note: "Hard cap; up to 15 headlines" },
        { id: "google_rsa_desc", label: "RSA Description", limit: 90, note: "Hard cap; up to 4 descriptions" },
        { id: "google_dg_headline", label: "Demand Gen Headline", limit: 40, note: "Hard cap (keep ≥1 ≤30 for Display)" }
      ]
    },
    linkedin: {
      id: "linkedin", label: "LinkedIn Ads",
      formats: [
        { id: "linkedin_intro", label: "Single Image / Doc Intro", limit: 150, note: "Visible before truncation" },
        { id: "linkedin_headline", label: "Ad Headline", limit: 70, note: "Hard cap; no expansion" },
        { id: "linkedin_message_subject", label: "Message Ad Subject", limit: 60, note: "InMail subject line" }
      ]
    },
    youtube: {
      id: "youtube", label: "YouTube Ads",
      formats: [
        { id: "youtube_shorts_headline", label: "Shorts / In-Feed Headline", limit: 40, note: "2-line Shorts-safe headline" },
        { id: "youtube_video_desc", label: "Video Description Line", limit: 35, note: "Single line description" },
        { id: "youtube_bumper_headline", label: "In-Stream / Bumper Headline", limit: 15, note: "6s bumper hard cap" }
      ]
    },
    x: {
      id: "x", label: "X (Twitter) Ads",
      formats: [
        { id: "x_post_copy", label: "Promoted Post Copy", limit: 257, note: "280 max minus 23-char link" },
        { id: "x_card_headline", label: "Website Card Headline", limit: 70, note: "Website Card headline" },
        { id: "x_poll_option", label: "Poll Option", limit: 25, note: "Poll option hard cap" }
      ]
    }
  };

  const PRINT_FONT_GROUPS = [
    { group: "Luxury & High-Contrast Serif", fonts: ["Bodoni Moda", "Cormorant Garamond", "Cinzel", "Playfair Display", "DM Serif Display", "Instrument Serif"] },
    { group: "Artisanal & Editorial Serif", fonts: ["Fraunces", "Newsreader", "Lora", "Libre Baskerville", "Source Serif 4", "Merriweather"] },
    { group: "Architectural & Geometric Sans", fonts: ["Syne", "Space Grotesk", "Bricolage Grotesque", "Plus Jakarta Sans", "Montserrat", "Outfit"] },
    { group: "Clean Humanist Sans", fonts: ["Inter", "DM Sans", "Work Sans", "Manrope", "Nunito Sans", "Tenor Sans"] },
    { group: "Display Poster & Technical Mono", fonts: ["Anton", "Bebas Neue", "Archivo Black", "IBM Plex Mono"] }
  ];

  const PRINT_TEMPLATES = [
    { id: "editorial-cafe", name: "Artisanal Editorial Poster", tag: "Cafes · Hospitality · Craft" },
    { id: "showroom-monolith", name: "Architectural Showroom", tag: "Automotive · Luxury · Specs" },
    { id: "swiss-grid", name: "Swiss Modernist Grid", tag: "Fintech · B2B · Data" },
    { id: "retail-impact", name: "Bold Retail Flyer", tag: "D2C · Events · Offers" },
    { id: "ogilvy-manifesto", name: "Classic Magazine Editorial", tag: "Storytelling · Heritage · Finance" },
    { id: "gallery-minimal", name: "Minimalist Gallery Frame", tag: "Fashion · Fragrance · Quiet Luxury" }
  ];

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s || "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const splitLines = (raw) => String(raw || "").split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);

  function getWorkerBase() {
    const saved = (localStorage.getItem("ctc_worker_url") || "").trim();
    return (saved || DEFAULT_WORKER_URL).replace(/\/+$/, "");
  }

  function toast(msg) {
    const stack = $("toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function copyText(text, btn) {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    toast("Copied to clipboard!");
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = "Copied ✓";
      setTimeout(() => { btn.textContent = orig; }, 1200);
    }
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function switchTab(tabName) {
    const key = String(tabName || "").toLowerCase();
    const candidates = [...document.querySelectorAll("button, [role='tab']")];
    const match = candidates.find((el) => {
      const dt = (el.dataset?.tab || el.dataset?.domain || el.getAttribute("data-target") || "").toLowerCase();
      const txt = (el.textContent || "").trim().toLowerCase();
      return dt === key || dt === `tab-${key}` || txt === key || (key === "print" && txt.startsWith("print"));
    });
    if (match) { match.click(); return; }
    document.querySelectorAll(".domain-panel").forEach((sec) => {
      sec.classList.toggle("hidden", sec.id !== `tab-${key}`);
    });
  }

  let pdfjsP = null, mammothP = null;
  async function extractFileText(file) {
    if (typeof window.__ctcExtractBriefFile === "function") return window.__ctcExtractBriefFile(file);
    const lower = (file.name || "").toLowerCase();
    if (lower.endsWith(".doc") && !lower.endsWith(".docx")) {
      throw new Error("Legacy .doc files are not supported. Save as .docx or .pdf.");
    }
    if (lower.endsWith(".pdf") || file.type === "application/pdf") {
      if (!pdfjsP) {
        pdfjsP = import(PDFJS_URL).then((m) => {
          if (m?.GlobalWorkerOptions) m.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
          return m;
        });
      }
      const pdfjs = await pdfjsP;
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pages = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const line = (content.items || []).map((it) => it.str || "").join(" ").replace(/\s+/g, " ").trim();
        if (line) pages.push(line);
      }
      const out = pages.join("\n\n").trim();
      if (!out) throw new Error("PDF has no extractable text layer.");
      return out;
    }
    if (lower.endsWith(".docx") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      if (!window.mammoth) {
        if (!mammothP) {
          mammothP = new Promise((res, rej) => {
            const s = document.createElement("script");
            s.src = MAMMOTH_URL;
            s.async = true;
            s.onload = () => (window.mammoth ? res(window.mammoth) : rej(new Error("Mammoth init failed")));
            s.onerror = () => rej(new Error("Failed to load Mammoth CDN"));
            document.head.appendChild(s);
          });
        }
        await mammothP;
      }
      const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      const out = String(r?.value || "").trim();
      if (!out) throw new Error("No readable text found in .docx.");
      return out;
    }
    const plain = (await file.text()).trim();
    if (!plain) throw new Error("File is empty.");
    return plain;
  }

  async function postJson(path, payload) {
    const res = await fetch(`${getWorkerBase()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const raw = await res.text();
    let data;
    try { data = JSON.parse(raw); } catch { throw new Error(`Worker HTTP ${res.status}: non-JSON response`); }
    if (!res.ok || !data?.ok) throw new Error(data?.error || `Worker HTTP ${res.status}`);
    return data;
  }

  const loadedFonts = new Set();
  function ensureGoogleFonts(fonts) {
    const toLoad = [...new Set((fonts || []).filter((f) => f && !loadedFonts.has(f)))];
    if (!toLoad.length) return;
    toLoad.forEach((f) => loadedFonts.add(f));
    const q = toLoad.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700;800`).join("&");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${q}&display=swap`;
    document.head.appendChild(link);
  }

  // 1. BRANDING 4-BOX BRIEF
  const bv2State = { activePlatforms: [], enabledFormats: {}, formatLimits: {}, title: "" };

  function bv2RenderPlatforms() {
    const chips = $("bv2-platforms-chips");
    const addSel = $("bv2-add-platform");
    const limWrap = $("bv2-limits-list");
    if (!chips || !limWrap) return;

    if (!bv2State.activePlatforms.length) {
      chips.innerHTML = `<span style="font-size:0.84rem;color:var(--ink-muted);font-style:italic;">Generate a 4-Box Brand Brief or add platforms manually.</span>`;
      limWrap.innerHTML = `<div style="font-size:0.84rem;color:var(--ink-muted);font-style:italic;">Format caps populate here and plug directly into Performance.</div>`;
    } else {
      chips.innerHTML = bv2State.activePlatforms.map((k) => {
        const p = PLATFORM_CATALOG[k];
        return `<span class="bench-chip"><span>${esc(p.label)}</span><button type="button" class="bench-chip-x" data-bv2-rm="${esc(k)}">&times;</button></span>`;
      }).join("");
      chips.querySelectorAll("[data-bv2-rm]").forEach((b) => {
        b.addEventListener("click", () => {
          bv2State.activePlatforms = bv2State.activePlatforms.filter((k) => k !== b.dataset.bv2Rm);
          bv2RenderPlatforms();
        });
      });

      limWrap.innerHTML = bv2State.activePlatforms.map((k) => {
        const p = PLATFORM_CATALOG[k];
        const rows = p.formats.map((f) => {
          const checked = Boolean(bv2State.enabledFormats[f.id]);
          const lim = Number(bv2State.formatLimits[f.id]) || f.limit;
          return `
            <div class="pv2-limit-row ${checked ? "active" : ""}">
              <label class="pv2-limit-check">
                <input type="checkbox" data-bv2-fmt-chk="${esc(f.id)}" ${checked ? "checked" : ""} />
                <span><strong>${esc(f.label)}</strong><small class="pv2-limit-note">${esc(f.note)}</small></span>
              </label>
              <div class="pv2-limit-input-wrap">
                <input type="number" min="10" max="1000" value="${lim}" data-bv2-fmt-lim="${esc(f.id)}" ${checked ? "" : "disabled"} />
                <span class="mono" style="font-size:0.75rem;color:var(--ink-muted);">chars</span>
              </div>
            </div>`;
        }).join("");
        return `<div class="pv2-platform-group"><div class="fl" style="margin:0 0 0.3rem;color:var(--accent);">${esc(p.label)}</div>${rows}</div>`;
      }).join("");

      limWrap.querySelectorAll("[data-bv2-fmt-chk]").forEach((c) => {
        c.addEventListener("change", () => { bv2State.enabledFormats[c.dataset.bv2FmtChk] = c.checked; bv2RenderPlatforms(); });
      });
      limWrap.querySelectorAll("[data-bv2-fmt-lim]").forEach((inp) => {
        inp.addEventListener("input", () => { bv2State.formatLimits[inp.dataset.bv2FmtLim] = Math.min(1000, Math.max(10, Math.round(Number(inp.value) || 10))); });
      });
    }

    if (addSel) {
      const rem = Object.values(PLATFORM_CATALOG).filter((p) => !bv2State.activePlatforms.includes(p.id));
      addSel.innerHTML = `<option value="">+ Add platform…</option>` + rem.map((p) => `<option value="${esc(p.id)}">${esc(p.label)}</option>`).join("");
    }
  }

  function bv2CollectBriefObject() {
    return {
      title: bv2State.title || ($("brand-name")?.value || "").trim() || ($("bv2-verticals")?.value || "").trim() || "Brand Brief",
      productIdea: ($("bv2-product-idea")?.value || "").trim(),
      verticals: ($("bv2-verticals")?.value || "").trim(),
      targetAudience: ($("bv2-audience")?.value || "").trim(),
      messagingStrategy: ($("bv2-strategy")?.value || "").trim(),
      tone: ($("bv2-tone")?.value || "").trim(),
      tagline: ($("bv2-tagline")?.value || "").trim(),
      bio: ($("bv2-bio")?.value || "").trim(),
      colorDirection: ($("bv2-color-dir")?.value || "").trim(),
      weSay: splitLines($("bv2-we-say")?.value),
      weNeverSay: splitLines($("bv2-never-say")?.value),
      detectedPlatforms: [...bv2State.activePlatforms],
      enabledFormats: { ...bv2State.enabledFormats },
      formatOverrides: { ...bv2State.formatLimits }
    };
  }

  function bv2BuildMarkdown() {
    const b = bv2CollectBriefObject();
    const platLabels = b.detectedPlatforms.map((k) => PLATFORM_CATALOG[k]?.label || k);
    const limitLines = [];
    for (const k of b.detectedPlatforms) {
      const p = PLATFORM_CATALOG[k];
      if (!p) continue;
      for (const f of p.formats) {
        if (b.enabledFormats[f.id]) {
          limitLines.push(`- ${p.label} — ${f.label}: ${b.formatOverrides[f.id] || f.limit} chars`);
        }
      }
    }
    return [
      `# ${b.title} — Brand Brief`, ``,
      `## 1. Product Idea & Verticals`,
      `- **Product / Offer Idea:** ${b.productIdea}`,
      `- **Industry / Verticals:** ${b.verticals}`,
      `- **Target Audience:** ${b.targetAudience}`, ``,
      `## 2. Messaging Strategy`,
      `- **Positioning & Angles:** ${b.messagingStrategy}`,
      `- **Voice & Tone:** ${b.tone}`,
      b.tagline ? `- **Tagline:** ${b.tagline}` : "",
      b.bio ? `- **Short Bio:** ${b.bio}` : "",
      b.weSay.length ? `- **We Say:** ${b.weSay.join("; ")}` : "",
      b.weNeverSay.length ? `- **Never Say:** ${b.weNeverSay.join("; ")}` : "", ``,
      `## 3. Messaging Platforms`,
      platLabels.length ? platLabels.map((l) => `- ${l}`).join("\n") : "- None selected", ``,
      `## 4. Character Counts & Format Variants`,
      limitLines.length ? limitLines.join("\n") : "- Standard platform defaults", ``,
      `## 5. Brand Identity & Colour Direction`,
      b.tagline ? `- **Tagline:** ${b.tagline}` : "",
      b.bio ? `- **Short Bio:** ${b.bio}` : "",
      b.colorDirection ? `- **Colour Direction:** ${b.colorDirection}` : "- Defined in Brand Palette Wheel"
    ].filter((x) => x !== null && x !== undefined).join("\n");
  }

  function initBrandingV2() {
    if (!$("bv2-root")) return;
    bv2RenderPlatforms();

    $("bv2-add-platform")?.addEventListener("change", (e) => {
      const key = e.target.value;
      if (!key || !PLATFORM_CATALOG[key] || bv2State.activePlatforms.includes(key)) return;
      bv2State.activePlatforms.push(key);
      PLATFORM_CATALOG[key].formats.forEach((f, idx) => {
        if (!(f.id in bv2State.enabledFormats)) bv2State.enabledFormats[f.id] = idx < 2;
        if (!(f.id in bv2State.formatLimits)) bv2State.formatLimits[f.id] = f.limit;
      });
      e.target.value = "";
      bv2RenderPlatforms();
    });

    $("bv2-gen-btn")?.addEventListener("click", async () => {
      const brandName = ($("brand-name")?.value || "").trim();
      const industry = ($("brand-industry")?.value || "").trim();
      const idea = ($("brand-idea")?.value || "").trim() || ($("bv2-product-idea")?.value || "").trim();
      const notes = ($("brand-conv-prompt")?.value || "").trim() || ($("bv2-strategy")?.value || "").trim();
      const selectedPlatforms = [...document.querySelectorAll("#brand-target-platforms input:checked")].map((el) => el.value);
      const benchEl = document.querySelector("#tab-branding [id*='bench'], #tab-branding .bench-out");
      const benchmarkContext = benchEl ? benchEl.textContent.trim().slice(0, 3500) : "";

      if (!idea && !brandName && !notes) {
        toast("Enter a Brand Name or Product Idea in the Branding inputs above first.");
        return;
      }

      const status = $("bv2-status");
      const btn = $("bv2-gen-btn");
      btn.disabled = true;
      if (status) { status.className = "status-strip"; status.innerHTML = "<strong>Gemma 4 is building your 4-Box Brand Brief…</strong>"; }

      try {
        const data = await postJson("/optionb/branding-brief-v2", {
          brandName, industry, idea, notes, benchmarkContext, selectedPlatforms
        });
        const p = data.parsedBrief;
        bv2State.title = p.title || brandName || "Brand Brief";
        $("bv2-product-idea").value = p.productIdea || "";
        $("bv2-verticals").value = p.verticals || "";
        $("bv2-audience").value = p.targetAudience || "";
        $("bv2-strategy").value = p.messagingStrategy || "";
        $("bv2-tone").value = p.tone || "";
        $("bv2-tagline").value = p.tagline || "";
        $("bv2-bio").value = p.bio || "";
        const dwHexes = [...document.querySelectorAll(".dw-hex")].map((el) => el.textContent.trim()).filter(Boolean);
        if ($("bv2-color-dir")) $("bv2-color-dir").value = dwHexes.length ? `Brand Palette: ${dwHexes.join(" · ")}` : (p.tone ? `Visual mood aligned to ${p.tone}` : "");
        $("bv2-we-say").value = (p.weSay || []).join("\n");
        $("bv2-never-say").value = (p.weNeverSay || []).join("\n");

        bv2State.activePlatforms = [];
        bv2State.enabledFormats = {};
        bv2State.formatLimits = {};
        for (const k of p.detectedPlatforms || []) {
          if (!PLATFORM_CATALOG[k]) continue;
          bv2State.activePlatforms.push(k);
          PLATFORM_CATALOG[k].formats.forEach((f, idx) => {
            bv2State.enabledFormats[f.id] = idx < 2;
            bv2State.formatLimits[f.id] = p.formatOverrides?.[f.id] || f.limit;
          });
        }
        bv2RenderPlatforms();
        if (status) { status.className = "status-strip live"; status.innerHTML = `<strong>5-Box Brand Brief ready for "${esc(bv2State.title)}".</strong> Click Export Brand Brief to download and import into Performance, UX, or Print.`; }
      } catch (err) {
        if (status) { status.className = "status-strip error"; status.innerHTML = `<strong>Brief generation failed:</strong> ${esc(err?.message || err)}`; }
        toast(String(err?.message || "Brief generation failed."));
      } finally {
        btn.disabled = false;
      }
    });

    $("bv2-plug-perf-btn")?.addEventListener("click", () => {
      const b = bv2CollectBriefObject();
      if (!b.productIdea && !b.messagingStrategy) { toast("Generate or fill the 4-Box Brief first."); return; }
      if (typeof window.__ctcPerfV2ApplyBrief === "function") window.__ctcPerfV2ApplyBrief(b, b.title);
      switchTab("performance");
    });

    $("bv2-plug-ux-btn")?.addEventListener("click", () => {
      const b = bv2CollectBriefObject();
      if (!b.productIdea && !b.messagingStrategy) { toast("Generate or fill the 4-Box Brief first."); return; }
      if (typeof window.__ctcUxV2ApplyBrief === "function") {
        window.__ctcUxV2ApplyBrief({
          title: b.title,
          productIdea: b.productIdea,
          messagingIdea: [b.messagingStrategy, b.weSay.length ? `We say: ${b.weSay.join("; ")}` : "", b.weNeverSay.length ? `Never say: ${b.weNeverSay.join("; ")}` : ""].filter(Boolean).join("\n"),
          variationsNeeded: "3 variants: crisp action-led, warm reassuring, clarity-first",
          industryVertical: b.verticals,
          voiceFlavour: b.tone
        });
      }
      switchTab("ux");
    });

    $("bv2-plug-print-btn")?.addEventListener("click", () => {
      const b = bv2CollectBriefObject();
      if (!b.productIdea && !b.messagingStrategy) { toast("Generate or fill the 4-Box Brief first."); return; }
      if (typeof window.__ctcPrintV2ApplyBrief === "function") window.__ctcPrintV2ApplyBrief(bv2BuildMarkdown(), b.title);
      switchTab("print");
    });

    $("bv2-export-md-btn")?.addEventListener("click", () => {
      const b = bv2CollectBriefObject();
      const slug = (b.title || "brand").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "brand";
      const date = new Date().toISOString().slice(0, 10);
      downloadBlob(bv2BuildMarkdown(), `${slug}_${date}_brand_brief.md`, "text/markdown;charset=utf-8");
      toast("Exported 4-Box Brand Brief (.md)");
    });
  }

  // 2. UX V2
  const uxState = {
    wireframeFormat: "none", wireframeFilename: "wireframe.txt", wireframeRaw: "",
    wireframeTemplate: "", wireframeDomHtml: "", wireframeJsonObj: null,
    slots: [], resultsById: {}, selectedVarIdx: {}
  };

  function detectWireframeFormat(raw, filename) {
    const ext = (filename || "").toLowerCase().split(".").pop();
    const trimmed = String(raw || "").trim();
    if (ext === "svg" || /^<svg[\s>]/i.test(trimmed)) return "svg";
    if (ext === "html" || ext === "htm" || /^<!doctype\s+html|^<html|^<(?:div|section|main|header|form)\b/i.test(trimmed)) return "html";
    if (ext === "json" || (trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try { JSON.parse(trimmed); return "json"; } catch {}
    }
    if (ext === "md" || ext === "markdown" || /^#{1,4}\s+/m.test(trimmed)) return "md";
    return "txt";
  }

  function parseWireframeToSlots(raw, filename) {
    const text = String(raw || "").trim();
    if (!text) return { format: "none", slots: [], template: "", domHtml: "", jsonObj: null };
    const format = detectWireframeFormat(text, filename);
    const slots = [];
    let counter = 0;

    if (format === "html") {
      const parser = new DOMParser();
      const isFullDoc = /<html[\s>]/i.test(text);
      const doc = parser.parseFromString(isFullDoc ? text : `<div id="__uxw_wrap">${text}</div>`, "text/html");
      const root = isFullDoc ? doc.body : doc.getElementById("__uxw_wrap");
      const selector = "h1,h2,h3,h4,h5,h6,p,button,a,label,li,th,td,figcaption,small,span,input[placeholder],textarea[placeholder]";
      root.querySelectorAll(selector).forEach((el) => {
        if (counter >= 28) return;
        const tag = el.tagName.toLowerCase();
        if (tag === "input" || tag === "textarea") {
          const ph = (el.getAttribute("placeholder") || "").trim();
          if (!ph) return;
          const id = `slot_${counter++}`;
          el.setAttribute("data-uxslot-ph", id);
          slots.push({ id, label: `${tag.toUpperCase()} Placeholder`, original: ph, current: ph, kind: "placeholder", attr: "placeholder" });
          return;
        }
        const hasChildEls = [...el.children].some((c) => !["BR", "STRONG", "EM", "B", "I"].includes(c.tagName));
        if (hasChildEls) return;
        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (!txt || txt.length < 2) return;
        const id = `slot_${counter++}`;
        el.setAttribute("data-uxslot", id);
        const roleLabel = el.getAttribute("aria-label") || el.getAttribute("data-slot") || el.id || `${tag.toUpperCase()} Copy`;
        slots.push({ id, label: `${roleLabel} (${tag})`, original: txt, current: txt, kind: tag });
      });
      const domHtml = isFullDoc ? "<!DOCTYPE html>\n" + doc.documentElement.outerHTML : root.innerHTML;
      return { format: "html", slots, template: "", domHtml, jsonObj: null };
    }

    if (format === "svg") {
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, "image/svg+xml");
      const svg = doc.documentElement;
      if (svg && !doc.querySelector("parsererror")) {
        svg.querySelectorAll("text, tspan").forEach((el) => {
          if (counter >= 28) return;
          if (el.tagName.toLowerCase() === "text" && el.querySelector("tspan")) return;
          const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
          if (!txt) return;
          const id = `slot_${counter++}`;
          el.setAttribute("data-uxslot", id);
          const lbl = el.getAttribute("id") || el.getAttribute("data-slot") || `SVG Text ${counter}`;
          slots.push({ id, label: lbl, original: txt, current: txt, kind: "svg-text" });
        });
        const domHtml = new XMLSerializer().serializeToString(svg);
        return { format: "svg", slots, template: "", domHtml, jsonObj: null };
      }
    }

    if (format === "json") {
      const obj = JSON.parse(text);
      const walk = (node, path) => {
        if (counter >= 28 || node === null || node === undefined) return;
        if (typeof node === "string") {
          const t = node.trim();
          if (t.length >= 2 && !/^https?:\/\//i.test(t) && !/^#[0-9a-f]{3,8}$/i.test(t)) {
            const id = `slot_${counter++}`;
            slots.push({ id, label: path.join("."), original: t, current: t, kind: "json-field", path: [...path] });
          }
          return;
        }
        if (Array.isArray(node)) node.forEach((v, i) => walk(v, [...path, i]));
        else if (typeof node === "object") Object.entries(node).forEach(([k, v]) => walk(v, [...path, k]));
      };
      walk(obj, []);
      return { format: "json", slots, template: "", domHtml: "", jsonObj: obj };
    }

    const lines = text.split("\n");
    const outLines = lines.map((line) => {
      if (counter >= 28) return line;
      const boxM = line.match(/^(\s*[|│]\s*)(.+?)(\s*[|│]\s*)$/);
      if (boxM) {
        const inner = boxM[2].trim();
        if (inner && !/^[-=_+─═\s]+$/.test(inner)) {
          const id = `slot_${counter++}`;
          const padLen = boxM[2].length;
          const lbl = inner.startsWith("[") && inner.endsWith("]") ? `Button / Control ${counter}` : `Wireframe Row ${counter}`;
          slots.push({ id, label: lbl, original: inner, current: inner, kind: "ascii-box", padLen });
          return `${boxM[1]}__UXSLOT_${id}__${boxM[3]}`;
        }
      }
      const hdM = line.match(/^(\s*#{1,4}\s+)(.+)$/);
      if (hdM) {
        const id = `slot_${counter++}`;
        const val = hdM[2].trim();
        slots.push({ id, label: `Heading ${counter}`, original: val, current: val, kind: "heading" });
        return `${hdM[1]}__UXSLOT_${id}__`;
      }
      const kvM = line.match(/^(\s*[-*]?\s*(?:\*\*)?([A-Za-z][A-Za-z0-9 /_-]{1,32})(?:\*\*)?\s*:\s*)(.+)$/);
      if (kvM && kvM[3].trim()) {
        const id = `slot_${counter++}`;
        const lbl = kvM[2].trim();
        const val = kvM[3].trim();
        slots.push({ id, label: lbl, original: val, current: val, kind: "field" });
        return `${kvM[1]}__UXSLOT_${id}__`;
      }
      if (/(\[[^\[\]]{2,70}\]|\{\{[^\{\}]{2,70}\}\})/.test(line)) {
        return line.replace(/(\[[^\[\]]{2,70}\]|\{\{[^\{\}]{2,70}\}\})/g, (m) => {
          if (counter >= 28) return m;
          const id = `slot_${counter++}`;
          const inner = m.replace(/^(\[|\{\{)|(\]|\}\})$/g, "").trim();
          slots.push({ id, label: `Slot ${counter}`, original: inner, current: inner, kind: "placeholder" });
          return `__UXSLOT_${id}__`;
        });
      }
      return line;
    });

    return { format, slots, template: outLines.join("\n"), domHtml: "", jsonObj: null };
  }

  function buildEnhancedWireframe() {
    if (uxState.wireframeFormat === "none" || !uxState.slots.length) {
      return uxState.slots.map((s) => `${s.label}: ${s.current}`).join("\n");
    }
    if (uxState.wireframeFormat === "html") {
      const isFull = /<html[\s>]/i.test(uxState.wireframeDomHtml);
      const doc = new DOMParser().parseFromString(
        isFull ? uxState.wireframeDomHtml : `<div id="__uxw_wrap">${uxState.wireframeDomHtml}</div>`,
        "text/html"
      );
      const root = isFull ? doc.body : doc.getElementById("__uxw_wrap");
      for (const s of uxState.slots) {
        if (s.attr === "placeholder") {
          const el = root.querySelector(`[data-uxslot-ph="${s.id}"]`);
          if (el) { el.setAttribute("placeholder", s.current); el.removeAttribute("data-uxslot-ph"); }
        } else {
          const el = root.querySelector(`[data-uxslot="${s.id}"]`);
          if (el) { el.textContent = s.current; el.removeAttribute("data-uxslot"); }
        }
      }
      return isFull ? "<!DOCTYPE html>\n" + doc.documentElement.outerHTML : root.innerHTML;
    }
    if (uxState.wireframeFormat === "svg") {
      const doc = new DOMParser().parseFromString(uxState.wireframeDomHtml, "image/svg+xml");
      const svg = doc.documentElement;
      for (const s of uxState.slots) {
        const el = svg.querySelector(`[data-uxslot="${s.id}"]`);
        if (el) { el.textContent = s.current; el.removeAttribute("data-uxslot"); }
      }
      return new XMLSerializer().serializeToString(svg);
    }
    if (uxState.wireframeFormat === "json" && uxState.wireframeJsonObj) {
      const clone = JSON.parse(JSON.stringify(uxState.wireframeJsonObj));
      for (const s of uxState.slots) {
        if (!Array.isArray(s.path) || !s.path.length) continue;
        let cur = clone;
        for (let i = 0; i < s.path.length - 1; i++) cur = cur[s.path[i]];
        cur[s.path[s.path.length - 1]] = s.current;
      }
      return JSON.stringify(clone, null, 2);
    }
    let out = uxState.wireframeTemplate;
    for (const s of uxState.slots) {
      let rep = s.current;
      if (s.kind === "ascii-box" && s.padLen && rep.length < s.padLen) rep = rep + " ".repeat(s.padLen - rep.length);
      out = out.replace(`__UXSLOT_${s.id}__`, () => rep);
    }
    return out;
  }

  function uxRenderSlots() {
    const wrap = $("uxv2-slots-wrap");
    const badge = $("uxv2-wf-format-badge");
    const exportWrap = $("uxv2-export-wrap");
    if (!wrap) return;

    if (badge) {
      badge.textContent = uxState.wireframeFormat === "none"
        ? "No wireframe loaded"
        : `${uxState.wireframeFormat.toUpperCase()} · ${uxState.slots.length} dynamic field(s)`;
    }

    if (!uxState.slots.length) {
      wrap.innerHTML = `<div style="font-size:0.85rem;color:var(--ink-muted);font-style:italic;">Paste or upload a wireframe above to dynamically generate fields — or click Generate UX Copy Variations directly for a full screen microcopy pack.</div>`;
      if (exportWrap) exportWrap.classList.add("hidden");
      return;
    }

    wrap.innerHTML = uxState.slots.map((s, idx) => {
      const res = uxState.resultsById[s.id];
      const selIdx = uxState.selectedVarIdx[s.id] ?? 0;
      const variantsHtml = res?.variants?.length
        ? `<div class="uxv2-var-row">${res.variants.map((v, vi) => `
            <button type="button" class="uxv2-var-pill ${vi === selIdx ? "active" : ""}" data-uxv2-pick="${esc(s.id)}:${vi}">
              <span class="uxv2-var-angle">${esc(v.angle)}</span>
              <span class="uxv2-var-copy">${esc(v.text)}</span>
              <span class="mono" style="font-size:0.7rem;opacity:0.75;">${v.text.length} chars${v.note ? ` · ${esc(v.note)}` : ""}</span>
            </button>`).join("")}</div>`
        : "";

      return `
        <div class="subcard" style="display:flex;flex-direction:column;gap:0.5rem;">
          <div class="field-row">
            <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
              <span class="badge badge-rec">${esc(s.label)}</span>
              <span class="mono" style="font-size:0.73rem;color:var(--ink-muted);">Original: "${esc(s.original.slice(0, 65))}${s.original.length > 65 ? "…" : ""}"</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-uxv2-copy-slot="${idx}">Copy</button>
          </div>
          <input type="text" value="${esc(s.current)}" data-uxv2-slot-input="${idx}" />
          ${variantsHtml}
        </div>`;
    }).join("");

    wrap.querySelectorAll("[data-uxv2-slot-input]").forEach((inp) => {
      inp.addEventListener("input", () => {
        uxState.slots[Number(inp.dataset.uxv2SlotInput)].current = inp.value;
        uxRefreshPreview();
      });
    });
    wrap.querySelectorAll("[data-uxv2-copy-slot]").forEach((btn) => {
      btn.addEventListener("click", () => copyText(uxState.slots[Number(btn.dataset.uxv2CopySlot)]?.current || "", btn));
    });
    wrap.querySelectorAll("[data-uxv2-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [sid, viStr] = btn.dataset.uxv2Pick.split(":");
        const vi = Number(viStr);
        const slot = uxState.slots.find((x) => x.id === sid);
        const variant = uxState.resultsById[sid]?.variants?.[vi];
        if (!slot || !variant) return;
        uxState.selectedVarIdx[sid] = vi;
        slot.current = variant.text;
        uxRenderSlots();
        uxRefreshPreview();
      });
    });

    if (exportWrap) exportWrap.classList.remove("hidden");
    uxRefreshPreview();
  }

  function uxRefreshPreview() {
    const codeOut = $("uxv2-enhanced-code");
    const visOut = $("uxv2-visual-preview");
    const enhanced = buildEnhancedWireframe();
    if (codeOut) codeOut.value = enhanced;
    if (visOut) {
      if (uxState.wireframeFormat === "html" || uxState.wireframeFormat === "svg") {
        visOut.classList.remove("hidden");
        visOut.srcdoc = uxState.wireframeFormat === "svg"
          ? `<!DOCTYPE html><html><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#faf9f6;">${enhanced}</body></html>`
          : enhanced;
      } else {
        visOut.classList.add("hidden");
      }
    }
  }

  function applyUxBriefFields(u, label) {
    if ($("uxv2-product-idea")) $("uxv2-product-idea").value = u.productIdea || "";
    if ($("uxv2-messaging-idea")) $("uxv2-messaging-idea").value = u.messagingIdea || "";
    if ($("uxv2-variations-needed")) $("uxv2-variations-needed").value = u.variationsNeeded || "3 variants: crisp action-led, warm reassuring, clarity-first";
    if ($("uxv2-vertical")) $("uxv2-vertical").value = u.industryVertical || "";
    if ($("uxv2-voice")) $("uxv2-voice").value = u.voiceFlavour || "";
    const st = $("uxv2-status");
    if (st) {
      st.className = "status-strip live";
      st.innerHTML = `<strong>Brief loaded (${esc(label || u.title || "Brand Brief")}):</strong> Product Idea, Messaging Idea, Variations Needed, Industry Vertical, and Voice Flavour populated.`;
    }
  }

  function initUxV2() {
    if (!$("uxv2-root")) return;
    uxRenderSlots();

    window.__ctcUxV2ApplyBrief = (u) => {
      applyUxBriefFields(u, u.title);
      toast("Loaded Branding brief into UX!");
    };

    $("uxv2-brief-input")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const st = $("uxv2-status");
      if (st) { st.className = "status-strip"; st.innerHTML = `<strong>Reading "${esc(file.name)}" with Gemma 4…</strong>`; }
      try {
        const rawText = await extractFileText(file);
        const data = await postJson("/optionb/ux-brief", { rawText, sourceLabel: file.name });
        applyUxBriefFields(data.uxBrief, file.name);
      } catch (err) {
        if (st) { st.className = "status-strip error"; st.innerHTML = `<strong>Brief import failed:</strong> ${esc(err?.message || err)}`; }
        toast(String(err?.message || "Brief import failed."));
      }
    });

    const loadWireframe = (raw, filename) => {
      uxState.wireframeRaw = raw;
      uxState.wireframeFilename = filename || "wireframe.txt";
      const parsed = parseWireframeToSlots(raw, uxState.wireframeFilename);
      uxState.wireframeFormat = parsed.format;
      uxState.wireframeTemplate = parsed.template;
      uxState.wireframeDomHtml = parsed.domHtml;
      uxState.wireframeJsonObj = parsed.jsonObj;
      uxState.slots = parsed.slots;
      uxState.resultsById = {};
      uxState.selectedVarIdx = {};
      uxRenderSlots();
      const st = $("uxv2-status");
      if (st) {
        st.className = parsed.slots.length ? "status-strip live" : "status-strip";
        st.innerHTML = parsed.slots.length
          ? `<strong>Wireframe parsed (${esc(parsed.format.toUpperCase())}):</strong> Created ${parsed.slots.length} dynamic field(s). Click Generate UX Copy Variations.`
          : `<strong>No copy slots detected.</strong> Try HTML, SVG, JSON, Markdown headings, <code>Label: Copy</code> lines, or ASCII boxes.`;
      }
    };

    $("uxv2-wf-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      if ($("uxv2-wf-raw")) $("uxv2-wf-raw").value = text;
      loadWireframe(text, file.name);
    });

    $("uxv2-parse-wf-btn")?.addEventListener("click", () => {
      const raw = ($("uxv2-wf-raw")?.value || "").trim();
      if (!raw) { toast("Paste or upload a wireframe first."); return; }
      loadWireframe(raw, uxState.wireframeFilename || "wireframe.txt");
    });

    $("uxv2-sample-wf-btn")?.addEventListener("click", () => {
      const sample = [
        "+--------------------------------------------------+",
        "| Heading: Invest without the spreadsheet fatigue  |",
        "| Subhead: Automated factor portfolios in 3 mins   |",
        "| [ Start Your Portfolio ]                         |",
        "| Helper: SEBI-registered. Zero lock-in period.    |",
        "| Error: Enter a valid PAN to continue             |",
        "+--------------------------------------------------+"
      ].join("\n");
      if ($("uxv2-wf-raw")) $("uxv2-wf-raw").value = sample;
      loadWireframe(sample, "onboarding_wireframe.txt");
    });

    $("uxv2-gen-btn")?.addEventListener("click", async () => {
      const productIdea = ($("uxv2-product-idea")?.value || "").trim();
      const messagingIdea = ($("uxv2-messaging-idea")?.value || "").trim();
      const variationsNeeded = ($("uxv2-variations-needed")?.value || "").trim() || "3 variants: crisp action-led, warm reassuring, benefit-first";
      const industryVertical = ($("uxv2-vertical")?.value || "").trim();
      const voiceFlavour = ($("uxv2-voice")?.value || "").trim();

      if (!productIdea && !messagingIdea && !uxState.slots.length) {
        toast("Add a brief, fill Product/Messaging Idea, or load a wireframe first.");
        return;
      }

      const btn = $("uxv2-gen-btn");
      const st = $("uxv2-status");
      btn.disabled = true;
      if (st) { st.className = "status-strip"; st.innerHTML = "<strong>Gemma 4 is generating UX copy variations…</strong>"; }

      try {
        const data = await postJson("/optionb/ux-generate", {
          productIdea, messagingIdea, variationsNeeded, industryVertical, voiceFlavour,
          wireframeFormat: uxState.wireframeFormat,
          slots: uxState.slots.map((s) => ({ id: s.id, label: s.label, original: s.original, kind: s.kind }))
        });

        if (!uxState.slots.length) {
          uxState.slots = data.slotResults.map((r) => ({
            id: r.id, label: r.label, original: r.original, kind: r.kind,
            current: r.variants?.[0]?.text || r.original
          }));
        }

        uxState.resultsById = {};
        uxState.selectedVarIdx = {};
        for (const r of data.slotResults) {
          uxState.resultsById[r.id] = r;
          uxState.selectedVarIdx[r.id] = 0;
          const slot = uxState.slots.find((s) => s.id === r.id);
          if (slot && r.variants?.[0]?.text) slot.current = r.variants[0].text;
        }
        uxRenderSlots();
        if (st) {
          st.className = "status-strip live";
          st.innerHTML = `<strong>Generated ${data.variantCount} UX variations across ${data.slotResults.length} field(s).</strong> Click any variation pill to swap it live into your wireframe export.`;
        }
      } catch (err) {
        if (st) { st.className = "status-strip error"; st.innerHTML = `<strong>UX generation failed:</strong> ${esc(err?.message || err)}`; }
        toast(String(err?.message || "UX generation failed."));
      } finally {
        btn.disabled = false;
      }
    });

    $("uxv2-copy-wf-btn")?.addEventListener("click", (e) => copyText(buildEnhancedWireframe(), e.target));

    $("uxv2-export-wf-btn")?.addEventListener("click", () => {
      const enhanced = buildEnhancedWireframe();
      const extMap = { html: "html", svg: "svg", json: "json", md: "md", txt: "txt", none: "txt" };
      const ext = extMap[uxState.wireframeFormat] || "txt";
      const base = (uxState.wireframeFilename || "wireframe").replace(/\.[^.]+$/, "");
      const mimeMap = { html: "text/html", svg: "image/svg+xml", json: "application/json", md: "text/markdown", txt: "text/plain" };
      downloadBlob(enhanced, `${base}_enhanced.${ext}`, `${mimeMap[ext] || "text/plain"};charset=utf-8`);
      toast(`Exported ${base}_enhanced.${ext}`);
    });

    $("uxv2-export-md-btn")?.addEventListener("click", () => {
      const lines = [
        `# UX Copy Variations Pack`,
        `- **Industry Vertical:** ${($("uxv2-vertical")?.value || "").trim()}`,
        `- **Voice Flavour:** ${($("uxv2-voice")?.value || "").trim()}`, ``
      ];
      for (const s of uxState.slots) {
        lines.push(`## ${s.label} (Selected: ${s.current})`);
        const vars = uxState.resultsById[s.id]?.variants || [];
        vars.forEach((v) => lines.push(`- **${v.angle}:** ${v.text}${v.note ? ` _(${v.note})_` : ""}`));
        lines.push(``);
      }
      downloadBlob(lines.join("\n"), `CrackTheCopy_UX_Variants_${new Date().toISOString().slice(0, 10)}.md`, "text/markdown;charset=utf-8");
      toast("Exported UX variants (.md)");
    });
  }

  // 3. PRINT AD SMART GENERATOR
  const prState = {
    template: "editorial-cafe", templateRationale: "", aspect: "3:4",
    displayFont: "Fraunces", bodyFont: "Work Sans", accentFont: "IBM Plex Mono",
    fontPairings: [],
    colors: { bg: "#F7F3EB", ink: "#1F1B16", accent: "#8C4A27", surface: "#EFE7D8" },
    adCopy: {
      brandName: "ROAST & MORNING", kicker: "SINGLE-ESTATE SMALL BATCH",
      headline: "Poured slow before the city wakes.",
      subhead: "Washed Chikmagalur Arabica roasted every Tuesday in 12 kg lots.",
      body: "No syrups, no burnt bitterness. Just stone-fruit clarity, caramelized cane finish, and a bar quiet enough to hear yourself think.",
      specs: [{ label: "ALTITUDE", value: "1,450 m" }, { label: "ROAST", value: "Medium-Light" }, { label: "HOURS", value: "7 AM – 8 PM" }],
      bullets: ["Single-origin filter & Moka grinds", "Roasted within 72 hours", "Zero-waste refill tins"],
      offerBadge: "FIRST POUR ON US", cta: "Visit the roastery bar this week",
      footer: "Sector Alpha II · Greater Noida · roastandmorning.in"
    }
  };

  function populateFontSelect(selId, selected) {
    const sel = $(selId);
    if (!sel) return;
    sel.innerHTML = PRINT_FONT_GROUPS.map((g) =>
      `<optgroup label="${esc(g.group)}">${g.fonts.map((f) => `<option value="${esc(f)}" ${f === selected ? "selected" : ""}>${esc(f)}</option>`).join("")}</optgroup>`
    ).join("");
  }

  function syncPrintControlsFromState() {
    if ($("prv2-tpl-select")) $("prv2-tpl-select").value = prState.template;
    if ($("prv2-aspect-select")) $("prv2-aspect-select").value = prState.aspect;
    populateFontSelect("prv2-font-display", prState.displayFont);
    populateFontSelect("prv2-font-body", prState.bodyFont);
    populateFontSelect("prv2-font-accent", prState.accentFont);

    if ($("prv2-col-bg")) $("prv2-col-bg").value = prState.colors.bg;
    if ($("prv2-col-ink")) $("prv2-col-ink").value = prState.colors.ink;
    if ($("prv2-col-accent")) $("prv2-col-accent").value = prState.colors.accent;
    if ($("prv2-col-surface")) $("prv2-col-surface").value = prState.colors.surface;

    const ac = prState.adCopy;
    if ($("prv2-brand")) $("prv2-brand").value = ac.brandName || "";
    if ($("prv2-kicker")) $("prv2-kicker").value = ac.kicker || "";
    if ($("prv2-headline")) $("prv2-headline").value = ac.headline || "";
    if ($("prv2-subhead")) $("prv2-subhead").value = ac.subhead || "";
    if ($("prv2-body")) $("prv2-body").value = ac.body || "";
    if ($("prv2-badge")) $("prv2-badge").value = ac.offerBadge || "";
    if ($("prv2-cta")) $("prv2-cta").value = ac.cta || "";
    if ($("prv2-footer")) $("prv2-footer").value = ac.footer || "";
    if ($("prv2-specs")) $("prv2-specs").value = (ac.specs || []).map((s) => `${s.label}: ${s.value}`).join("\n");
    if ($("prv2-bullets")) $("prv2-bullets").value = (ac.bullets || []).join("\n");
  }

  function renderFontPairingsBar() {
    const wrap = $("prv2-pairings-wrap");
    if (!wrap) return;
    if (!prState.fontPairings.length) {
      wrap.innerHTML = `<span style="font-size:0.82rem;color:var(--ink-muted);font-style:italic;">Upload a creative brief and click Generate Smart Print Ad to get 3 Gemma-curated font pairings.</span>`;
      return;
    }
    wrap.innerHTML = prState.fontPairings.map((p, i) => {
      const active = p.displayFont === prState.displayFont && p.bodyFont === prState.bodyFont;
      return `
        <button type="button" class="uxv2-var-pill ${active ? "active" : ""}" data-prv2-pair="${i}">
          <span class="uxv2-var-angle">${esc(p.name)}</span>
          <span class="uxv2-var-copy" style="font-size:0.85rem;">${esc(p.displayFont)} + ${esc(p.bodyFont)}</span>
          <span style="font-size:0.74rem;opacity:0.82;">${esc(p.rationale)}</span>
        </button>`;
    }).join("");
    wrap.querySelectorAll("[data-prv2-pair]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = prState.fontPairings[Number(btn.dataset.prv2Pair)];
        if (!p) return;
        prState.displayFont = p.displayFont;
        prState.bodyFont = p.bodyFont;
        prState.accentFont = p.accentFont;
        syncPrintControlsFromState();
        renderFontPairingsBar();
        renderPrintCanvas();
      });
    });
  }

  function buildPrintPosterHtml() {
    const c = prState.colors;
    const ac = prState.adCopy;
    const df = `'${prState.displayFont}', Georgia, serif`;
    const bf = `'${prState.bodyFont}', system-ui, sans-serif`;
    const af = `'${prState.accentFont}', monospace`;
    const ratioMap = { "3:4": "3 / 4", "2:3": "2 / 3", "1:1": "1 / 1", "4:3": "4 / 3" };
    const ratio = ratioMap[prState.aspect] || "3 / 4";
    const specsHtml = (ac.specs || []).slice(0, 3).map((s) =>
      `<div style="border-top:1px solid ${c.ink}33;padding-top:0.45rem;"><div style="font-family:${af};font-size:0.65rem;letter-spacing:0.12em;text-transform:uppercase;opacity:0.72;">${esc(s.label)}</div><div style="font-family:${df};font-size:1.05rem;font-weight:700;margin-top:0.15rem;">${esc(s.value)}</div></div>`
    ).join("");
    const bulletsHtml = (ac.bullets || []).slice(0, 4).map((b) => `<li style="margin:0.2rem 0;">${esc(b)}</li>`).join("");

    if (prState.template === "showroom-monolith") {
      return `
        <div class="prv2-poster" style="aspect-ratio:${ratio};background:${c.bg};color:${c.ink};font-family:${bf};padding:7%;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;border:1px solid ${c.ink}22;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ${c.accent};padding-bottom:0.6rem;">
            <span style="font-family:${af};font-size:0.78rem;letter-spacing:0.22em;text-transform:uppercase;font-weight:700;">${esc(ac.brandName)}</span>
            <span style="font-family:${af};font-size:0.68rem;letter-spacing:0.14em;text-transform:uppercase;color:${c.accent};">${esc(ac.kicker)}</span>
          </div>
          <div style="background:${c.surface};padding:6%;border-left:5px solid ${c.accent};margin:4% 0;">
            <h2 style="font-family:${df};font-size:clamp(1.6rem,3.4vw,2.6rem);line-height:1.04;margin:0;letter-spacing:-0.02em;text-transform:uppercase;">${esc(ac.headline)}</h2>
            <p style="font-size:0.96rem;line-height:1.45;margin:0.85rem 0 0;opacity:0.88;">${esc(ac.subhead)}</p>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.8rem;">${specsHtml}</div>
          <p style="font-size:0.84rem;line-height:1.5;margin:0.5rem 0;opacity:0.85;">${esc(ac.body)}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;border-top:1px solid ${c.ink}33;padding-top:0.75rem;">
            <div>
              <div style="font-weight:700;font-size:0.88rem;">${esc(ac.cta)}</div>
              <div style="font-family:${af};font-size:0.68rem;opacity:0.7;margin-top:0.15rem;">${esc(ac.footer)}</div>
            </div>
            ${ac.offerBadge ? `<span style="background:${c.accent};color:${c.bg};font-family:${af};font-size:0.68rem;letter-spacing:0.1em;padding:0.45rem 0.7rem;font-weight:700;white-space:nowrap;">${esc(ac.offerBadge)}</span>` : ""}
          </div>
        </div>`;
    }

    if (prState.template === "swiss-grid") {
      return `
        <div class="prv2-poster" style="aspect-ratio:${ratio};background:${c.bg};color:${c.ink};font-family:${bf};padding:6%;display:grid;grid-template-rows:auto 1fr auto;gap:1rem;border:1px solid ${c.ink}25;">
          <div style="display:grid;grid-template-columns:1fr auto;border-bottom:3px solid ${c.ink};padding-bottom:0.55rem;align-items:end;">
            <span style="font-family:${df};font-weight:800;font-size:1.15rem;letter-spacing:-0.02em;">${esc(ac.brandName)}</span>
            <span style="font-family:${af};font-size:0.68rem;background:${c.accent};color:${c.bg};padding:0.2rem 0.5rem;text-transform:uppercase;">${esc(ac.kicker)}</span>
          </div>
          <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:1rem;align-content:center;">
            <div>
              <h2 style="font-family:${df};font-size:clamp(1.65rem,3.3vw,2.55rem);line-height:1.03;margin:0;letter-spacing:-0.03em;">${esc(ac.headline)}</h2>
              <p style="font-size:0.9rem;line-height:1.45;margin:0.85rem 0 0;">${esc(ac.subhead)}</p>
            </div>
            <div style="background:${c.surface};padding:0.85rem;border-top:4px solid ${c.accent};display:flex;flex-direction:column;justify-content:space-between;gap:0.6rem;">
              <p style="font-size:0.82rem;line-height:1.45;margin:0;">${esc(ac.body)}</p>
              <ul style="padding-left:1rem;margin:0;font-size:0.78rem;">${bulletsHtml}</ul>
            </div>
          </div>
          <div style="border-top:2px solid ${c.ink};padding-top:0.65rem;display:flex;justify-content:space-between;align-items:center;gap:0.6rem;">
            <strong style="font-family:${df};font-size:0.92rem;color:${c.accent};">${esc(ac.cta)}</strong>
            <span style="font-family:${af};font-size:0.68rem;opacity:0.75;">${esc(ac.footer)}</span>
          </div>
        </div>`;
    }

    if (prState.template === "retail-impact") {
      return `
        <div class="prv2-poster" style="aspect-ratio:${ratio};background:${c.bg};color:${c.ink};font-family:${bf};display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;border:2px solid ${c.ink};">
          <div style="background:${c.accent};color:${c.bg};padding:5% 6%;display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-family:${df};font-size:1.15rem;letter-spacing:0.06em;text-transform:uppercase;">${esc(ac.brandName)}</strong>
            ${ac.offerBadge ? `<span style="background:${c.ink};color:${c.bg};font-family:${af};font-size:0.7rem;padding:0.3rem 0.6rem;font-weight:700;">${esc(ac.offerBadge)}</span>` : ""}
          </div>
          <div style="padding:6%;flex:1;display:flex;flex-direction:column;justify-content:center;gap:0.75rem;">
            <div style="font-family:${af};font-size:0.72rem;letter-spacing:0.14em;text-transform:uppercase;color:${c.accent};font-weight:700;">${esc(ac.kicker)}</div>
            <h2 style="font-family:${df};font-size:clamp(1.8rem,3.8vw,2.9rem);line-height:0.98;margin:0;text-transform:uppercase;">${esc(ac.headline)}</h2>
            <p style="font-size:0.95rem;font-weight:600;margin:0;">${esc(ac.subhead)}</p>
            <div style="background:${c.surface};padding:0.75rem 0.9rem;border-radius:6px;">
              <ul style="margin:0;padding-left:1.1rem;font-size:0.84rem;line-height:1.45;">${bulletsHtml}</ul>
            </div>
          </div>
          <div style="background:${c.ink};color:${c.bg};padding:4.5% 6%;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
            <span style="font-family:${df};font-size:0.98rem;letter-spacing:0.04em;text-transform:uppercase;">${esc(ac.cta)}</span>
            <span style="font-family:${af};font-size:0.68rem;opacity:0.82;">${esc(ac.footer)}</span>
          </div>
        </div>`;
    }

    if (prState.template === "ogilvy-manifesto") {
      return `
        <div class="prv2-poster" style="aspect-ratio:${ratio};background:${c.bg};color:${c.ink};font-family:${bf};padding:7%;display:flex;flex-direction:column;justify-content:space-between;border:1px solid ${c.ink}28;">
          <div style="text-align:center;border-bottom:1px solid ${c.ink}33;padding-bottom:0.65rem;">
            <div style="font-family:${af};font-size:0.68rem;letter-spacing:0.18em;text-transform:uppercase;color:${c.accent};">${esc(ac.kicker)}</div>
            <h2 style="font-family:${df};font-size:clamp(1.5rem,3vw,2.3rem);line-height:1.12;margin:0.45rem 0 0;">${esc(ac.headline)}</h2>
          </div>
          <div style="background:${c.surface};padding:4% 5%;margin:3% 0;border-top:2px solid ${c.accent};border-bottom:2px solid ${c.accent};text-align:center;font-style:italic;font-family:${df};font-size:0.98rem;">
            ${esc(ac.subhead)}
          </div>
          <div style="column-count:2;column-gap:1.2rem;font-size:0.83rem;line-height:1.58;text-align:left;">
            <p style="margin:0 0 0.5rem;">${esc(ac.body)}</p>
            <ul style="padding-left:1rem;margin:0;">${bulletsHtml}</ul>
          </div>
          <div style="border:1.5px dashed ${c.accent};padding:0.65rem 0.85rem;display:flex;justify-content:space-between;align-items:center;gap:0.6rem;margin-top:0.6rem;">
            <div>
              <div style="font-family:${df};font-weight:700;font-size:0.96rem;">${esc(ac.brandName)} — ${esc(ac.cta)}</div>
              <div style="font-family:${af};font-size:0.67rem;opacity:0.75;">${esc(ac.footer)}</div>
            </div>
            ${ac.offerBadge ? `<span style="font-family:${af};font-size:0.68rem;color:${c.accent};font-weight:700;">${esc(ac.offerBadge)}</span>` : ""}
          </div>
        </div>`;
    }

    if (prState.template === "gallery-minimal") {
      return `
        <div class="prv2-poster" style="aspect-ratio:${ratio};background:${c.bg};color:${c.ink};font-family:${bf};padding:9%;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;border:1px solid ${c.ink}22;">
          <div style="font-family:${af};font-size:0.72rem;letter-spacing:0.28em;text-transform:uppercase;">${esc(ac.brandName)}</div>
          <div style="width:86%;background:${c.surface};padding:10% 8%;border:1px solid ${c.ink}1f;display:flex;flex-direction:column;gap:0.75rem;align-items:center;">
            <span style="font-family:${af};font-size:0.64rem;letter-spacing:0.2em;text-transform:uppercase;color:${c.accent};">${esc(ac.kicker)}</span>
            <h2 style="font-family:${df};font-size:clamp(1.55rem,3vw,2.35rem);font-weight:500;line-height:1.15;margin:0;">${esc(ac.headline)}</h2>
            <div style="width:36px;height:1px;background:${c.accent};"></div>
            <p style="font-size:0.86rem;line-height:1.55;margin:0;opacity:0.82;max-width:34ch;">${esc(ac.subhead)}</p>
          </div>
          <div>
            <div style="font-size:0.82rem;letter-spacing:0.06em;">${esc(ac.cta)}</div>
            <div style="font-family:${af};font-size:0.64rem;letter-spacing:0.14em;opacity:0.65;margin-top:0.35rem;text-transform:uppercase;">${esc(ac.footer)}</div>
          </div>
        </div>`;
    }

    return `
      <div class="prv2-poster" style="aspect-ratio:${ratio};background:${c.bg};color:${c.ink};font-family:${bf};padding:5.5%;border:1px solid ${c.ink}24;">
        <div style="height:100%;border:1.5px solid ${c.accent}88;padding:6%;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-family:${af};font-size:0.68rem;letter-spacing:0.16em;text-transform:uppercase;color:${c.accent};">${esc(ac.kicker)}</span>
            ${ac.offerBadge ? `<span style="border:1px solid ${c.accent};color:${c.accent};font-family:${af};font-size:0.65rem;padding:0.2rem 0.5rem;border-radius:999px;">${esc(ac.offerBadge)}</span>` : ""}
          </div>
          <div style="text-align:center;margin:3% 0;">
            <h2 style="font-family:${df};font-size:clamp(1.7rem,3.4vw,2.6rem);line-height:1.06;margin:0;font-weight:700;">${esc(ac.headline)}</h2>
            <p style="font-size:0.94rem;line-height:1.48;margin:0.75rem auto 0;max-width:38ch;opacity:0.86;">${esc(ac.subhead)}</p>
          </div>
          <div style="background:${c.surface};padding:0.8rem 1rem;border-radius:6px;font-size:0.83rem;line-height:1.5;">${esc(ac.body)}</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.65rem;text-align:center;">${specsHtml}</div>
          <div style="border-top:1px solid ${c.ink}2b;padding-top:0.65rem;display:flex;justify-content:space-between;align-items:baseline;gap:0.5rem;">
            <strong style="font-family:${df};font-size:1rem;">${esc(ac.brandName)}</strong>
            <span style="font-size:0.82rem;color:${c.accent};font-weight:600;">${esc(ac.cta)}</span>
          </div>
          <div style="font-family:${af};font-size:0.66rem;text-align:center;opacity:0.7;">${esc(ac.footer)}</div>
        </div>
      </div>`;
  }

  function renderPrintCanvas() {
    ensureGoogleFonts([prState.displayFont, prState.bodyFont, prState.accentFont]);
    const canvas = $("prv2-canvas");
    if (canvas) canvas.innerHTML = buildPrintPosterHtml();
    const meta = $("prv2-tpl-rationale");
    if (meta) {
      const tObj = PRINT_TEMPLATES.find((t) => t.id === prState.template);
      meta.innerHTML = `<strong>Active Template: ${esc(tObj?.name || prState.template)}</strong>${prState.templateRationale ? ` — ${esc(prState.templateRationale)}` : ""}`;
    }
  }

  function buildPrintSvg() {
    const dims = { "3:4": [900, 1200], "2:3": [900, 1350], "1:1": [1080, 1080], "4:3": [1200, 900] }[prState.aspect] || [900, 1200];
    const [w, h] = dims;
    const q = [prState.displayFont, prState.bodyFont, prState.accentFont]
      .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;600;700;800`).join("&");
    const posterHtml = buildPrintPosterHtml();
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
      `  <defs><style>@import url('https://fonts.googleapis.com/css2?${q}&amp;display=swap'); * { box-sizing: border-box; }</style></defs>`,
      `  <foreignObject width="100%" height="100%">`,
      `    <div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px;font-size:22px;">${posterHtml}</div>`,
      `  </foreignObject>`,
      `</svg>`
    ].join("\n");
  }

  function readPrintEditsIntoState() {
    prState.adCopy.brandName = ($("prv2-brand")?.value || "").trim();
    prState.adCopy.kicker = ($("prv2-kicker")?.value || "").trim();
    prState.adCopy.headline = ($("prv2-headline")?.value || "").trim();
    prState.adCopy.subhead = ($("prv2-subhead")?.value || "").trim();
    prState.adCopy.body = ($("prv2-body")?.value || "").trim();
    prState.adCopy.offerBadge = ($("prv2-badge")?.value || "").trim();
    prState.adCopy.cta = ($("prv2-cta")?.value || "").trim();
    prState.adCopy.footer = ($("prv2-footer")?.value || "").trim();
    prState.adCopy.specs = ($("prv2-specs")?.value || "").split(/\r?\n/).map((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return null;
      return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
    }).filter((x) => x && (x.label || x.value)).slice(0, 3);
    prState.adCopy.bullets = ($("prv2-bullets")?.value || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 4);
    renderPrintCanvas();
  }

  function initPrintV2() {
    if (!$("prv2-root")) return;

    const tplSel = $("prv2-tpl-select");
    if (tplSel) {
      tplSel.innerHTML = PRINT_TEMPLATES.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} — ${esc(t.tag)}</option>`).join("");
    }
    syncPrintControlsFromState();
    renderFontPairingsBar();
    renderPrintCanvas();

    window.__ctcPrintV2ApplyBrief = (md, title) => {
      if ($("prv2-brief-text")) $("prv2-brief-text").value = md;
      const st = $("prv2-status");
      if (st) { st.className = "status-strip live"; st.innerHTML = `<strong>Loaded brief "${esc(title || "Brand Brief")}".</strong> Click Generate Smart Print Ad to let Gemma 4 pick the layout, fonts, and copy.`; }
      toast("Loaded Branding brief into Print Ad Generator!");
    };

    $("prv2-brief-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const st = $("prv2-status");
      if (st) { st.className = "status-strip"; st.innerHTML = `<strong>Extracting "${esc(file.name)}"…</strong>`; }
      try {
        const txt = await extractFileText(file);
        if ($("prv2-brief-text")) $("prv2-brief-text").value = txt;
        if (st) { st.className = "status-strip live"; st.innerHTML = `<strong>Loaded "${esc(file.name)}" (${txt.length} chars).</strong> Click Generate Smart Print Ad.`; }
      } catch (err) {
        if (st) { st.className = "status-strip error"; st.innerHTML = `<strong>Could not read brief:</strong> ${esc(err?.message || err)}`; }
      }
    });

    $("prv2-gen-btn")?.addEventListener("click", async () => {
      const briefText = ($("prv2-brief-text")?.value || "").trim();
      const modifier = ($("prv2-modifier")?.value || "").trim();
      if (!briefText && !modifier) { toast("Upload or paste a creative brief first."); return; }

      const btn = $("prv2-gen-btn");
      const st = $("prv2-status");
      btn.disabled = true;
      if (st) { st.className = "status-strip"; st.innerHTML = "<strong>Gemma 4 is selecting the smart template, font pairings, palette &amp; print copy…</strong>"; }

      try {
        const lockColors = Boolean($("prv2-lock-colors")?.checked);
        const data = await postJson("/optionb/print-generate", {
          briefText, modifier, aspectRatio: prState.aspect, lockColors, brandColors: prState.colors
        });

        prState.template = data.recommendedTemplate;
        prState.templateRationale = data.templateRationale || "";
        prState.fontPairings = data.fontPairings || [];
        if (prState.fontPairings[0]) {
          prState.displayFont = prState.fontPairings[0].displayFont;
          prState.bodyFont = prState.fontPairings[0].bodyFont;
          prState.accentFont = prState.fontPairings[0].accentFont;
        }
        if (!lockColors && data.suggestedColors) prState.colors = { ...data.suggestedColors };
        prState.adCopy = { ...data.adCopy };

        syncPrintControlsFromState();
        renderFontPairingsBar();
        renderPrintCanvas();
        if (st) { st.className = "status-strip live"; st.innerHTML = `<strong>Smart Print Ad ready!</strong> Gemma 4 selected <em>${esc(PRINT_TEMPLATES.find((t) => t.id === prState.template)?.name || prState.template)}</em> with 3 tailored font pairings.`; }
      } catch (err) {
        if (st) { st.className = "status-strip error"; st.innerHTML = `<strong>Print ad generation failed:</strong> ${esc(err?.message || err)}`; }
        toast(String(err?.message || "Print ad generation failed."));
      } finally {
        btn.disabled = false;
      }
    });

    $("prv2-tpl-select")?.addEventListener("change", (e) => { prState.template = e.target.value; renderPrintCanvas(); });
    $("prv2-aspect-select")?.addEventListener("change", (e) => { prState.aspect = e.target.value; renderPrintCanvas(); });
    $("prv2-font-display")?.addEventListener("change", (e) => { prState.displayFont = e.target.value; renderFontPairingsBar(); renderPrintCanvas(); });
    $("prv2-font-body")?.addEventListener("change", (e) => { prState.bodyFont = e.target.value; renderFontPairingsBar(); renderPrintCanvas(); });
    $("prv2-font-accent")?.addEventListener("change", (e) => { prState.accentFont = e.target.value; renderFontPairingsBar(); renderPrintCanvas(); });

    ["bg", "ink", "accent", "surface"].forEach((k) => {
      $(`prv2-col-${k}`)?.addEventListener("input", (e) => { prState.colors[k] = e.target.value; renderPrintCanvas(); });
    });

    ["prv2-brand", "prv2-kicker", "prv2-headline", "prv2-subhead", "prv2-body", "prv2-badge", "prv2-cta", "prv2-footer", "prv2-specs", "prv2-bullets"].forEach((id) => {
      $(id)?.addEventListener("input", readPrintEditsIntoState);
    });

    $("prv2-export-svg-btn")?.addEventListener("click", () => {
      const slug = (prState.adCopy.brandName || "print_ad").toLowerCase().replace(/[^a-z0-9]+/g, "_");
      downloadBlob(buildPrintSvg(), `${slug}_${prState.template}.svg`, "image/svg+xml;charset=utf-8");
      toast("Exported print ad SVG!");
    });

    $("prv2-print-pdf-btn")?.addEventListener("click", () => {
      const q = [prState.displayFont, prState.bodyFont, prState.accentFont]
        .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;600;700;800`).join("&");
      const w = window.open("", "_blank", "width=900,height=1100");
      if (!w) { toast("Allow pop-ups to open print sheet."); return; }
      w.document.write(`<!DOCTYPE html><html><head><title>${esc(prState.adCopy.brandName)} — Print Ad</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?${q}&display=swap" />
        <style>body{margin:0;padding:24px;display:grid;place-items:center;background:#fff;} .wrap{width:min(100%,760px);} @media print{body{padding:0;} .wrap{width:100%;}}</style>
        </head><body><div class="wrap">${buildPrintPosterHtml()}</div>
        <script>window.onload=()=>setTimeout(()=>window.print(),450);</script></body></html>`);
      w.document.close();
    });

    $("prv2-copy-md-btn")?.addEventListener("click", (e) => {
      const ac = prState.adCopy;
      const md = [
        `# ${ac.brandName} — Print Ad (${prState.template})`,
        `- **Fonts:** ${prState.displayFont} / ${prState.bodyFont} / ${prState.accentFont}`,
        `- **Palette:** BG ${prState.colors.bg} · Ink ${prState.colors.ink} · Accent ${prState.colors.accent}`, ``,
        `**${ac.kicker}**`, `## ${ac.headline}`, `${ac.subhead}`, ``, ac.body, ``,
        ...(ac.specs || []).map((s) => `- **${s.label}:** ${s.value}`),
        ...(ac.bullets || []).map((b) => `- ${b}`), ``,
        `**CTA:** ${ac.cta} (${ac.offerBadge})`, `_${ac.footer}_`
      ].join("\n");
      copyText(md, e.target);
    });
  }


  // --- Auto-sync Complete Brand Brief (AI) output into the 5-Box Brand Brief (bottom half) ---
  function syncGeneratedBriefInto5Box() {
    const branding = $("tab-branding");
    if (!branding || !$("bv2-root")) return;

    const readText = (id) => {
      const el = $(id);
      if (!el) return "";
      const v = (el.dataset?.value || el.value || el.textContent || "").trim();
      if (/^(who it's for|sharp,\s*memorable|1-2 crisp sentences|create your brief)/i.test(v)) return "";
      return v;
    };
    const readList = (id) =>
      [...document.querySelectorAll(`#${id} li`)]
        .map((li) => li.textContent.trim())
        .filter((x) => x && !/create your brief/i.test(x));

    const brandName = ($("brand-name")?.value || "").trim();
    const industry = ($("brand-industry")?.value || "").trim();
    const idea = ($("brand-idea")?.value || "").trim();
    const pos = readText("brand-pos-out");
    const tag = readText("brand-tag-out");
    const bio = readText("brand-bio-out");
    const weSay = readList("brand-we-say");
    const weNeverSay = readList("brand-never-say");

    // Read active Adobe colour scheme + hexes from Step 3 / 5. Recommended Colour System
    const hexes = [];
    branding.querySelectorAll('input[type="color"]').forEach((inp) => {
      if (!inp.closest("#bv2-root") && inp.value) hexes.push(inp.value.toUpperCase());
    });
    if (!hexes.length) {
      const matches = (branding.textContent || "").match(/#[0-9A-Fa-f]{6}/g) || [];
      matches.slice(0, 4).forEach((h) => hexes.push(h.toUpperCase()));
    }
    const schemeBadge = [...branding.querySelectorAll(".badge, span, strong")]
      .map((el) => (el.textContent || "").trim())
      .find((t) => /\b(analogous|complementary|triadic|monochromatic|split[- ]complementary|tetradic)\b/i.test(t) && t.length < 45) || "";

    if (brandName || industry) bv2State.title = brandName || industry;
    if (idea && $("bv2-product-idea")) $("bv2-product-idea").value = idea;
    if (industry && $("bv2-verticals")) $("bv2-verticals").value = industry;
    if (pos && $("bv2-strategy")) $("bv2-strategy").value = pos;
    if (tag && $("bv2-tagline")) $("bv2-tagline").value = tag;
    if (bio && $("bv2-bio")) $("bv2-bio").value = bio;
    if (weSay.length && $("bv2-we-say")) $("bv2-we-say").value = weSay.join("\n");
    if (weNeverSay.length && $("bv2-never-say")) $("bv2-never-say").value = weNeverSay.join("\n");
    if ((schemeBadge || hexes.length) && $("bv2-color-dir")) {
      $("bv2-color-dir").value = [schemeBadge, hexes.length ? [...new Set(hexes)].join(" · ") : ""].filter(Boolean).join(" — ");
    }

    // Populate platforms from checked target platforms if none set yet
    const checkedPlats = [...document.querySelectorAll("#brand-target-platforms input:checked")].map((el) => el.value);
    if (checkedPlats.length && !bv2State.activePlatforms.length) {
      checkedPlats.forEach((k) => {
        if (!PLATFORM_CATALOG[k] || bv2State.activePlatforms.includes(k)) return;
        bv2State.activePlatforms.push(k);
        PLATFORM_CATALOG[k].formats.forEach((f, idx) => {
          bv2State.enabledFormats[f.id] = idx < 2;
          bv2State.formatLimits[f.id] = f.limit;
        });
      });
      bv2RenderPlatforms();
    }

    if (pos || tag || bio || weSay.length || weNeverSay.length) {
      const st = $("bv2-status");
      if (st) {
        st.className = "status-strip live";
        st.innerHTML = `<strong>5-Box Brand Brief synced dynamically</strong> from Complete Brand Brief (AI). Ready to export as .md.`;
      }
    }
  }

  function cleanBrandingLayout() {
    const branding = $("tab-branding");
    if (!branding) return;

    // 1. Remove "Apply Brief to Print" and any "Continue in Print/Performance/UX" gimmicks
    branding.querySelectorAll("button, a").forEach((el) => {
      if (el.closest("#bv2-root")) return;
      const t = (el.textContent || "").trim();
      if (/^(apply\s+brief\s+to\s+|continue\s+in\s+|plug\s+into\s+)/i.test(t)) {
        el.style.display = "none";
      }
      // Make top Export Complete Brief button export the full 5-Box brief cleanly
      if (/export\s+complete\s+brief/i.test(t) && !el.dataset.bv2ExportHooked) {
        el.dataset.bv2ExportHooked = "1";
        el.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          syncGeneratedBriefInto5Box();
          $("bv2-export-md-btn")?.click();
        }, true);
      }
    });

    // 2. Keep top half strictly for Colour System; hide duplicate 3A/3B/3C + We Say/Never Say cards
    //    (DOM nodes remain intact so existing inline AI script populates them & MutationObserver syncs to 5-Box)
    const hideCardContaining = (id) => {
      const el = $(id);
      if (!el || el.closest("#bv2-root")) return;
      const grid = el.closest(".grid-3, .grid-2, .subcard");
      if (grid && !grid.contains($("bv2-root"))) {
        // Only hide if this container does NOT hold the Recommended Colour System
        if (!/recommended\s+colou?r\s+system/i.test(grid.textContent || "")) {
          grid.style.display = "none";
        }
      }
    };
    ["brand-pos-out", "brand-tag-out", "brand-bio-out", "brand-we-say", "brand-never-say"].forEach(hideCardContaining);

    // 3. Observe those hidden target nodes so whenever "Create Complete Brand Brief (AI)" writes to them,
    //    the 5-Box Brand Brief on the bottom half updates immediately
    ["brand-pos-out", "brand-tag-out", "brand-bio-out", "brand-we-say", "brand-never-say"].forEach((id) => {
      const el = $(id);
      if (!el || el.dataset.bv2Obs) return;
      el.dataset.bv2Obs = "1";
      const obs = new MutationObserver(() => syncGeneratedBriefInto5Box());
      obs.observe(el, { childList: true, subtree: true, characterData: true, attributes: true });
    });

    // Also hide the redundant second generate button inside #bv2-root so "Create Complete Brand Brief (AI)" is the single brief trigger
    const genBtn = $("bv2-gen-btn");
    if (genBtn && genBtn.parentElement) {
      genBtn.parentElement.style.display = "none";
    }
  }

  function boot() {
    initBrandingV2();
    cleanBrandingLayout();
    syncGeneratedBriefInto5Box();
    initUxV2();
    initPrintV2();
    window.__ctcSuiteV2Mounted = true;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
