/* generate-mode.js — Rewrite | Generate toggle for #tab-finance, #tab-medical, and #tab-fashion */
(() => {
  if (window.__ctcGenerateToggleV2Mounted) return;
  window.__ctcGenerateToggleV2Mounted = true;

  const DEFAULT_WORKER = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const VERTICALS = [
    { key: "finance", sectionId: "tab-finance" },
    { key: "medicine", sectionId: "tab-medical" },
    { key: "fashion", sectionId: "tab-fashion" }
  ];
  const stateByVertical = {};

  const PROMPT_PLACEHOLDERS = {
    finance: "Prompt: describe the finance post, angle, product, audience, or market insight you want generated...",
    medicine: "Prompt: describe the medical/wellness topic, audience, and message to generate (readability scores the generated copy in the secondary box, not this prompt)...",
    fashion: "Prompt: describe the collection, piece, silhouette, mood, or campaign copy you want generated..."
  };

  function getWorkerBase() {
    const candidates = [
      window.WORKER_BASE,
      window.CTC_WORKER_BASE,
      window.API_BASE,
      document.querySelector("[data-worker-base]")?.getAttribute("data-worker-base")
    ];
    for (const c of candidates) {
      if (typeof c === "string" && /^https?:\/\//i.test(c.trim())) {
        return c.trim().replace(/\/+$/, "");
      }
    }
    return DEFAULT_WORKER;
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function countSyllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, "");
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
    const groups = cleaned.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function computeReadability(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const words = raw.match(/[A-Za-z0-9']+/g) || [];
    const wordCount = words.length;
    if (!wordCount) return null;
    const sentences = raw.split(/[.!?]+(?:\s|$)|\n+/).map((s) => s.trim()).filter(Boolean);
    const sentenceCount = Math.max(1, sentences.length);
    const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
    const wps = wordCount / sentenceCount;
    const spw = syllables / wordCount;
    const ease = Math.round(Math.max(0, Math.min(100, 206.835 - 1.015 * wps - 84.6 * spw)));
    const grade = Math.max(1, Math.round((0.39 * wps + 11.8 * spw - 15.59) * 10) / 10);

    let band = "Clinical / Technical";
    let color = "#d97706";
    if (grade <= 8) {
      band = "Patient-Friendly";
      color = "var(--ok, #16a34a)";
    } else if (grade <= 11) {
      band = "Clear General Audience";
      color = "var(--accent, #6366f1)";
    }
    return { wordCount, sentenceCount, ease, grade, band, color };
  }

  function injectStyles() {
    if (document.getElementById("ctc-gen-mode-styles")) return;
    const style = document.createElement("style");
    style.id = "ctc-gen-mode-styles";
    style.textContent = `
      .ctc-mode-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.65rem;
        margin-bottom: 0.65rem;
      }
      .ctc-mode-pill {
        display: inline-flex;
        padding: 3px;
        border-radius: 9px;
        border: 1px solid var(--border, rgba(128,128,160,0.35));
        background: var(--surface-2, rgba(128,128,160,0.08));
        gap: 3px;
      }
      .ctc-mode-pill button {
        border: none;
        background: transparent;
        color: var(--ink-muted, #6b7280);
        padding: 0.32rem 0.78rem;
        border-radius: 6px;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
      }
      .ctc-mode-pill button.is-active {
        background: var(--accent, #6366f1);
        color: #ffffff;
      }
      .ctc-mode-hint {
        font-size: 0.78rem;
        color: var(--ink-muted, #6b7280);
      }
      .ctc-gen-run-btn.hidden { display: none !important; }
      .ctc-gen-out {
        margin-top: 0.9rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .ctc-gen-out.hidden { display: none !important; }
      .ctc-gen-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
        gap: 0.85rem;
      }
      .ctc-gen-card {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
        padding: 0.9rem 1rem;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        border-radius: 10px;
        background: var(--surface, rgba(128,128,160,0.04));
      }
      .ctc-gen-body {
        margin: 0;
        font-size: 0.9rem;
        line-height: 1.52;
        white-space: pre-wrap;
        color: var(--ink, inherit);
      }
      .ctc-gen-actions {
        margin-top: auto;
        padding-top: 0.4rem;
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        justify-content: flex-end;
      }
      .ctc-gen-status {
        font-size: 0.84rem;
        padding: 0.55rem 0.75rem;
        border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        background: var(--surface-2, rgba(128,128,160,0.06));
      }
      .ctc-gen-status.is-err {
        border-color: #ef4444;
        color: #ef4444;
      }
      .ctc-med-readability-bar {
        margin-top: 0.45rem;
        padding: 0.5rem 0.75rem;
        border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        background: var(--surface-2, rgba(128,128,160,0.06));
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.65rem;
        font-size: 0.78rem;
      }
      .ctc-med-readability-bar.hidden { display: none !important; }
      .ctc-secondary-fallback {
        margin-top: 0.85rem;
        padding: 0.85rem;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        border-radius: 10px;
        background: var(--surface, rgba(128,128,160,0.03));
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }
      .ctc-secondary-fallback.hidden { display: none !important; }
      .ctc-prompt-readability-muted { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  function collectContextMeta(section, primaryTa, secondaryTa) {
    const lines = [];
    section.querySelectorAll("select, input[type='text'], input[type='search']").forEach((el) => {
      if (el === primaryTa || el === secondaryTa || el.id === "waOptBMode" || el.id === "waOptBDraftSelect") return;
      if (el.closest(".ctc-car-controls, .ctc-gen-out, .ctc-mode-bar")) return;
      if (el.offsetParent === null) return;
      const val = (el.value || "").trim();
      if (!val || val === "carousel") return;
      let label = "";
      if (el.id) {
        const lbl = section.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) label = lbl.textContent.trim();
      }
      if (!label) label = el.getAttribute("aria-label") || el.name || el.id || "Setting";
      lines.push(`${label.replace(/\s+/g, " ").slice(0, 50)}: ${val}`);
    });
    return lines.join("\n");
  }

  function updateMedicineReadability(st) {
    if (st.vertical !== "medicine" || !st.readabilityBar || !st.secondaryTa) return;
    const stats = computeReadability(st.secondaryTa.value || "");
    if (!stats) {
      st.readabilityBar.innerHTML = `<span style="color:var(--ink-muted);">Secondary Box Readability: click "Copy &amp; Send to Secondary Box" on a generated draft to score it.</span>`;
      return;
    }
    st.readabilityBar.innerHTML = `
      <strong>Generated Copy Readability:</strong>
      <span class="badge" style="color:${stats.color};border-color:${stats.color};">${esc(stats.band)}</span>
      <span class="mono">Grade ${stats.grade}</span>
      <span class="mono">Flesch Ease ${stats.ease}/100</span>
      <span class="mono" style="color:var(--ink-muted);">${stats.wordCount} words · ${stats.sentenceCount} sentences</span>
    `;
  }

  async function copyOnly(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = prev; }, 1200);
    } catch (_) {}
  }

  async function copyAndSendToSecondary(st, text, btn) {
    try { await navigator.clipboard.writeText(text); } catch (_) {}
    if (st.secondaryWrap) st.secondaryWrap.classList.remove("hidden");
    if (st.secondaryTa) {
      st.secondaryTa.value = text;
      st.secondaryTa.dispatchEvent(new Event("input", { bubbles: true }));
      st.secondaryTa.dispatchEvent(new Event("change", { bubbles: true }));
      if (st.readabilityBar) {
        st.readabilityBar.classList.remove("hidden");
        updateMedicineReadability(st);
      }
      st.secondaryTa.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = "Copied & Sent";
      setTimeout(() => { btn.textContent = prev; }, 1400);
    }
  }

  function renderDrafts(st, drafts) {
    const sendLabel = st.vertical === "medicine"
      ? "Copy & Send to Secondary Box (Score)"
      : "Copy & Send to Secondary Box";

    st.outputEl.innerHTML = `<div class="ctc-gen-grid">${drafts.map((d, idx) => `
      <div class="ctc-gen-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">
          <span class="badge badge-rec">${esc(d.angle || `Draft ${idx + 1}`)}</span>
          <span class="mono" style="font-size:0.74rem;color:var(--ink-muted);">${d.text.length} chars</span>
        </div>
        <p class="ctc-gen-body">${esc(d.text)}</p>
        <div class="ctc-gen-actions">
          <button type="button" class="btn btn-outline btn-sm" data-gen-copy="${idx}">Copy</button>
          <button type="button" class="btn btn-primary btn-sm" data-gen-send="${idx}">${sendLabel}</button>
        </div>
      </div>
    `).join("")}</div>`;

    st.outputEl.querySelectorAll("[data-gen-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = drafts[Number(btn.dataset.genCopy)];
        if (d) copyOnly(d.text, btn);
      });
    });
    st.outputEl.querySelectorAll("[data-gen-send]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = drafts[Number(btn.dataset.genSend)];
        if (d) copyAndSendToSecondary(st, d.text, btn);
      });
    });
  }

  async function runGenerate(vertical) {
    const st = stateByVertical[vertical];
    if (!st || st.isRunning) return;

    const promptText = (st.primaryTa?.value || "").trim();
    st.outputEl.classList.remove("hidden");

    if (!promptText) {
      st.outputEl.innerHTML = `<div class="ctc-gen-status is-err">Enter a prompt above before generating copy.</div>`;
      st.primaryTa?.focus();
      return;
    }

    const modeSel = document.getElementById("waOptBMode");
    const formatMode = modeSel && modeSel.value !== "carousel"
      ? (modeSel.options[modeSel.selectedIndex]?.textContent?.trim() || modeSel.value)
      : "Standard";

    st.isRunning = true;
    st.runBtn.disabled = true;
    st.runBtn.textContent = "Generating…";
    st.outputEl.innerHTML = `<div class="ctc-gen-status">Gemma 4 generating 4 fresh ${esc(vertical)} drafts from your prompt…</div>`;

    try {
      const resp = await fetch(`${getWorkerBase()}/optionb/generate-vertical`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vertical,
          prompt: promptText,
          formatMode,
          contextMeta: collectContextMeta(st.section, st.primaryTa, st.secondaryTa),
          draftCount: 4
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !Array.isArray(data.drafts)) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
      renderDrafts(st, data.drafts);
    } catch (err) {
      st.outputEl.innerHTML = `<div class="ctc-gen-status is-err">Generation failed: ${esc(err?.message || err)}</div>`;
    } finally {
      st.isRunning = false;
      st.runBtn.disabled = false;
      st.runBtn.textContent = "Generate 4 Drafts";
    }
  }

  function wireVertical({ key: vertical, sectionId }) {
    const section = document.getElementById(sectionId);
    if (!section || section.querySelector(`[data-ctc-mode-bar="${vertical}"]`)) return;

    const textareas = [...section.querySelectorAll("textarea")].filter(
      (ta) => !ta.closest(".ctc-car-output, .ctc-gen-out, .ctc-secondary-fallback")
    );
    const primaryTa = textareas[0];
    if (!primaryTa) return;
    let secondaryTa = textareas[1] || null;

    const origPlaceholder = primaryTa.placeholder || "";
    const primaryLabel = primaryTa.id ? section.querySelector(`label[for="${CSS.escape(primaryTa.id)}"]`) : null;
    const origLabelText = primaryLabel ? primaryLabel.textContent : "";

    const modeBar = document.createElement("div");
    modeBar.className = "ctc-mode-bar";
    modeBar.dataset.ctcModeBar = vertical;
    modeBar.innerHTML = `
      <div class="ctc-mode-pill" role="group" aria-label="${vertical} input mode">
        <button type="button" data-mode="rewrite" class="is-active" aria-pressed="true">Rewrite</button>
        <button type="button" data-mode="generate" aria-pressed="false">Generate</button>
      </div>
      <button type="button" class="btn btn-primary btn-sm ctc-gen-run-btn hidden" data-ctc-gen-run>Generate 4 Drafts</button>
      <span class="ctc-mode-hint" data-mode-hint>Rewrite mode: paste draft copy to refine.</span>
    `;

    const insertTarget = primaryLabel && primaryLabel.parentNode === primaryTa.parentNode ? primaryLabel : primaryTa;
    insertTarget.insertAdjacentElement("beforebegin", modeBar);

    const rewriteBtn = modeBar.querySelector('[data-mode="rewrite"]');
    const generateBtn = modeBar.querySelector('[data-mode="generate"]');
    const runBtn = modeBar.querySelector('[data-ctc-gen-run]');
    const hintEl = modeBar.querySelector('[data-mode-hint]');

    const outputEl = document.createElement("div");
    outputEl.id = `ctc-gen-out-${vertical}`;
    outputEl.className = "ctc-gen-out hidden";
    primaryTa.insertAdjacentElement("afterend", outputEl);

    let secondaryWrap = null;
    if (!secondaryTa) {
      secondaryWrap = document.createElement("div");
      secondaryWrap.className = "ctc-secondary-fallback hidden";
      secondaryWrap.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
          <label class="fl" for="ctc-sec-${vertical}" style="margin:0;">${vertical === "medicine" ? "Generated Copy & Readability Box" : "Secondary Working Box"}</label>
          <button type="button" class="btn btn-outline btn-sm" data-sec-copy>Copy</button>
        </div>
        <textarea id="ctc-sec-${vertical}" class="editorial-box" rows="5" placeholder="Click 'Copy & Send to Secondary Box' on any generated draft to review and edit here..."></textarea>
      `;
      outputEl.insertAdjacentElement("afterend", secondaryWrap);
      secondaryTa = secondaryWrap.querySelector("textarea");
      secondaryWrap.querySelector("[data-sec-copy]")?.addEventListener("click", (e) => copyOnly(secondaryTa.value || "", e.currentTarget));
    }

    let readabilityBar = null;
    if (vertical === "medicine" && secondaryTa) {
      readabilityBar = document.createElement("div");
      readabilityBar.className = "ctc-med-readability-bar hidden";
      secondaryTa.insertAdjacentElement("afterend", readabilityBar);
      secondaryTa.addEventListener("input", () => updateMedicineReadability(st));
    }

    const promptReadabilityNodes = vertical === "medicine"
      ? [...section.querySelectorAll("[id*='readability' i], [class*='readability' i], [id*='flesch' i], [class*='flesch' i], [id*='grade' i], [data-readability]")].filter(
          (el) => !el.closest(".ctc-med-readability-bar, .ctc-secondary-fallback, .ctc-gen-out")
        )
      : [];

    const st = {
      vertical,
      section,
      mode: "rewrite",
      isRunning: false,
      primaryTa,
      secondaryTa,
      secondaryWrap,
      readabilityBar,
      promptReadabilityNodes,
      outputEl,
      runBtn
    };
    stateByVertical[vertical] = st;

    if (vertical === "medicine") {
      primaryTa.addEventListener("input", (e) => {
        if (st.mode === "generate") e.stopImmediatePropagation();
      }, true);
    }

    function applyMode(nextMode) {
      st.mode = nextMode;
      const isGen = nextMode === "generate";
      rewriteBtn.classList.toggle("is-active", !isGen);
      rewriteBtn.setAttribute("aria-pressed", String(!isGen));
      generateBtn.classList.toggle("is-active", isGen);
      generateBtn.setAttribute("aria-pressed", String(isGen));
      runBtn.classList.toggle("hidden", !isGen);

      if (isGen) {
        primaryTa.placeholder = PROMPT_PLACEHOLDERS[vertical] || "Enter your prompt...";
        if (primaryLabel) primaryLabel.textContent = `${vertical[0].toUpperCase() + vertical.slice(1)} Prompt (Generate Mode)`;
        hintEl.textContent = vertical === "medicine"
          ? "Generate mode: prompt box only (readability scores generated copy in the secondary box)."
          : "Generate mode: enter a prompt to generate fresh copy.";
        if (vertical === "medicine") {
          st.promptReadabilityNodes.forEach((n) => n.classList.add("ctc-prompt-readability-muted"));
          if (st.readabilityBar) {
            st.readabilityBar.classList.remove("hidden");
            updateMedicineReadability(st);
          }
        }
      } else {
        primaryTa.placeholder = origPlaceholder;
        if (primaryLabel) primaryLabel.textContent = origLabelText;
        hintEl.textContent = "Rewrite mode: paste draft copy to refine.";
        outputEl.classList.add("hidden");
        if (st.secondaryWrap) st.secondaryWrap.classList.add("hidden");
        if (vertical === "medicine") {
          st.promptReadabilityNodes.forEach((n) => n.classList.remove("ctc-prompt-readability-muted"));
          if (st.readabilityBar) st.readabilityBar.classList.add("hidden");
          primaryTa.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    }

    rewriteBtn.addEventListener("click", () => applyMode("rewrite"));
    generateBtn.addEventListener("click", () => applyMode("generate"));
    runBtn.addEventListener("click", () => runGenerate(vertical));
  }

  function init() {
    injectStyles();
    VERTICALS.forEach((cfg) => {
      try { wireVertical(cfg); } catch (err) { console.warn(`[generate-mode.js] ${cfg.key}:`, err); }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
