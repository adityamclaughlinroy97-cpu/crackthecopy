/* performance.js — Brief import (PDF/DOCX/MD/TXT), 4 editable boxes, 7 frameworks x 1-3 variants */
(() => {
  if (window.__ctcPerfV2Mounted) return;
  window.__ctcPerfV2Mounted = true;

  const DEFAULT_WORKER_URL = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs";
  const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";
  const MAMMOTH_URL = "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.1/mammoth.browser.min.js";

  const PLATFORM_CATALOG = {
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

  const state = {
    activePlatforms: [],
    enabledFormats: {},
    formatLimits: {},
    overrideIds: new Set(),
    results: [],
    activeResultIdx: 0,
    abortCtrl: null,
    isRunning: false
  };

  let pdfjsPromise = null;
  let mammothPromise = null;

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s || "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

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

  function setStatus(html, cls) {
    const el = $("pv2-status-strip");
    if (!el) return;
    el.innerHTML = html;
    el.className = `status-strip ${cls || ""}`.trim();
  }

  function setProgress(pct, label) {
    const fill = $("pv2-progress-fill");
    const txt = $("pv2-progress-text");
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    if (txt && typeof label === "string") txt.textContent = label;
  }

  function setBadge(text, cls) {
    const b = $("pv2-verdict-badge");
    if (!b) return;
    b.textContent = text;
    b.className = `badge ${cls || ""}`.trim();
  }

  function fallbackCopyText(text) {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.left = "-9999px";
    field.style.top = "0";
    document.body.appendChild(field);
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      field.remove();
    }
    return copied;
  }

  async function copyToClipboard(text, btn) {
    const value = String(text || "");
    if (!value) {
      toast("Nothing to copy.");
      return false;
    }

    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else if (!fallbackCopyText(value)) {
        throw new Error("Clipboard access is unavailable.");
      }
    } catch (err) {
      let fallbackSucceeded = false;
      try {
        fallbackSucceeded = fallbackCopyText(value);
      } catch (fallbackError) {
        console.error("Clipboard fallback failed:", fallbackError);
      }
      if (!fallbackSucceeded) {
        console.error("Clipboard write failed:", err);
        toast("Copy failed. Check browser clipboard permissions.");
        return false;
      }
    }

    toast("Copied to clipboard!");
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = "Copied ✓";
      setTimeout(() => { btn.textContent = orig; }, 1300);
    }
    return true;
  }

  function splitLines(raw) {
    return String(raw || "")
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function loadPdfJs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(PDFJS_URL).then((mod) => {
        if (mod?.GlobalWorkerOptions) {
          mod.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        }
        return mod;
      });
    }
    return pdfjsPromise;
  }

  async function loadMammoth() {
    if (window.mammoth) return window.mammoth;
    if (!mammothPromise) {
      mammothPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = MAMMOTH_URL;
        s.async = true;
        s.onload = () => (window.mammoth ? resolve(window.mammoth) : reject(new Error("Mammoth failed to initialize.")));
        s.onerror = () => reject(new Error("Failed to load Mammoth.js CDN."));
        document.head.appendChild(s);
      });
    }
    return mammothPromise;
  }

  async function extractBriefText(file) {
    const name = file.name || "";
    const lower = name.toLowerCase();

    if (lower.endsWith(".doc") && !lower.endsWith(".docx")) {
      throw new Error("Legacy binary .doc files are not supported in the browser. Re-save as .docx or .pdf and upload again.");
    }

    if (lower.endsWith(".pdf") || file.type === "application/pdf") {
      const pdfjs = await loadPdfJs();
      const buf = await file.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      const pages = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const line = (content.items || []).map((it) => it.str || "").join(" ").replace(/\s+/g, " ").trim();
        if (line) pages.push(line);
      }
      const joined = pages.join("\n\n").trim();
      if (!joined) {
        throw new Error("This PDF has no extractable text layer (likely scanned/image-only). Export a text PDF, .docx, or .md.");
      }
      return joined;
    }

    if (
      lower.endsWith(".docx") ||
      file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const mammoth = await loadMammoth();
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = String(result?.value || "").trim();
      if (!text) {
        throw new Error("No readable text found inside this .docx file.");
      }
      return text;
    }

    const plain = (await file.text()).trim();
    if (!plain) throw new Error("The uploaded file appears empty.");
    return plain;
  }

  function readBrandingTabSnapshot() {
    const readBoxVal = (id) => {
      const el = $(id);
      return el && el.dataset?.value ? el.dataset.value.trim() : "";
    };
    const readList = (id) =>
      [...document.querySelectorAll(`#${id} li`)].map((li) => li.textContent.trim()).filter(Boolean);

    const brandName = ($("brand-name")?.value || "").trim();
    const industry = ($("brand-industry")?.value || "").trim();
    const idea = ($("brand-idea")?.value || "").trim();
    const conv = ($("brand-conv-prompt")?.value || "").trim();
    const pos = readBoxVal("brand-pos-out");
    const tag = readBoxVal("brand-tag-out");
    const bio = readBoxVal("brand-bio-out");
    const weSay = readList("brand-we-say").filter((x) => !/Create your brief/i.test(x));
    const weNeverSay = readList("brand-never-say").filter((x) => !/Create your brief/i.test(x));
    const targetPlatforms = [...document.querySelectorAll("#brand-target-platforms input:checked")].map((el) => el.value);

    const rawText = [
      brandName ? `Brand Name: ${brandName}` : "",
      industry ? `Industry / Vertical: ${industry}` : "",
      targetPlatforms.length ? `Target Ad Platforms: ${targetPlatforms.join(", ")}` : "",
      idea ? `Product / Brand Idea: ${idea}` : "",
      conv ? `Direction Notes: ${conv}` : "",
      pos ? `Positioning: ${pos}` : "",
      tag ? `Tagline: ${tag}` : "",
      bio ? `Bio: ${bio}` : "",
      weSay.length ? `We Say: ${weSay.join("; ")}` : "",
      weNeverSay.length ? `We Never Say: ${weNeverSay.join("; ")}` : ""
    ].filter(Boolean).join("\n");

    return {
      title: brandName || industry || "Active Branding Brief",
      idea,
      industry,
      positioning: pos,
      weSay,
      weNeverSay,
      targetPlatforms,
      rawText
    };
  }

  function addPlatform(key) {
    if (!PLATFORM_CATALOG[key] || state.activePlatforms.includes(key)) return;
    state.activePlatforms.push(key);
    PLATFORM_CATALOG[key].formats.forEach((f, idx) => {
      if (!(f.id in state.enabledFormats)) state.enabledFormats[f.id] = idx < 2;
      if (!(f.id in state.formatLimits)) state.formatLimits[f.id] = f.limit;
    });
    renderPlatformsAndLimits();
  }

  function removePlatform(key) {
    state.activePlatforms = state.activePlatforms.filter((k) => k !== key);
    renderPlatformsAndLimits();
  }

  function getActiveFormats() {
    const out = [];
    for (const pKey of state.activePlatforms) {
      const p = PLATFORM_CATALOG[pKey];
      if (!p) continue;
      for (const f of p.formats) {
        if (state.enabledFormats[f.id]) {
          out.push({
            platform: p.id,
            platformLabel: p.label,
            formatId: f.id,
            formatLabel: f.label,
            charLimit: Math.min(1000, Math.max(10, Number(state.formatLimits[f.id]) || f.limit)),
            note: f.note
          });
        }
      }
    }
    return out;
  }

  function updateRunCountLabel() {
    const vInput = $("pv2-variants");
    let x = Math.floor(Number(vInput?.value) || 1);
    if (x < 1) x = 1;
    if (x > 3) x = 3;
    if (vInput && Number(vInput.value) !== x) vInput.value = String(x);

    const fmts = getActiveFormats();
    const total = fmts.length * 7 * x;
    const summary = $("pv2-run-summary");
    if (summary) {
      summary.textContent = fmts.length
        ? `${fmts.length} format(s) × 7 frameworks × ${x} variation(s) = ${total} hooks`
        : "Select at least 1 platform format to generate";
    }
    const runBtn = $("pv2-run-btn");
    if (runBtn && !state.isRunning) {
      runBtn.disabled = fmts.length === 0;
    }
  }

  function renderPlatformsAndLimits() {
    const platWrap = $("pv2-platforms-chips");
    if (platWrap) {
      if (!state.activePlatforms.length) {
        platWrap.innerHTML = `<span style="font-size:0.86rem;color:var(--ink-muted);font-style:italic;">No platforms loaded yet — upload/activate a brief, or add a platform manually.</span>`;
      } else {
        platWrap.innerHTML = state.activePlatforms
          .map((key) => {
            const p = PLATFORM_CATALOG[key];
            return `
              <span class="bench-chip">
                <span>${esc(p.label)}</span>
                <button type="button" class="bench-chip-x" data-pv2-rm-plat="${esc(key)}" aria-label="Remove ${esc(p.label)}">&times;</button>
              </span>`;
          })
          .join("");
        platWrap.querySelectorAll("[data-pv2-rm-plat]").forEach((btn) => {
          btn.addEventListener("click", () => removePlatform(btn.dataset.pv2RmPlat));
        });
      }
    }

    const addSel = $("pv2-add-platform");
    if (addSel) {
      const remaining = Object.values(PLATFORM_CATALOG).filter((p) => !state.activePlatforms.includes(p.id));
      addSel.innerHTML =
        `<option value="">+ Add platform manually…</option>` +
        remaining.map((p) => `<option value="${esc(p.id)}">${esc(p.label)}</option>`).join("");
    }

    const limWrap = $("pv2-limits-list");
    if (limWrap) {
      if (!state.activePlatforms.length) {
        limWrap.innerHTML = `<div style="font-size:0.86rem;color:var(--ink-muted);font-style:italic;">Format variants and character caps appear here once platforms are populated.</div>`;
      } else {
        limWrap.innerHTML = state.activePlatforms
          .map((key) => {
            const p = PLATFORM_CATALOG[key];
            const rows = p.formats
              .map((f) => {
                const checked = Boolean(state.enabledFormats[f.id]);
                const val = Number(state.formatLimits[f.id]) || f.limit;
                const isOverride = state.overrideIds.has(f.id);
                return `
                  <div class="pv2-limit-row ${checked ? "active" : ""}">
                    <label class="pv2-limit-check">
                      <input type="checkbox" data-pv2-fmt-toggle="${esc(f.id)}" ${checked ? "checked" : ""} />
                      <span>
                        <strong>${esc(f.label)}</strong>
                        ${isOverride ? `<span class="badge badge-rec" style="margin-left:0.35rem;">Brief Cap</span>` : ""}
                        <small class="pv2-limit-note">${esc(f.note)}</small>
                      </span>
                    </label>
                    <div class="pv2-limit-input-wrap">
                      <input type="number" min="10" max="1000" value="${val}" data-pv2-fmt-limit="${esc(f.id)}" ${checked ? "" : "disabled"} />
                      <span class="mono" style="font-size:0.75rem;color:var(--ink-muted);">chars</span>
                    </div>
                  </div>`;
              })
              .join("");
            return `
              <div class="pv2-platform-group">
                <div class="fl" style="margin:0 0 0.35rem;color:var(--accent);">${esc(p.label)}</div>
                ${rows}
              </div>`;
          })
          .join("");

        limWrap.querySelectorAll("[data-pv2-fmt-toggle]").forEach((chk) => {
          chk.addEventListener("change", () => {
            state.enabledFormats[chk.dataset.pv2FmtToggle] = chk.checked;
            renderPlatformsAndLimits();
          });
        });
        limWrap.querySelectorAll("[data-pv2-fmt-limit]").forEach((inp) => {
          inp.addEventListener("input", () => {
            const v = Math.min(1000, Math.max(10, Math.round(Number(inp.value) || 10)));
            state.formatLimits[inp.dataset.pv2FmtLimit] = v;
            updateRunCountLabel();
          });
        });
      }
    }

    updateRunCountLabel();
  }

  function applyParsedBrief(parsed, sourceLabel) {
    $("pv2-product-idea").value = parsed.productIdea || "";
    $("pv2-verticals").value = parsed.verticals || "";
    $("pv2-audience").value = parsed.targetAudience || "";

    $("pv2-strategy").value = parsed.messagingStrategy || "";
    $("pv2-tone").value = parsed.tone || "";
    $("pv2-we-say").value = (parsed.weSay || []).join("\n");
    $("pv2-never-say").value = (parsed.weNeverSay || []).join("\n");

    state.activePlatforms = [];
    state.enabledFormats = {};
    state.formatLimits = {};
    state.overrideIds = new Set();

    const overrides = parsed.formatOverrides || {};
    for (const key of parsed.detectedPlatforms || []) {
      if (!PLATFORM_CATALOG[key]) continue;
      state.activePlatforms.push(key);
      PLATFORM_CATALOG[key].formats.forEach((f, idx) => {
        state.enabledFormats[f.id] = idx < 2;
        if (overrides[f.id]) {
          state.formatLimits[f.id] = overrides[f.id];
          state.overrideIds.add(f.id);
        } else {
          state.formatLimits[f.id] = f.limit;
        }
      });
    }

    renderPlatformsAndLimits();

    const sum = $("pv2-brief-summary");
    if (sum) {
      const pLabels = state.activePlatforms.map((k) => PLATFORM_CATALOG[k].label);
      sum.innerHTML = `
        <span class="badge badge-keep">Brief Extracted</span>
        <strong>${esc(parsed.title || sourceLabel)}</strong>
        ${pLabels.length
          ? `<span class="badge badge-rec">Platforms: ${esc(pLabels.join(" · "))}</span>`
          : `<span class="badge badge-polish">No platforms named — add manually below</span>`}
      `;
      sum.classList.remove("hidden");
    }

    setStatus(
      state.activePlatforms.length
        ? `<strong>Gemma 4 parsed "${esc(sourceLabel)}":</strong> 4 boxes populated for ${esc(state.activePlatforms.map((k) => PLATFORM_CATALOG[k].label).join(", "))}.`
        : `<strong>Gemma 4 parsed "${esc(sourceLabel)}":</strong> Strategy & product filled, but no ad platforms were explicitly named. Add platforms manually in Box 3.`,
      state.activePlatforms.length ? "live" : ""
    );
    setBadge(state.activePlatforms.length ? "READY" : "ADD PLATFORMS", state.activePlatforms.length ? "badge-keep" : "badge-polish");
  }

  async function ingestBrief(rawText, sourceLabel, brandTabSnapshot) {
    const base = getWorkerBase();
    setStatus(`<strong>Reading "${esc(sourceLabel)}" with Gemma 4…</strong>`, "");
    setProgress(25, `Parsing brief: ${sourceLabel}`);
    try {
      const res = await fetch(`${base}/optionb/performance-brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, sourceLabel, brandTabSnapshot: brandTabSnapshot || null })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.parsedBrief) {
        throw new Error(data?.error || `Worker returned HTTP ${res.status}`);
      }
      applyParsedBrief(data.parsedBrief, sourceLabel);
      setProgress(100, `Brief loaded (${data.parsedBrief.detectedPlatforms.length} platform(s) matched)`);
    } catch (err) {
      setStatus(`<strong>Brief import failed:</strong> ${esc(err?.message || err)}`, "error");
      setProgress(0, "Brief import failed");
      toast(String(err?.message || "Brief import failed."));
    }
  }

  function formatStatusBadge(status) {
    if (status === "PASS") return `<span class="badge badge-keep">PASS</span>`;
    if (status === "REPAIRED") return `<span class="badge badge-rec">REPAIRED</span>`;
    return `<span class="badge badge-polish">REVIEW</span>`;
  }

  function renderResults() {
    const wrap = $("pv2-outputs-wrap");
    const tabsEl = $("pv2-output-tabs");
    const bodyEl = $("pv2-output-body");
    if (!wrap || !tabsEl || !bodyEl) return;

    if (!state.results.length) {
      wrap.classList.add("hidden");
      return;
    }

    if (state.activeResultIdx >= state.results.length) state.activeResultIdx = 0;

    tabsEl.innerHTML = state.results
      .map((entry, idx) => {
        const active = idx === state.activeResultIdx ? "active" : "";
        return `
          <button type="button" class="seg-btn ${active}" data-pv2-res-tab="${idx}">
            ${esc(entry.format.platformLabel)} · ${esc(entry.format.formatLabel)} (${entry.meta.passedCount}/${entry.meta.totalCount})
          </button>`;
      })
      .join("");

    tabsEl.querySelectorAll("[data-pv2-res-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeResultIdx = Number(btn.dataset.pv2ResTab);
        renderResults();
      });
    });

    const current = state.results[state.activeResultIdx];
    const limit = current.format.charLimit;
    const minGood = limit <= 25 ? Math.max(8, limit - 8) : Math.floor(limit * 0.65);

    const judgeNote = current.meta?.judgeWarning
      ? `<div class="mismatch-banner" style="font-weight:400;">${esc(current.meta.judgeWarning)}</div>`
      : "";

    bodyEl.innerHTML =
      judgeNote +
      current.frameworkGroups
        .map((grp, gi) => {
          const cards = (grp.variants || [])
            .map((v, vi) => {
              const color = v.chars > limit ? "var(--crimson)" : v.chars < minGood ? "var(--amber)" : "var(--emerald)";
              const showReason = v.status !== "PASS" && v.reason && v.reason !== "ok";
              return `
                <div class="pv2-var-card">
                  <div class="field-row" style="gap:0.35rem;">
                    <span class="badge">V${v.index}</span>
                    ${formatStatusBadge(v.status)}
                  </div>
                  <p class="pv2-var-text">${esc(v.text)}</p>
                  ${showReason ? `<div class="pv2-var-reason">${esc(v.reason)}</div>` : ""}
                  <div class="field-row">
                    <span class="mono" style="font-size:0.75rem;color:${color};">${v.chars} / ${limit}</span>
                    <button type="button" class="btn btn-outline btn-sm" data-pv2-copy="${gi}:${vi}">Copy</button>
                  </div>
                </div>`;
            })
            .join("");

          return `
            <div class="subcard" style="display:flex;flex-direction:column;gap:0.65rem;">
              <div class="field-row">
                <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
                  <span class="badge badge-rec">${esc(grp.framework)}</span>
                  <span class="mono" style="font-size:0.74rem;color:var(--ink-muted);">${current.format.platformLabel} · ${current.format.formatLabel}</span>
                </div>
                <button type="button" class="btn btn-outline btn-sm" data-pv2-copy-fw="${gi}">Copy Framework</button>
              </div>
              <div class="pv2-var-grid">${cards}</div>
            </div>`;
        })
        .join("");

    bodyEl.querySelectorAll("[data-pv2-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [gi, vi] = btn.dataset.pv2Copy.split(":").map(Number);
        copyToClipboard(current.frameworkGroups[gi]?.variants?.[vi]?.text || "", btn);
      });
    });

    bodyEl.querySelectorAll("[data-pv2-copy-fw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const grp = current.frameworkGroups[Number(btn.dataset.pv2CopyFw)];
        if (!grp) return;
        const txt = `=== ${current.format.platformLabel} — ${current.format.formatLabel} | ${grp.framework} ===\n` +
          (grp.variants || []).map((v) => `${v.index}. ${v.text}`).join("\n");
        copyToClipboard(txt, btn);
      });
    });

    const audCallout = $("pv2-aud-callout");
    if (audCallout) audCallout.textContent = $("pv2-audience").value.trim() || "Defined by your Product Idea & Messaging Strategy.";

    wrap.classList.remove("hidden");
  }

  function buildExportMarkdown() {
    const lines = [
      `# Performance Ad Copy Pack`,
      `- **Product Idea:** ${$("pv2-product-idea").value.trim()}`,
      `- **Verticals:** ${$("pv2-verticals").value.trim()}`,
      `- **Target Audience:** ${$("pv2-audience").value.trim()}`,
      `- **Tone:** ${$("pv2-tone").value.trim()}`,
      ``
    ];
    for (const entry of state.results) {
      lines.push(`## ${entry.format.platformLabel} — ${entry.format.formatLabel} (Cap: ${entry.format.charLimit} chars)`);
      for (const grp of entry.frameworkGroups) {
        lines.push(`### ${grp.framework}`);
        for (const v of grp.variants || []) {
          lines.push(`- [V${v.index} · ${v.chars}/${entry.format.charLimit} · ${v.status}] ${v.text}`);
        }
        lines.push(``);
      }
    }
    return lines.join("\n");
  }

  async function runGeneration() {
    const _now = Date.now();
    if (_now - (window.__ctcPv2RunAt || 0) < 400) return;
    window.__ctcPv2RunAt = _now;
    if (state.isRunning && !state.abortCtrl) state.isRunning = false;
    if (state.isRunning) {
      if (typeof setStatus === "function") setStatus("<strong>Generation already in progress.</strong> Click Stop to cancel.", "error");
      return;
    }
    const formats = getActiveFormats();
    if (!formats.length) { if (typeof setStatus === "function") setStatus("<strong>Select at least 1 platform &amp; format</strong> before generating copy.", "error"); if (typeof toast === "function") toast("Add at least 1 platform and enable a format first."); return; }

    const variantsPerFramework = Math.min(3, Math.max(1, Math.floor(Number($("pv2-variants").value) || 1)));
    $("pv2-variants").value = String(variantsPerFramework);

    const brief = {
      productIdea: $("pv2-product-idea").value.trim(),
      verticals: $("pv2-verticals").value.trim(),
      targetAudience: $("pv2-audience").value.trim(),
      messagingStrategy: $("pv2-strategy").value.trim(),
      tone: $("pv2-tone").value.trim(),
      weSay: splitLines($("pv2-we-say").value),
      weNeverSay: splitLines($("pv2-never-say").value)
    };
    const modifier = $("pv2-modifier").value.trim();

    if (!brief.productIdea && !brief.messagingStrategy && !modifier) { if (typeof setStatus === "function") setStatus("<strong>Brief is empty:</strong> add Product Idea, Messaging Strategy, or a Modifier first.", "error"); if (typeof toast === "function") toast("Fill Product Idea, Messaging Strategy, or Modifier first."); return; }

    state.results = [];
    state.activeResultIdx = 0;
    state.isRunning = true;
    state.abortCtrl = new AbortController();
    $("pv2-run-btn").disabled = true;
    $("pv2-stop-btn").classList.remove("hidden");
    setBadge("RUNNING", "badge-polish");
    renderResults();

    const base = getWorkerBase();
    let totalPassed = 0;
    let totalCount = 0;

    try {
      for (let i = 0; i < formats.length; i++) {
        if (state.abortCtrl.signal.aborted) break;
        const fmt = formats[i];
        const pctBase = (i / formats.length) * 100;
        setProgress(pctBase + 8, `Generating ${fmt.platformLabel} · ${fmt.formatLabel} (${i + 1}/${formats.length})…`);
        setStatus(`<strong>Gemma 4 writing ${esc(fmt.platformLabel)} · ${esc(fmt.formatLabel)}</strong> (7 × ${variantsPerFramework}) + regex &amp; Llama QA…`, "");

        const resp = await fetch(`${base}/optionb/performance-hooks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ format: fmt, brief, modifier, variantsPerFramework }),
          signal: state.abortCtrl.signal
        });
        const data = await resp.json();
        if (!resp.ok || !data?.ok || !Array.isArray(data.frameworkGroups)) {
          throw new Error(`${fmt.platformLabel} ${fmt.formatLabel}: ${data?.error || `HTTP ${resp.status}`}`);
        }

        state.results.push(data);
        totalPassed += data.meta?.passedCount || 0;
        totalCount += data.meta?.totalCount || 0;
        renderResults();
        setProgress(((i + 1) / formats.length) * 100, `Completed ${i + 1}/${formats.length} format(s) · ${totalPassed}/${totalCount} passed QA`);
      }

      if (state.abortCtrl.signal.aborted) {
        setStatus(`<strong>Stopped.</strong> Kept ${state.results.length} completed format(s).`, "");
        setBadge("STOPPED", "badge-polish");
      } else {
        setStatus(`<strong>Done:</strong> ${state.results.length} format(s) generated · ${totalPassed}/${totalCount} hooks passed regex &amp; Llama QA.`, "live");
        setBadge(totalPassed >= Math.ceil(totalCount * 0.7) ? "KEEP" : "POLISH", totalPassed >= Math.ceil(totalCount * 0.7) ? "badge-keep" : "badge-polish");
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        setStatus(`<strong>Stopped.</strong> Kept ${state.results.length} completed format(s).`, "");
        setBadge("STOPPED", "badge-polish");
      } else {
        setStatus(`<strong>Generation error:</strong> ${esc(err?.message || err)}`, "error");
        setBadge("ERROR", "badge-rewrite");
      }
    } finally {
      state.isRunning = false;
      state.abortCtrl = null;
      $("pv2-stop-btn").classList.add("hidden");
      updateRunCountLabel();
    }
  }

  function clearAll() {
    if (state.abortCtrl) state.abortCtrl.abort();
    state.activePlatforms = [];
    state.enabledFormats = {};
    state.formatLimits = {};
    state.overrideIds = new Set();
    state.results = [];
    state.activeResultIdx = 0;

    ["pv2-brief-input", "pv2-product-idea", "pv2-verticals", "pv2-audience", "pv2-strategy", "pv2-tone", "pv2-we-say", "pv2-never-say", "pv2-modifier"].forEach((id) => {
      const el = $(id);
      if (el) el.value = "";
    });
    if ($("pv2-variants")) $("pv2-variants").value = "2";
    $("pv2-brief-summary")?.classList.add("hidden");
    renderPlatformsAndLimits();
    renderResults();
    setProgress(0, "Ready");
    setBadge("READY", "");
    setStatus("Upload a brief (.pdf, .docx, .md, .txt) or click Activate Branding brief to populate all 4 boxes.");
  }

  function bindEvents() {
    if (!$("tab-performance") || !$("pv2-run-btn")) return;

    $("pv2-brief-input")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        setStatus(`<strong>Extracting text from "${esc(file.name)}"…</strong>`, "");
        const text = await extractBriefText(file);
        await ingestBrief(text, file.name, null);
      } catch (err) {
        setStatus(`<strong>Could not read "${esc(file.name)}":</strong> ${esc(err?.message || err)}`, "error");
        toast(String(err?.message || "Could not read brief file."));
      }
    });

    $("pv2-sync-brief-btn")?.addEventListener("click", async () => {
      const snap = readBrandingTabSnapshot();
      if (!snap.rawText) {
        toast("Add a brand idea or generate a brief in the Branding tab first.");
        return;
      }
      await ingestBrief(snap.rawText, snap.title, snap);
    });

    $("pv2-add-platform")?.addEventListener("change", (e) => {
      if (e.target.value) {
        addPlatform(e.target.value);
        e.target.value = "";
      }
    });

    $("pv2-variants")?.addEventListener("input", updateRunCountLabel);
    // Delegate this click so the clear control still works if the panel is re-rendered.
    // preventDefault also stops an untyped button inside a form from submitting it.
    document.addEventListener("click", (e) => {
      const clearButton = e.target?.closest?.("#pv2-modifier-clear");
      if (!clearButton) return;
      e.preventDefault();
      const modifierField = $("pv2-modifier");
      if (!modifierField) {
        console.error('Missing element: #pv2-modifier');
        toast("Modifier field was not found.");
        return;
      }
      modifierField.value = "";
      modifierField.dispatchEvent(new Event("input", { bubbles: true }));
      modifierField.focus();
    });
    $("pv2-run-btn")?.addEventListener("click", runGeneration);
    $("pv2-stop-btn")?.addEventListener("click", () => state.abortCtrl?.abort());
    $("pv2-clear-btn")?.addEventListener("click", clearAll);

    $("pv2-copy-format-btn")?.addEventListener("click", (e) => {
      const cur = state.results[state.activeResultIdx];
      if (!cur) return;
      const txt =
        `## ${cur.format.platformLabel} — ${cur.format.formatLabel} (${cur.format.charLimit} chars)\n\n` +
        cur.frameworkGroups
          .map((g) => `=== ${g.framework} ===\n` + (g.variants || []).map((v) => `${v.index}. ${v.text}`).join("\n"))
          .join("\n\n");
      copyToClipboard(txt, e.target);
    });

    $("pv2-copy-all-btn")?.addEventListener("click", (e) => {
      if (!state.results.length) return;
      copyToClipboard(buildExportMarkdown(), e.target);
    });

    $("pv2-export-md-btn")?.addEventListener("click", () => {
      if (!state.results.length) return;
      const blob = new Blob([buildExportMarkdown()], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `CrackTheCopy_Performance_${new Date().toISOString().slice(0, 10)}.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Exported Performance copy pack (.md)");
    });

    $("pv2-waiting-btn")?.addEventListener("click", () => {
      document.getElementById("header-book-btn")?.click();
    });

    renderPlatformsAndLimits();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindEvents, { once: true });
  } else {
    bindEvents();
  }

  if (!window.__ctcPv2DelegatedControls) {
    window.__ctcPv2DelegatedControls = true;
    document.addEventListener("click", (e) => {
      const clearBtn = e.target?.closest?.("#pv2-modifier-clear, #pv2-clear-mod-btn, [data-pv2-clear-mod]");
      if (clearBtn) {
        e.preventDefault();
        const mod = $("pv2-modifier");
        if (mod) {
          mod.value = "";
          mod.dispatchEvent(new Event("input", { bubbles: true }));
          mod.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (typeof updateRunCountLabel === "function") updateRunCountLabel();
        if (typeof setStatus === "function") setStatus("Modifier cleared.", "live");
        return;
      }

      const runBtn = e.target?.closest?.("#pv2-run-btn");
      if (runBtn && !runBtn.disabled) {
        e.preventDefault();
        runGeneration();
      }
    });
  }

})();
