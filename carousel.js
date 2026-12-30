/* carousel.js — Adds Carousel into #waOptBMode, places Slides / Hook: / Text: inputs
   right after #waOptBSeedBtn + #waOptBDraftSelect, and unlocks #waOptBSeedBtn in Carousel mode */
(() => {
  if (window.__ctcCarouselV3Mounted) return;
  window.__ctcCarouselV3Mounted = true;

  const DEFAULT_WORKER = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const TAB_MAP = [
    { id: "tab-finance", vertical: "finance" },
    { id: "tab-medical", vertical: "medicine" },
    { id: "tab-fashion", vertical: "fashion" }
  ];

  let wired = false;
  let isRunning = false;
  let origBtnText = "Generate 4 Drafts";
  let origBtnTitle = "";
  let origStatusText = "";
  let seedWasDisabled = true;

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

  function injectStyles() {
    if (document.getElementById("ctc-carousel-styles")) return;
    const style = document.createElement("style");
    style.id = "ctc-carousel-styles";
    style.textContent = `
      .ctc-car-controls {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin-left: 0.45rem;
        padding: 0.3rem 0.6rem;
        border: 1px solid var(--border, rgba(128,128,160,0.35));
        border-radius: 8px;
        background: var(--surface-2, rgba(128,128,160,0.08));
      }
      .ctc-car-controls.hidden { display: none !important; }
      .ctc-car-field {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--ink-muted, #6b7280);
        margin: 0;
      }
      .ctc-car-field input {
        width: 68px;
        padding: 0.25rem 0.42rem;
        border-radius: 6px;
        border: 1px solid var(--border, rgba(128,128,160,0.38));
        background: var(--surface, transparent);
        color: var(--ink, inherit);
        font-size: 0.82rem;
        font-family: inherit;
      }
      .ctc-car-split {
        font-size: 0.74rem;
        color: var(--ink-muted, #6b7280);
        white-space: nowrap;
      }
      .ctc-car-output {
        margin-top: 0.9rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .ctc-car-output.hidden { display: none !important; }
      .ctc-car-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.6rem;
      }
      .ctc-car-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
        gap: 0.85rem;
      }
      .ctc-car-card {
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
        padding: 0.9rem 1rem;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        border-radius: 10px;
        background: var(--surface, rgba(128,128,160,0.04));
      }
      .ctc-car-card.is-hook {
        border-color: var(--accent, #6366f1);
      }
      .ctc-car-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4rem;
      }
      .ctc-car-headline {
        margin: 0;
        font-size: 0.95rem;
        font-weight: 700;
        line-height: 1.35;
        color: var(--ink, inherit);
      }
      .ctc-car-body {
        margin: 0;
        font-size: 0.9rem;
        line-height: 1.5;
        white-space: pre-wrap;
        color: var(--ink, inherit);
      }
      .ctc-car-foot {
        margin-top: auto;
        padding-top: 0.4rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
      }
      .ctc-car-status {
        font-size: 0.84rem;
        padding: 0.55rem 0.75rem;
        border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        background: var(--surface-2, rgba(128,128,160,0.06));
      }
      .ctc-car-status.is-err {
        border-color: #ef4444;
        color: #ef4444;
      }
    `;
    document.head.appendChild(style);
  }

  function getActiveTabInfo() {
    for (const entry of TAB_MAP) {
      const el = document.getElementById(entry.id);
      if (el && !el.classList.contains("hidden") && el.offsetParent !== null) {
        return { section: el, vertical: entry.vertical };
      }
    }
    for (const entry of TAB_MAP) {
      const el = document.getElementById(entry.id);
      if (el && !el.classList.contains("hidden")) {
        return { section: el, vertical: entry.vertical };
      }
    }
    return null;
  }

  function collectBriefSummary(section) {
    const lines = [];
    const fields = section.querySelectorAll("textarea, input[type='text'], input[type='search'], select");
    fields.forEach((el) => {
      if (el.id === "waOptBMode" || el.id === "waOptBDraftSelect") return;
      if (el.closest(".ctc-car-controls, .ctc-car-output, .ctc-gen-out, .ctc-secondary-fallback")) return;
      if (el.offsetParent === null) return;
      const val = (el.value || "").trim();
      if (!val) return;
      let label = "";
      if (el.id) {
        const lbl = section.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) label = lbl.textContent.trim();
      }
      if (!label) label = el.getAttribute("aria-label") || el.placeholder || el.name || el.id || "Context";
      lines.push(`${label.replace(/\s+/g, " ").slice(0, 60)}: ${val}`);
    });
    return lines.join("\n");
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = prev; }, 1200);
    } catch (_) {}
  }

  function buildMarkdown(data) {
    const hook = data.hook || {};
    const out = [
      `# ${data.vertical.toUpperCase()} Carousel (${data.totalSlides} Slides)`,
      ``,
      `## Slide 1 — Hook (${hook.chars ?? (hook.text || "").length}/${data.hookChars} chars)`,
      hook.text || "",
      ``
    ];
    for (const s of data.slides || []) {
      out.push(`## Slide ${s.slideNumber} (${s.chars}/${s.limit} chars)`);
      if (s.headline) out.push(`**${s.headline}**`);
      if (s.body) out.push(s.body);
      out.push(``);
    }
    return out.join("\n");
  }

  function renderCarouselResult(outputEl, data) {
    const hook = data.hook || {};
    const hookText = hook.text || "";
    const hookChars = hook.chars ?? hookText.length;
    const hookLimit = hook.limit ?? data.hookChars;
    const hookOk = hook.withinLimit ?? (hookChars <= hookLimit);
    const hookColor = hookOk ? "var(--ok, #16a34a)" : "#d97706";
    const slides = data.slides || [];

    const hookCard = `
      <div class="ctc-car-card is-hook">
        <div class="ctc-car-head">
          <span class="badge badge-rec">Slide 1 · Hook</span>
          <span class="mono" style="font-size:0.75rem;color:${hookColor};">${hookChars} / ${hookLimit}</span>
        </div>
        <p class="ctc-car-body">${esc(hookText)}</p>
        <div class="ctc-car-foot">
          <span class="mono" style="font-size:0.72rem;color:var(--ink-muted);">${hookOk ? "Within cap" : "Slightly over cap"}</span>
          <button type="button" class="btn btn-outline btn-sm" data-car-copy-hook>Copy</button>
        </div>
      </div>
    `;

    const textCards = slides.map((s, idx) => {
      const badgeColor = s.withinLimit ? "var(--ok, #16a34a)" : "#d97706";
      return `
        <div class="ctc-car-card">
          <div class="ctc-car-head">
            <span class="badge">Slide ${s.slideNumber}</span>
            <span class="mono" style="font-size:0.75rem;color:${badgeColor};">${s.chars} / ${s.limit}</span>
          </div>
          ${s.headline ? `<h4 class="ctc-car-headline">${esc(s.headline)}</h4>` : ""}
          <p class="ctc-car-body">${esc(s.body)}</p>
          <div class="ctc-car-foot">
            <span class="mono" style="font-size:0.72rem;color:var(--ink-muted);">${s.withinLimit ? "Within cap" : "Slightly over cap"}</span>
            <button type="button" class="btn btn-outline btn-sm" data-car-copy-slide="${idx}">Copy</button>
          </div>
        </div>
      `;
    }).join("");

    outputEl.innerHTML = `
      <div class="ctc-car-toolbar">
        <div class="mono" style="font-size:0.8rem;color:var(--ink-muted);">
          Generated <strong>${data.totalSlides} slides</strong> (1 Hook max ${data.hookChars} chars + ${slides.length} Text slides max ${data.textChars} chars)
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" data-car-copy-all>Copy Full Carousel</button>
          <button type="button" class="btn btn-outline btn-sm" data-car-export-md>Export .md</button>
        </div>
      </div>
      <div class="ctc-car-grid">${hookCard}${textCards}</div>
    `;

    outputEl.querySelector("[data-car-copy-hook]")?.addEventListener("click", (e) => copyText(hookText, e.currentTarget));
    outputEl.querySelectorAll("[data-car-copy-slide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = slides[Number(btn.dataset.carCopySlide)];
        if (!s) return;
        copyText(s.headline ? `${s.headline}\n${s.body}` : s.body, btn);
      });
    });
    outputEl.querySelector("[data-car-copy-all]")?.addEventListener("click", (e) => copyText(buildMarkdown(data), e.currentTarget));
    outputEl.querySelector("[data-car-export-md]")?.addEventListener("click", () => {
      const blob = new Blob([buildMarkdown(data)], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${data.vertical}_carousel_${data.totalSlides}slides.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function wireOptionBBar() {
    if (wired) return true;
    const modeSelect = document.getElementById("waOptBMode");
    const seedBtn = document.getElementById("waOptBSeedBtn");
    const draftSelect = document.getElementById("waOptBDraftSelect");
    const statusEl = document.getElementById("waOptBStatus");
    if (!modeSelect || !seedBtn) return false;

    wired = true;
    origBtnText = seedBtn.textContent || "Generate 4 Drafts";
    origBtnTitle = seedBtn.title || "";
    origStatusText = statusEl ? statusEl.textContent : "";
    seedWasDisabled = seedBtn.disabled;

    // 1. Add Carousel option inside #waOptBMode dropdown
    if (![...modeSelect.options].some((o) => o.value === "carousel")) {
      const opt = document.createElement("option");
      opt.value = "carousel";
      opt.textContent = "Carousel";
      modeSelect.appendChild(opt);
    }

    // 2. Mount blank Slides / Hook: / Text: inputs right after #waOptBDraftSelect (next to Generate 4 Drafts + dropdown)
    const controls = document.createElement("div");
    controls.id = "ctc-car-controls";
    controls.className = "ctc-car-controls hidden";
    controls.innerHTML = `
      <label class="ctc-car-field">
        <span>Slides:</span>
        <input type="number" min="2" placeholder="e.g. 4" data-car-slides aria-label="Total slides">
      </label>
      <label class="ctc-car-field">
        <span>Hook:</span>
        <input type="number" min="10" placeholder="chars" data-car-hook-chars aria-label="Hook character count">
      </label>
      <label class="ctc-car-field">
        <span>Text:</span>
        <input type="number" min="20" placeholder="chars" data-car-text-chars aria-label="Text slide character count">
      </label>
      <span class="ctc-car-split" data-car-split></span>
    `;
    (draftSelect || seedBtn).insertAdjacentElement("afterend", controls);

    const slidesInput = controls.querySelector("[data-car-slides]");
    const hookCharsInput = controls.querySelector("[data-car-hook-chars]");
    const textCharsInput = controls.querySelector("[data-car-text-chars]");
    const splitEl = controls.querySelector("[data-car-split]");

    slidesInput.addEventListener("input", () => {
      const n = Math.floor(Number(slidesInput.value));
      splitEl.textContent = Number.isFinite(n) && n >= 2 ? `1 hook + ${n - 1} text` : "";
    });

    // 3. Output container right below the Option B bar
    const outputEl = document.createElement("div");
    outputEl.id = "ctc-carousel-out";
    outputEl.className = "ctc-car-output hidden";
    const barHost = modeSelect.closest(".wa-optb-bar, .wa-optb-wrap, .wa-optb-row, .wa-optb") || modeSelect.parentElement;
    barHost.insertAdjacentElement("afterend", outputEl);

    function syncCarouselState() {
      const isCar = modeSelect.value === "carousel";
      controls.classList.toggle("hidden", !isCar);
      if (isCar) {
        if (!isRunning) seedBtn.disabled = false;
        seedBtn.textContent = isRunning ? "Generating Carousel…" : "Generate Carousel";
        seedBtn.title = "Generate carousel slides with your Slide, Hook, and Text limits";
        if (statusEl && !isRunning) {
          statusEl.textContent = "Carousel mode · Enter Slides, Hook chars, and Text chars, then click Generate Carousel";
        }
      } else {
        outputEl.classList.add("hidden");
        seedBtn.textContent = origBtnText;
        seedBtn.title = origBtnTitle;
        seedBtn.disabled = seedWasDisabled;
        if (statusEl) statusEl.textContent = origStatusText;
      }
    }

    // Prevent native Option B script from re-disabling #waOptBSeedBtn while Carousel mode is active
    const btnObs = new MutationObserver(() => {
      if (modeSelect.value === "carousel") {
        if (!isRunning && seedBtn.disabled) seedBtn.disabled = false;
      } else {
        seedWasDisabled = seedBtn.disabled;
      }
    });
    btnObs.observe(seedBtn, { attributes: true, attributeFilter: ["disabled"] });

    modeSelect.addEventListener("change", syncCarouselState);
    syncCarouselState();

    // Capture-phase click intercept ONLY when Carousel is selected in #waOptBMode
    seedBtn.addEventListener("click", async (e) => {
      if (modeSelect.value !== "carousel") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isRunning) return;

      const activeTab = getActiveTabInfo();
      outputEl.classList.remove("hidden");

      if (!activeTab) {
        outputEl.innerHTML = `<div class="ctc-car-status is-err">Switch to Finance, Medicine, or Fashion to generate a carousel.</div>`;
        return;
      }

      const totalSlides = Math.floor(Number(slidesInput.value));
      const hookChars = Math.floor(Number(hookCharsInput.value));
      const textChars = Math.floor(Number(textCharsInput.value));

      if (!Number.isFinite(totalSlides) || totalSlides < 2) {
        outputEl.innerHTML = `<div class="ctc-car-status is-err">Enter <strong>Slides</strong> (2 or more) before generating.</div>`;
        slidesInput.focus();
        return;
      }
      if (!Number.isFinite(hookChars) || hookChars < 10) {
        outputEl.innerHTML = `<div class="ctc-car-status is-err">Enter a character count for <strong>Hook:</strong> (at least 10).</div>`;
        hookCharsInput.focus();
        return;
      }
      if (!Number.isFinite(textChars) || textChars < 20) {
        outputEl.innerHTML = `<div class="ctc-car-status is-err">Enter a character count for <strong>Text:</strong> (at least 20).</div>`;
        textCharsInput.focus();
        return;
      }

      const briefSummary = collectBriefSummary(activeTab.section);
      if (!briefSummary) {
        outputEl.innerHTML = `<div class="ctc-car-status is-err">Enter your prompt, topic, or copy in the ${esc(activeTab.vertical)} box first.</div>`;
        return;
      }

      isRunning = true;
      seedBtn.disabled = true;
      seedBtn.textContent = "Generating Carousel…";
      if (statusEl) statusEl.textContent = `Generating ${totalSlides} slides (1 hook + ${totalSlides - 1} text)…`;
      outputEl.innerHTML = `<div class="ctc-car-status">Gemma 4 generating <strong>1 Hook slide</strong> (max ${hookChars} chars) + <strong>${totalSlides - 1} Text slides</strong> (max ${textChars} chars each)…</div>`;

      try {
        const resp = await fetch(`${getWorkerBase()}/optionb/carousel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vertical: activeTab.vertical,
            totalSlides,
            hookChars,
            textChars,
            briefSummary
          })
        });
        const data = await resp.json();
        if (!resp.ok || !data?.ok) {
          throw new Error(data?.error || `HTTP ${resp.status}`);
        }
        renderCarouselResult(outputEl, data);
        if (statusEl) statusEl.textContent = `Carousel ready · ${data.totalSlides} slides generated`;
      } catch (err) {
        outputEl.innerHTML = `<div class="ctc-car-status is-err">Carousel generation failed: ${esc(err?.message || err)}</div>`;
        if (statusEl) statusEl.textContent = "Carousel generation failed";
      } finally {
        isRunning = false;
        if (modeSelect.value === "carousel") {
          seedBtn.disabled = false;
          seedBtn.textContent = "Generate Carousel";
        }
      }
    }, true);

    return true;
  }

  function init() {
    injectStyles();
    if (!wireOptionBBar()) {
      const obs = new MutationObserver(() => {
        if (wireOptionBBar()) obs.disconnect();
      });
      obs.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
