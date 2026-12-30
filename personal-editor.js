/* personal-editor.js — Unified Personal Editor (Long-Form + Flavour + Word Count, 7 Hooks, Carousel),
   Post-Generation RSS Stat Recommendations + Custom Stat Incorporator,
   Auto-Detecting Dynamic Industry Dropdown (Personal Editor, Branding, Captions),
   and Global Live-Text Copy to Clipboard Fix */
(() => {
  if (window.__ctcPersonalEditorV1) return;
  window.__ctcPersonalEditorV1 = true;

  const DEFAULT_WORKER = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const STORAGE_BRAND_NICHE = "ctc_dynamic_brand_niche";
  const STORAGE_CAP_NICHE = "ctc_dynamic_cap_niche";

  const MASTER_INDUSTRIES = [
    "Finance & Investing",
    "Personal Finance & Wealth",
    "Fintech & Banking",
    "Insurance & Risk",
    "Accounting & Tax",
    "Venture Capital & Startups",
    "Medicine & Healthcare",
    "Mental Health & Wellness",
    "Fitness & Nutrition",
    "Pharma & Biotech",
    "Veterinary & Pet Care",
    "Legal & Compliance",
    "Academic & Research",
    "Education & EdTech",
    "Fashion & Apparel",
    "Luxury & Jewelry",
    "Skincare & Beauty",
    "Specialty Coffee & Cafes",
    "Food & Beverage",
    "Restaurants & Hospitality",
    "D2C & E-Commerce",
    "Retail & Consumer Goods",
    "B2B SaaS & Software",
    "AI & Data Science",
    "Cybersecurity & Privacy",
    "Developer Tools & Cloud",
    "Consumer Tech & Hardware",
    "Real Estate & PropTech",
    "Architecture & Interior Design",
    "Travel & Tourism",
    "Automotive & EVs",
    "Aviation & Mobility",
    "Logistics & Supply Chain",
    "Manufacturing & Industrial",
    "Energy & CleanTech",
    "Sustainability & Climate",
    "Agriculture & Agritech",
    "Media & Publishing",
    "Marketing & Advertising",
    "Design & Creative Studios",
    "Photography & Film",
    "Music & Audio",
    "Gaming & Esports",
    "Sports & Athletics",
    "HR, Payroll & Recruiting",
    "Consulting & Advisory",
    "Non-Profit & Social Impact",
    "Government & Public Policy",
    "Weddings & Events",
    "Parenting & Family",
    "Home & Garden",
    "Personal Branding & Creators"
  ];

  const FLAVOUR_GROUPS = [
    {
      label: "Editorial & Publications",
      items: [
        "Editorial Article",
        "Newsletter",
        "Whitepaper",
        "Blog Post",
        "Thought Leadership Essay",
        "Opinion / Op-Ed",
        "Analytical Deep-Dive",
        "Research Brief / Report",
        "Case Study",
        "Explainer / How-To Guide",
        "Listicle / Breakdown",
        "Substack Essay"
      ]
    },
    {
      label: "Email & Lifecycle",
      items: [
        "Engagement Email",
        "Welcome / Onboarding Email",
        "Cold Outreach Email",
        "Re-engagement / Win-Back Email",
        "Product Launch Email",
        "Nurture Sequence Email",
        "Event Invite Email",
        "Founder Update Email"
      ]
    },
    {
      label: "Social & Community",
      items: [
        "LinkedIn Long-Form Post",
        "X / Twitter Thread",
        "Community / WhatsApp Broadcast",
        "Reddit / Forum Post"
      ]
    },
    {
      label: "Brand, PR & Strategy",
      items: [
        "Press Release",
        "Executive Memo",
        "Founder Letter",
        "Brand Manifesto",
        "Landing Page Copy",
        "Pitch Narrative",
        "FAQ / Knowledge Base Article"
      ]
    },
    {
      label: "Scripts & Spoken",
      items: [
        "Video / YouTube Script",
        "Podcast Episode Outline",
        "Keynote / Speech Script"
      ]
    }
  ];

  const VARIATION_ANGLES = [
    { label: "Draft 2 · Contrarian", directive: "Open with a sharp contrarian or myth-busting insight and build a clean logical proof." },
    { label: "Draft 3 · Story / Scenario", directive: "Anchor the opening in a relatable real-world scenario before landing the core takeaway." },
    { label: "Draft 4 · Principle Breakdown", directive: "Frame the piece around one crisp foundational principle unpacked with concrete clarity." },
    { label: "Draft 5 · Direct Playbook", directive: "Lead with a direct practical hook and deliver concrete, immediately usable takeaways." }
  ];

  const state = {
    inputMode: "rewrite", // "rewrite" | "generate"
    isRunning: false,
    editHistory: [],
    recommendedStats: [],
    stagedRssStat: null,
    feedFreshness: "",
    lastSpec: null,
    draftsByFormat: {
      long: { list: [], idx: 0 },
      hooks: { list: [], idx: 0 },
      carousel: { list: [], idx: 0 }
    }
  };

  let modeSelect, seedBtn, draftSelect, statusEl;
  let longControls, flavourSel, wordCountInput;
  let carControls, slidesInput, hookCharsInput, textCharsInput, splitEl;
  let peIndustrySel, peIndustryBadge, peInputWords, peOutputWords;
  let peTextarea, peOutputBox, peRunBtn, peCarDeck, peEditBar, peEditInput, peEditBtn, peUndoBtn, peEditStatus;
  let peStatsPanel, peStatsList, peStatsFresh, peCustomStatInput, peCustomStatBtn, peStatsStatus;

  function getWorkerBase() {
    const cands = [
      window.WORKER_BASE,
      window.CTC_WORKER_BASE,
      window.API_BASE,
      document.querySelector("[data-worker-base]")?.getAttribute("data-worker-base")
    ];
    for (const c of cands) {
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

  function countWords(text) {
    const m = String(text || "").trim().match(/\S+/g);
    return m ? m.length : 0;
  }

  function getActiveFormat() {
    const v = String(modeSelect?.value || "long").toLowerCase();
    if (v === "carousel") return "carousel";
    if (v === "hooks" || /hook/i.test(v)) return "hooks";
    return "long";
  }

  function readLiveText(el) {
    if (!el) return { text: "", isEmpty: true };
    const isField = el.tagName === "TEXTAREA" || el.tagName === "INPUT";
    const raw = isField ? (el.value || "") : (el.innerText || el.textContent || "");
    const trimmed = raw.replace(/\r\n/g, "\n").trim();
    const placeholder = (el.getAttribute("data-placeholder") || "").replace(/\r\n/g, "\n").trim();
    const isEmpty = !trimmed || (placeholder ? trimmed === placeholder : el.classList.contains("empty"));
    return { text: isEmpty ? "" : trimmed, isEmpty };
  }

  function setOutputBox(text) {
    if (!peOutputBox) return;
    if (peOutputBox.tagName === "TEXTAREA" || peOutputBox.tagName === "INPUT") {
      peOutputBox.value = text;
      peOutputBox.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      peOutputBox.classList.remove("empty");
      peOutputBox.style.whiteSpace = "pre-wrap";
      peOutputBox.textContent = text;
    }
    updateWordCounters();
  }

  function updateWordCounters() {
    if (peInputWords && peTextarea) {
      const n = countWords(peTextarea.value);
      peInputWords.textContent = `${n} ${n === 1 ? "word" : "words"}`;
    }
    if (peOutputWords && peOutputBox) {
      const { text, isEmpty } = readLiveText(peOutputBox);
      if (isEmpty) {
        peOutputWords.textContent = "";
        return;
      }
      const n = countWords(text);
      const target = getActiveFormat() === "long" ? Math.floor(Number(wordCountInput?.value) || 0) : 0;
      peOutputWords.textContent = target >= 30 ? `${n} / ~${target} words` : `${n} ${n === 1 ? "word" : "words"}`;
    }
  }

  async function writeClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function flashBtn(btn, label) {
    if (!btn) return;
    if (!btn.dataset.ctcOrigLabel) btn.dataset.ctcOrigLabel = btn.textContent;
    btn.textContent = label;
    clearTimeout(btn.__ctcFlashTimer);
    btn.__ctcFlashTimer = setTimeout(() => {
      btn.textContent = btn.dataset.ctcOrigLabel || "Copy";
    }, 1300);
  }

  /* ==================== STYLES ==================== */
  function injectStyles() {
    if (document.getElementById("ctc-personal-editor-styles")) return;
    const style = document.createElement("style");
    style.id = "ctc-personal-editor-styles";
    style.textContent = `
      /* Collapse Medicine & Fashion tabs and retire legacy Finance-only chrome safely */
      .tab-btn[data-tab="medical"],
      .tab-btn[data-tab="fashion"],
      #tab-medical,
      #tab-fashion,
      #tab-finance #fin-status-strip,
      #tab-finance #fin-mismatch-box,
      #tab-finance #fin-boost-box,
      #tab-finance #fin-region-rec,
      #tab-finance #fin-stat-wrap,
      #tab-finance #fin-evidence-card,
      #tab-finance #audit-finance,
      #tab-finance .ctc-pe-retired {
        display: none !important;
      }

      /* Inline Option B controls (Long-Form Flavour/WordCount & Carousel) */
      .ctc-optb-inline {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin-left: 0.45rem;
        padding: 0.28rem 0.6rem;
        border: 1px solid var(--border, rgba(128,128,160,0.34));
        border-radius: 8px;
        background: var(--surface-2, rgba(128,128,160,0.08));
      }
      .ctc-optb-inline.hidden { display: none !important; }
      .ctc-inline-field {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--ink-muted, #6b7280);
        margin: 0;
      }
      .ctc-inline-field select {
        max-width: 215px;
        padding: 0.24rem 0.45rem;
        border-radius: 6px;
        border: 1px solid var(--border, rgba(128,128,160,0.38));
        background: var(--surface, transparent);
        color: var(--ink, inherit);
        font-size: 0.82rem;
        font-family: inherit;
      }
      .ctc-inline-field input[type="number"] {
        width: 72px;
        padding: 0.24rem 0.4rem;
        border-radius: 6px;
        border: 1px solid var(--border, rgba(128,128,160,0.38));
        background: var(--surface, transparent);
        color: var(--ink, inherit);
        font-size: 0.82rem;
        font-family: inherit;
      }
      .ctc-inline-split { font-size: 0.74rem; color: var(--ink-muted, #6b7280); white-space: nowrap; }

      /* Minimal Personal Editor top controls */
      .ctc-pe-topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 0.8rem;
        margin-bottom: 0.35rem;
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
        padding: 0.34rem 0.85rem;
        border-radius: 6px;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
      }
      .ctc-mode-pill button.is-active {
        background: var(--accent, #2e6f40);
        color: #ffffff;
      }
      .ctc-pe-ind-wrap {
        flex: 1 1 250px;
        max-width: 380px;
        display: flex;
        flex-direction: column;
        gap: 0.22rem;
      }
      .ctc-niche-meta-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4rem;
      }
      .ctc-niche-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        font-size: 0.72rem;
        font-weight: 600;
        color: var(--accent, #2e6f40);
      }
      .ctc-niche-pill.is-muted { color: var(--ink-muted, #6b7280); }
      .ctc-niche-reset {
        background: none;
        border: none;
        padding: 0;
        color: var(--accent, #2e6f40);
        font-size: 0.72rem;
        font-weight: 600;
        text-decoration: underline;
        cursor: pointer;
      }
      .ctc-wc-badge {
        font-size: 0.75rem;
        color: var(--ink-muted, #6b7280);
        font-family: var(--font-mono, monospace);
      }

      /* Carousel slide deck */
      .ctc-car-deck { margin-top: 0.75rem; display: flex; flex-direction: column; gap: 0.65rem; }
      .ctc-car-deck.hidden { display: none !important; }
      .ctc-car-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
      .ctc-car-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 0.7rem; }
      .ctc-car-card {
        display: flex; flex-direction: column; gap: 0.42rem; padding: 0.78rem 0.88rem;
        border: 1px solid var(--border, rgba(128,128,160,0.28)); border-radius: 10px;
        background: var(--surface, rgba(128,128,160,0.04));
      }
      .ctc-car-card.is-hook { border-color: var(--accent, #2e6f40); }
      .ctc-car-head { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; }
      .ctc-car-headline { margin: 0; font-size: 0.93rem; font-weight: 700; line-height: 1.35; }
      .ctc-car-body { margin: 0; font-size: 0.88rem; line-height: 1.48; white-space: pre-wrap; }
      .ctc-car-foot { margin-top: auto; padding-top: 0.3rem; display: flex; align-items: center; justify-content: space-between; gap: 0.45rem; }

      /* AI Edit bar & Post-Gen Stat Panel */
      .ctc-pe-panel {
        margin-top: 0.7rem;
        padding: 0.78rem 0.9rem;
        border: 1px solid var(--border, rgba(128,128,160,0.3));
        border-radius: 10px;
        background: var(--surface-2, rgba(128,128,160,0.05));
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
      }
      .ctc-pe-panel.hidden { display: none !important; }
      .ctc-pe-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
      .ctc-pe-input {
        flex: 1 1 260px;
        min-width: 200px;
        padding: 0.48rem 0.7rem;
        border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.38));
        background: var(--surface, #ffffff);
        color: var(--ink, inherit);
        font-size: 0.86rem;
        font-family: inherit;
      }
      .ctc-pe-status { font-size: 0.77rem; color: var(--ink-muted, #6b7280); }
      .ctc-pe-status.is-err { color: #ef4444; }

      .ctc-stat-card {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.55rem;
        padding: 0.55rem 0.7rem;
        border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.24));
        background: var(--surface, rgba(255,255,255,0.6));
      }
      .ctc-stat-copy { flex: 1 1 260px; min-width: 200px; }
      .ctc-stat-text { font-size: 0.84rem; font-weight: 600; line-height: 1.4; margin: 0 0 0.2rem 0; }
      .ctc-stat-meta { font-size: 0.74rem; color: var(--ink-muted, #6b7280); display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center; }
      .ctc-stat-meta a { color: var(--accent, #2e6f40); font-weight: 600; }
      .ctc-stat-card.is-staged { border-color: var(--accent, #2e6f40); background: rgba(46,111,64,0.08); }
    `;
    document.head.appendChild(style);
  }

  /* ==================== SHARED DYNAMIC INDUSTRY / NICHE ENGINE ==================== */
  function populateIndustrySelect(selectEl, { includeAuto = false } = {}) {
    if (!selectEl || selectEl.dataset.ctcIndPopulated) return;
    selectEl.dataset.ctcIndPopulated = "1";

    const existing = new Set([...selectEl.options].map((o) => o.value.trim().toLowerCase()));
    if (includeAuto && !existing.has("auto")) {
      const autoOpt = document.createElement("option");
      autoOpt.value = "Auto";
      autoOpt.textContent = "Auto (Detect from text)";
      selectEl.insertBefore(autoOpt, selectEl.firstChild);
      existing.add("auto");
    }

    const toAdd = MASTER_INDUSTRIES.filter((ind) => !existing.has(ind.toLowerCase()));
    if (toAdd.length) {
      const frag = document.createDocumentFragment();
      toAdd.forEach((ind) => {
        const o = document.createElement("option");
        o.value = ind;
        o.textContent = ind;
        frag.appendChild(o);
      });
      // Insert before "Other" if present
      const otherOpt = [...selectEl.options].find((o) => /^other$/i.test(o.value.trim()));
      if (otherOpt) selectEl.insertBefore(frag, otherOpt);
      else selectEl.appendChild(frag);
    }
  }

  function applyDetectedNicheToSelect(selectEl, niche, { badgeEl = null, storageKey = "", dispatchChange = false } = {}) {
    if (!selectEl || !niche) return;
    const clean = String(niche).trim();
    if (!clean || /^auto$/i.test(clean) || /^general$/i.test(clean)) return;

    const match = [...selectEl.options].find(
      (o) => o.value.trim().toLowerCase() === clean.toLowerCase() && !o.dataset.ctcDynamic
    );

    if (match) {
      selectEl.value = match.value;
    } else {
      let dynOpt = selectEl.querySelector('option[data-ctc-dynamic="1"]');
      if (!dynOpt) {
        dynOpt = document.createElement("option");
        dynOpt.dataset.ctcDynamic = "1";
        const autoOpt = selectEl.querySelector('option[value="Auto"]');
        if (autoOpt && autoOpt.nextSibling) selectEl.insertBefore(dynOpt, autoOpt.nextSibling);
        else selectEl.insertBefore(dynOpt, selectEl.firstChild);
      }
      dynOpt.value = clean;
      dynOpt.textContent = clean;
      selectEl.value = clean;
    }

    if (storageKey) {
      try { localStorage.setItem(storageKey, clean); } catch (_) {}
    }
    if (badgeEl) {
      badgeEl.classList.remove("is-muted");
      badgeEl.innerHTML = `Auto-filled: <strong>${esc(clean)}</strong>`;
    }
    if (dispatchChange) {
      selectEl.dataset.ctcProgrammaticChange = "1";
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      setTimeout(() => { delete selectEl.dataset.ctcProgrammaticChange; }, 20);
    }
  }

  function attachAutoNicheDetector({ selectEl, getTextEl, badgeEl, storageKey = "", dispatchChange = false, allowManualReset = true }) {
    if (!selectEl || selectEl.dataset.ctcAutoDetectWired) return;
    selectEl.dataset.ctcAutoDetectWired = "1";

    let manualLock = false;
    let debounceTimer = null;
    let lastCheckedText = "";
    let reqSeq = 0;

    selectEl.addEventListener("change", () => {
      if (selectEl.dataset.ctcProgrammaticChange) return;
      if (selectEl.value === "Auto") {
        manualLock = false;
        if (badgeEl) {
          badgeEl.classList.add("is-muted");
          badgeEl.textContent = "Auto-detects as you write";
        }
        triggerDetect(true);
      } else {
        manualLock = true;
        if (storageKey) {
          try { localStorage.setItem(storageKey, selectEl.value); } catch (_) {}
        }
        if (badgeEl) {
          badgeEl.classList.add("is-muted");
          badgeEl.innerHTML = allowManualReset
            ? `Manual · <button type="button" class="ctc-niche-reset" data-ctc-unlock>Auto-detect</button>`
            : "Selected manually";
          badgeEl.querySelector("[data-ctc-unlock]")?.addEventListener("click", () => {
            manualLock = false;
            lastCheckedText = "";
            if (selectEl.querySelector('option[value="Auto"]')) selectEl.value = "Auto";
            triggerDetect(true);
          });
        }
      }
    });

    async function runDetect(rawText) {
      const text = String(rawText || "").trim();
      if (text.length < 18 || manualLock) return;
      if (text === lastCheckedText) return;
      lastCheckedText = text;
      const mySeq = ++reqSeq;

      if (badgeEl) {
        badgeEl.classList.add("is-muted");
        badgeEl.textContent = "Detecting niche…";
      }

      try {
        const presets = [...selectEl.options]
          .filter((o) => o.value !== "Auto" && !o.dataset.ctcDynamic && !/^other$/i.test(o.value))
          .map((o) => o.value);

        const resp = await fetch(`${getWorkerBase()}/optionb/detect-niche`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, presets })
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        if (mySeq !== reqSeq || manualLock) return;
        if (data?.ok && data.niche) {
          applyDetectedNicheToSelect(selectEl, data.niche, { badgeEl, storageKey, dispatchChange });
        } else if (badgeEl) {
          badgeEl.textContent = "Auto-detects as you write";
        }
      } catch (_) {
        if (mySeq === reqSeq && badgeEl) {
          badgeEl.textContent = "Auto-detects on run";
        }
      }
    }

    function triggerDetect(immediate = false) {
      const el = typeof getTextEl === "function" ? getTextEl() : getTextEl;
      if (!el) return;
      const text = (el.value || "").trim();
      if (!text) {
        manualLock = false;
        lastCheckedText = "";
        if (badgeEl) {
          badgeEl.classList.add("is-muted");
          badgeEl.textContent = "Auto-detects as you write";
        }
        return;
      }
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => runDetect(text), immediate ? 50 : 850);
    }

    const bindInput = () => {
      const el = typeof getTextEl === "function" ? getTextEl() : getTextEl;
      if (!el || el.dataset.ctcNicheInputBound) return;
      el.dataset.ctcNicheInputBound = "1";
      el.addEventListener("input", () => triggerDetect(false));
      el.addEventListener("paste", () => setTimeout(() => triggerDetect(false), 60));
    };
    bindInput();

    return {
      isManualLocked: () => manualLock,
      applyFromServer: (niche) => {
        if (!manualLock && niche) {
          applyDetectedNicheToSelect(selectEl, niche, { badgeEl, storageKey, dispatchChange });
        }
      }
    };
  }

  /* ==================== WIRE BRANDING & CAPTIONS DYNAMIC DROPDOWNS ==================== */
  function wireBrandingAndCaptionsIndustry() {
    // 1. Branding (#brand-industry + #brand-idea)
    const brandSel = document.getElementById("brand-industry");
    const brandIdea = document.getElementById("brand-idea");
    if (brandSel && !brandSel.dataset.ctcDynamicUpgraded) {
      brandSel.dataset.ctcDynamicUpgraded = "1";
      populateIndustrySelect(brandSel, { includeAuto: false });

      // Restore previously auto-detected custom niche if saved
      try {
        const saved = localStorage.getItem(STORAGE_BRAND_NICHE);
        if (saved && saved.trim()) {
          applyDetectedNicheToSelect(brandSel, saved, { dispatchChange: false });
        }
      } catch (_) {}

      const lbl = document.querySelector('label[for="brand-industry"]');
      let badge = document.getElementById("ctc-brand-niche-badge");
      if (!badge) {
        badge = document.createElement("span");
        badge.id = "ctc-brand-niche-badge";
        badge.className = "ctc-niche-pill is-muted";
        badge.style.marginLeft = "0.5rem";
        badge.textContent = "Auto-detects from Brand Idea";
        if (lbl) lbl.appendChild(badge);
        else brandSel.insertAdjacentElement("beforebegin", badge);
      }

      attachAutoNicheDetector({
        selectEl: brandSel,
        getTextEl: () => brandIdea,
        badgeEl: badge,
        storageKey: STORAGE_BRAND_NICHE,
        dispatchChange: true
      });
    }

    // 2. Captions (#cap-industry + Captions textarea)
    const capSel = document.getElementById("cap-industry");
    const capTab = document.getElementById("tab-captions");
    if (capSel && capTab && !capSel.dataset.ctcDynamicUpgraded) {
      capSel.dataset.ctcDynamicUpgraded = "1";
      populateIndustrySelect(capSel, { includeAuto: false });

      try {
        const saved = localStorage.getItem(STORAGE_CAP_NICHE);
        if (saved && saved.trim()) {
          applyDetectedNicheToSelect(capSel, saved, { dispatchChange: false });
        }
      } catch (_) {}

      const lbl = document.querySelector('label[for="cap-industry"]');
      let badge = document.getElementById("ctc-cap-niche-badge");
      if (!badge) {
        badge = document.createElement("span");
        badge.id = "ctc-cap-niche-badge";
        badge.className = "ctc-niche-pill is-muted";
        badge.style.marginLeft = "0.5rem";
        badge.textContent = "Auto-detects from prompt";
        if (lbl) lbl.appendChild(badge);
        else capSel.insertAdjacentElement("beforebegin", badge);
      }

      const findCapPrompt = () =>
        document.getElementById("cap-prompt") ||
        document.getElementById("cap-idea") ||
        document.getElementById("cap-context") ||
        capTab.querySelector("textarea");

      attachAutoNicheDetector({
        selectEl: capSel,
        getTextEl: findCapPrompt,
        badgeEl: badge,
        storageKey: STORAGE_CAP_NICHE,
        dispatchChange: true
      });
    }
  }

  /* ==================== PERSONAL EDITOR UI & LOGIC ==================== */
  let peDetector = null;

  function buildCarouselMarkdown(data) {
    const hook = data.hook || {};
    const out = [
      `# ${data.detectedIndustry || "Personal Editor"} Carousel — ${data.label || "Draft"} (${data.totalSlides} Slides)`,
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

  function renderCarouselDeck(data) {
    if (!peCarDeck) return;
    if (!data || data.format !== "carousel" || !data.hook) {
      peCarDeck.classList.add("hidden");
      peCarDeck.innerHTML = "";
      return;
    }

    peCarDeck.classList.remove("hidden");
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

    const slideCards = slides.map((s, idx) => {
      const c = s.withinLimit ? "var(--ok, #16a34a)" : "#d97706";
      return `
        <div class="ctc-car-card">
          <div class="ctc-car-head">
            <span class="badge">Slide ${s.slideNumber}</span>
            <span class="mono" style="font-size:0.75rem;color:${c};">${s.chars} / ${s.limit}</span>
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

    peCarDeck.innerHTML = `
      <div class="ctc-car-toolbar">
        <div class="mono" style="font-size:0.78rem;color:var(--ink-muted);">
          <strong>${esc(data.label || "Draft 1")}</strong> · ${data.totalSlides} slides (1 Hook max ${data.hookChars} + ${slides.length} Text max ${data.textChars})
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-car-export-md>Export .md</button>
      </div>
      <div class="ctc-car-grid">${hookCard}${slideCards}</div>
    `;

    peCarDeck.querySelector("[data-car-copy-hook]")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      writeClipboard(hookText).then((ok) => flashBtn(btn, ok ? "Copied" : "Failed"));
    });
    peCarDeck.querySelectorAll("[data-car-copy-slide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = slides[Number(btn.dataset.carCopySlide)];
        if (!s) return;
        writeClipboard(s.headline ? `${s.headline}\n${s.body}` : s.body).then((ok) => flashBtn(btn, ok ? "Copied" : "Failed"));
      });
    });
    peCarDeck.querySelector("[data-car-export-md]")?.addEventListener("click", () => {
      const blob = new Blob([buildCarouselMarkdown(data)], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `carousel_${data.totalSlides}slides.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function stageRssStatIntoBox(picked, kind, cardEl) {
    if (!picked || !peCustomStatInput) return;
    const sourceLabel = [picked.source, picked.pubDate].filter(Boolean).join(", ");
    const statBody = String(picked.stat || picked.title || "").trim();
    const validUrl = /^https?:\/\//i.test(picked.url || "") ? picked.url.trim() : "";

    let boxValue = "";
    if (kind === "link" && validUrl) {
      boxValue = validUrl;
      state.stagedRssStat = { url: validUrl, source: sourceLabel, kind: "link" };
    } else {
      boxValue = sourceLabel ? `${statBody} (Source: ${sourceLabel})` : statBody;
      state.stagedRssStat = { url: validUrl, source: sourceLabel, kind: "stat" };
    }

    peCustomStatInput.value = boxValue;
    peCustomStatInput.focus();
    peCustomStatInput.scrollIntoView({ behavior: "smooth", block: "center" });

    if (peStatsList) {
      peStatsList.querySelectorAll(".ctc-stat-card").forEach((el) => el.classList.remove("is-staged"));
      if (cardEl) cardEl.classList.add("is-staged");
    }
    if (peStatsStatus) {
      peStatsStatus.classList.remove("is-err");
      peStatsStatus.textContent = 'Loaded into the box below — edit if needed, then click "Improve Copy with Stat" to update your copy.';
    }
  }

  function renderRecommendedStats(stats, freshness) {
    state.recommendedStats = Array.isArray(stats) ? stats : [];
    state.stagedRssStat = null;
    state.feedFreshness = freshness || "";
    if (!peStatsPanel || !peStatsList) return;

    peStatsPanel.classList.remove("hidden");
    if (peStatsFresh) {
      peStatsFresh.textContent = freshness || "Live RSS";
      peStatsFresh.classList.toggle("hidden", !freshness);
    }

    if (!state.recommendedStats.length) {
      peStatsList.innerHTML = `<div class="ctc-pe-status">No matching live RSS stats found for this topic yet—paste your own stat or link below to strengthen the copy.</div>`;
      return;
    }

    peStatsList.innerHTML = state.recommendedStats.map((st, idx) => `
      <div class="ctc-stat-card" data-ctc-stat-card="${idx}">
        <div class="ctc-stat-copy">
          <p class="ctc-stat-text">${esc(st.stat || st.title)}</p>
          <div class="ctc-stat-meta">
            <span>${esc(st.source || "Source")}</span>
            ${st.pubDate ? `<span class="mono">${esc(st.pubDate)}</span>` : ""}
            ${st.url ? `<a href="${esc(st.url)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : ""}
          </div>
        </div>
        <div style="display:flex;gap:0.35rem;flex-wrap:wrap;flex-shrink:0;">
          <button type="button" class="btn btn-outline btn-sm" data-ctc-feed-stat="${idx}">Use Stat</button>
          ${st.url ? `<button type="button" class="btn btn-outline btn-sm" data-ctc-feed-link="${idx}">Use Link</button>` : ""}
        </div>
      </div>
    `).join("");

    peStatsList.querySelectorAll("[data-ctc-feed-stat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.ctcFeedStat);
        const picked = state.recommendedStats[idx];
        const card = peStatsList.querySelector(`[data-ctc-stat-card="${idx}"]`);
        stageRssStatIntoBox(picked, "stat", card);
      });
    });

    peStatsList.querySelectorAll("[data-ctc-feed-link]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.ctcFeedLink);
        const picked = state.recommendedStats[idx];
        const card = peStatsList.querySelector(`[data-ctc-stat-card="${idx}"]`);
        stageRssStatIntoBox(picked, "link", card);
      });
    });
  }

  function displayDraft(draft) {
    if (!draft) return;
    setOutputBox(draft.copy || "");
    if (draft.format === "carousel") renderCarouselDeck(draft);
    else renderCarouselDeck(null);
    if (peEditBar) peEditBar.classList.remove("hidden");
    if (peStatsPanel) peStatsPanel.classList.remove("hidden");
  }

  function syncToolbarForFormat() {
    if (!modeSelect) return;
    const fmt = getActiveFormat();
    if (longControls) longControls.classList.toggle("hidden", fmt !== "long");
    if (carControls) carControls.classList.toggle("hidden", fmt !== "carousel");

    const bucket = state.draftsByFormat[fmt];
    const hasDraft = Boolean(bucket && bucket.list.length > 0);

    if (draftSelect) {
      if (hasDraft) {
        draftSelect.innerHTML = bucket.list
          .map((d, i) => `<option value="${i}">${esc(d.label || `Draft ${i + 1}`)}</option>`)
          .join("");
        draftSelect.value = String(bucket.idx);
        draftSelect.disabled = false;
      } else {
        draftSelect.innerHTML = `<option value="">Run Personal Editor first</option>`;
        draftSelect.disabled = true;
      }
    }

    if (seedBtn) {
      seedBtn.disabled = state.isRunning || !hasDraft;
      seedBtn.title = hasDraft
        ? `Generate 4 variations in ${fmt === "long" ? "Long-Form Editorial" : fmt === "hooks" ? "7 Hook Mode" : "Carousel"}`
        : "Run Personal Editor first to unlock 4 variations";
    }

    if (peCarDeck) {
      if (fmt === "carousel" && hasDraft && bucket.list[bucket.idx]?.hook) {
        renderCarouselDeck(bucket.list[bucket.idx]);
      } else {
        peCarDeck.classList.add("hidden");
      }
    }

    if (statusEl && !state.isRunning) {
      if (hasDraft) {
        statusEl.textContent = `${bucket.list.length} draft${bucket.list.length > 1 ? "s" : ""} ready · Switch in dropdown or click Generate 4 Drafts`;
      } else if (fmt === "long") {
        statusEl.textContent = `Long-Form Editorial · Pick a flavour & optional word count, then run`;
      } else if (fmt === "hooks") {
        statusEl.textContent = `7 Hook Mode · Generates or rewrites 7 distinct opening hooks`;
      } else {
        statusEl.textContent = `Carousel Mode · Enter Slides, Hook:, Text: character caps, then run`;
      }
    }
    updateWordCounters();
  }

  function validateCarouselSpecs() {
    const totalSlides = Math.floor(Number(slidesInput?.value));
    const hookChars = Math.floor(Number(hookCharsInput?.value));
    const textChars = Math.floor(Number(textCharsInput?.value));
    if (!Number.isFinite(totalSlides) || totalSlides < 2) {
      if (statusEl) statusEl.textContent = "Enter Slides (2 or more) next to the dropdown.";
      slidesInput?.focus();
      return null;
    }
    if (!Number.isFinite(hookChars) || hookChars < 10) {
      if (statusEl) statusEl.textContent = "Enter Hook character count (at least 10).";
      hookCharsInput?.focus();
      return null;
    }
    if (!Number.isFinite(textChars) || textChars < 20) {
      if (statusEl) statusEl.textContent = "Enter Text slide character count (at least 20).";
      textCharsInput?.focus();
      return null;
    }
    return { totalSlides, hookChars, textChars };
  }

  async function callEditorApi(payload) {
    const resp = await fetch(`${getWorkerBase()}/optionb/editor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      throw new Error(data?.error || `HTTP ${resp.status}`);
    }
    return data;
  }

  async function runPersonalEditor() {
    if (state.isRunning) return;
    const text = (peTextarea?.value || "").trim();
    if (!text) {
      if (statusEl) statusEl.textContent = "Enter draft copy or a prompt first.";
      peTextarea?.focus();
      return;
    }

    const fmt = getActiveFormat();
    let carSpec = null;
    if (fmt === "carousel") {
      carSpec = validateCarouselSpecs();
      if (!carSpec) return;
    }

    const industryVal = peIndustrySel?.value || "Auto";
    const flavour = flavourSel?.value || "Editorial Article";
    const wordCount = Math.floor(Number(wordCountInput?.value) || 0);

    const payload = {
      inputMode: state.inputMode,
      format: fmt,
      text,
      industry: industryVal,
      flavour: fmt === "long" ? flavour : undefined,
      wordCount: fmt === "long" && wordCount >= 30 ? wordCount : undefined,
      totalSlides: carSpec?.totalSlides,
      hookChars: carSpec?.hookChars,
      textChars: carSpec?.textChars
    };

    state.isRunning = true;
    const prevLabel = peRunBtn?.textContent || "Run Personal Editor";
    if (peRunBtn) {
      peRunBtn.disabled = true;
      peRunBtn.textContent = state.inputMode === "generate" ? "Generating…" : "Refining…";
    }
    if (seedBtn) seedBtn.disabled = true;
    if (statusEl) {
      statusEl.textContent = fmt === "long"
        ? `Writing ${flavour}${wordCount >= 30 ? ` (~${wordCount} words)` : ""} + pulling optional RSS stats…`
        : fmt === "hooks"
          ? "Writing 7 hooks + pulling optional RSS stats…"
          : `Building ${carSpec.totalSlides}-slide carousel + pulling optional RSS stats…`;
    }
    setOutputBox("Working…");

    try {
      const data = await callEditorApi(payload);
      data.label = fmt === "long"
        ? `Draft 1 · ${flavour}`
        : fmt === "hooks"
          ? "Draft 1 · 7 Hooks"
          : `Draft 1 · ${data.totalSlides} Slides`;

      if (data.detectedIndustry && peDetector) {
        peDetector.applyFromServer(data.detectedIndustry);
      }

      const bucket = state.draftsByFormat[fmt];
      bucket.list = [data];
      bucket.idx = 0;
      state.lastSpec = payload;
      state.editHistory = [];
      if (peUndoBtn) peUndoBtn.disabled = true;

      displayDraft(data);
      renderRecommendedStats(data.recommendedStats, data.feedFreshness);

      const badge = document.getElementById("fin-verdict-badge");
      if (badge) badge.textContent = data.detectedIndustry || "Ready";
      if (peEditStatus) {
        peEditStatus.classList.remove("is-err");
        peEditStatus.textContent = "Ready · Refine below with AI, incorporate a recommended stat, or click Generate 4 Drafts.";
      }
      if (peStatsStatus) {
        peStatsStatus.classList.remove("is-err");
        peStatsStatus.textContent = "Stats are NOT forced in—pick a recommendation or paste your own below to improve the copy.";
      }
    } catch (err) {
      setOutputBox(`Error: ${err?.message || err}`);
      if (statusEl) statusEl.textContent = `Error: ${err?.message || err}`;
    } finally {
      state.isRunning = false;
      if (peRunBtn) {
        peRunBtn.disabled = false;
        peRunBtn.textContent = prevLabel;
      }
      syncToolbarForFormat();
    }
  }

  async function runGenerate4Drafts() {
    if (state.isRunning) return;
    const fmt = getActiveFormat();
    const bucket = state.draftsByFormat[fmt];
    const baseSpec = state.lastSpec && state.lastSpec.format === fmt ? state.lastSpec : null;

    const text = (peTextarea?.value || "").trim() || baseSpec?.text || "";
    if (!text) return;

    let carSpec = null;
    if (fmt === "carousel") {
      carSpec = validateCarouselSpecs();
      if (!carSpec) return;
    }

    const industryVal = peIndustrySel?.value || baseSpec?.industry || "Auto";
    const flavour = flavourSel?.value || baseSpec?.flavour || "Editorial Article";
    const wordCount = Math.floor(Number(wordCountInput?.value) || baseSpec?.wordCount || 0);

    state.isRunning = true;
    const prevSeedText = seedBtn?.textContent || "Generate 4 Drafts";
    if (seedBtn) {
      seedBtn.disabled = true;
      seedBtn.textContent = "Generating 4 Drafts…";
    }
    if (peRunBtn) peRunBtn.disabled = true;
    if (statusEl) statusEl.textContent = "Generating 4 variations (batch 1 of 2)…";

    const results = [];
    try {
      for (let i = 0; i < VARIATION_ANGLES.length; i += 2) {
        const batch = VARIATION_ANGLES.slice(i, i + 2);
        if (statusEl) statusEl.textContent = `Generating 4 variations (batch ${i / 2 + 1} of 2)…`;
        const settled = await Promise.allSettled(
          batch.map((v) =>
            callEditorApi({
              inputMode: state.inputMode,
              format: fmt,
              text,
              industry: industryVal,
              flavour: fmt === "long" ? flavour : undefined,
              wordCount: fmt === "long" && wordCount >= 30 ? wordCount : undefined,
              totalSlides: carSpec?.totalSlides,
              hookChars: carSpec?.hookChars,
              textChars: carSpec?.textChars,
              variationAngle: v.directive,
              skipRss: true
            }).then((d) => ({ ...d, label: v.label }))
          )
        );
        for (const item of settled) {
          if (item.status === "fulfilled") results.push(item.value);
        }
      }

      if (!results.length) throw new Error("All 4 draft requests failed. Please retry.");
      const keepFirst = bucket.list[0] && /^Draft 1/i.test(bucket.list[0].label || "") ? [bucket.list[0]] : [];
      bucket.list = [...keepFirst, ...results];
      bucket.idx = keepFirst.length;

      state.editHistory = [];
      if (peUndoBtn) peUndoBtn.disabled = true;
      displayDraft(bucket.list[bucket.idx]);
      if (statusEl) statusEl.textContent = `${bucket.list.length} drafts ready in dropdown`;
    } catch (err) {
      if (statusEl) statusEl.textContent = `Generate 4 Drafts failed: ${err?.message || err}`;
    } finally {
      state.isRunning = false;
      if (seedBtn) seedBtn.textContent = prevSeedText;
      if (peRunBtn) peRunBtn.disabled = false;
      syncToolbarForFormat();
    }
  }

  async function applyStatToCurrentOutput({ statText, statUrl = "", statSource = "", triggerBtn = null }) {
    if (state.isRunning) return;
    const { text: currentOutput, isEmpty } = readLiveText(peOutputBox);
    if (isEmpty) {
      if (peStatsStatus) {
        peStatsStatus.classList.add("is-err");
        peStatsStatus.textContent = "Run Personal Editor first so there is copy to improve.";
      }
      return;
    }
    if (!statText && !statUrl) {
      if (peStatsStatus) {
        peStatsStatus.classList.add("is-err");
        peStatsStatus.textContent = "Paste a stat or source link first.";
      }
      peCustomStatInput?.focus();
      return;
    }

    const fmt = getActiveFormat();
    const bucket = state.draftsByFormat[fmt];
    const activeDraft = bucket?.list[bucket.idx];

    state.isRunning = true;
    const prevBtnTxt = triggerBtn?.textContent || "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Applying…";
    }
    if (peStatsStatus) {
      peStatsStatus.classList.remove("is-err");
      peStatsStatus.textContent = statUrl
        ? "Incorporating stat + checking linked source…"
        : "Incorporating stat into your copy…";
    }

    try {
      const resp = await fetch(`${getWorkerBase()}/optionb/apply-stat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentOutput,
          statText,
          statUrl,
          statSource,
          format: fmt,
          flavour: fmt === "long" ? (flavourSel?.value || "") : "",
          wordCount: fmt === "long" ? Math.floor(Number(wordCountInput?.value) || 0) : 0,
          totalSlides: fmt === "carousel" ? (activeDraft?.totalSlides || Number(slidesInput?.value) || 0) : 0,
          hookChars: fmt === "carousel" ? (activeDraft?.hookChars || Number(hookCharsInput?.value) || 0) : 0,
          textChars: fmt === "carousel" ? (activeDraft?.textChars || Number(textCharsInput?.value) || 0) : 0,
          industry: peIndustrySel?.value || ""
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !data.editedText) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }

      state.editHistory.push({
        copy: currentOutput,
        carousel: activeDraft?.hook ? { hook: activeDraft.hook, slides: activeDraft.slides } : null
      });
      if (peUndoBtn) peUndoBtn.disabled = false;

      setOutputBox(data.editedText);
      if (activeDraft) {
        activeDraft.copy = data.editedText;
        if (fmt === "carousel" && data.hook && Array.isArray(data.slides)) {
          activeDraft.hook = data.hook;
          activeDraft.slides = data.slides;
          renderCarouselDeck(activeDraft);
        }
      }

      if (peCustomStatInput && triggerBtn === peCustomStatBtn) peCustomStatInput.value = "";
      state.stagedRssStat = null;
      peStatsList?.querySelectorAll(".ctc-stat-card").forEach((el) => el.classList.remove("is-staged"));
      if (peStatsStatus) {
        peStatsStatus.classList.remove("is-err");
        const fetchNote = data.urlFetchNote ? ` (${data.urlFetchNote})` : "";
        peStatsStatus.textContent = `${data.note || "Stat incorporated."} Click Undo above to revert.${fetchNote}`;
      }
    } catch (err) {
      if (peStatsStatus) {
        peStatsStatus.classList.add("is-err");
        peStatsStatus.textContent = `Could not apply stat: ${err?.message || err}`;
      }
    } finally {
      state.isRunning = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = prevBtnTxt;
      }
      syncToolbarForFormat();
    }
  }

  async function runAiEditOutput() {
    if (state.isRunning) return;
    const { text: currentOutput, isEmpty } = readLiveText(peOutputBox);
    const instruction = (peEditInput?.value || "").trim();
    if (isEmpty) {
      peEditStatus.classList.add("is-err");
      peEditStatus.textContent = "Run Personal Editor first before editing with AI.";
      return;
    }
    if (!instruction) {
      peEditStatus.classList.add("is-err");
      peEditStatus.textContent = "Type an edit instruction first (e.g., 'tighter intro', 'warmer tone', 'cut 25%').";
      peEditInput?.focus();
      return;
    }

    const fmt = getActiveFormat();
    const bucket = state.draftsByFormat[fmt];
    const activeDraft = bucket?.list[bucket.idx];

    state.isRunning = true;
    peEditBtn.disabled = true;
    peEditBtn.textContent = "Editing…";
    peEditStatus.classList.remove("is-err");
    peEditStatus.textContent = "Applying your edit…";

    try {
      const resp = await fetch(`${getWorkerBase()}/optionb/edit-output`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vertical: peIndustrySel?.value || "general",
          currentOutput,
          instruction,
          formatMode: fmt,
          hookChars: fmt === "carousel" ? Number(hookCharsInput?.value || 0) : undefined,
          textChars: fmt === "carousel" ? Number(textCharsInput?.value || 0) : undefined
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !data.editedText) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }

      state.editHistory.push({
        copy: currentOutput,
        carousel: activeDraft?.hook ? { hook: activeDraft.hook, slides: activeDraft.slides } : null
      });
      peUndoBtn.disabled = false;
      setOutputBox(data.editedText);
      if (activeDraft) activeDraft.copy = data.editedText;
      peEditInput.value = "";
      peEditStatus.textContent = `Edited (${state.editHistory.length} previous version${state.editHistory.length > 1 ? "s" : ""} saved — click Undo to revert).`;
    } catch (err) {
      peEditStatus.classList.add("is-err");
      peEditStatus.textContent = `AI edit failed: ${err?.message || err}`;
    } finally {
      state.isRunning = false;
      peEditBtn.disabled = false;
      peEditBtn.textContent = "Edit Output with AI";
      syncToolbarForFormat();
    }
  }

  function mountPersonalEditor() {
    const finBtn = document.querySelector('.tab-btn[data-tab="finance"]');
    if (finBtn) finBtn.textContent = "Personal Editor";

    const section = document.getElementById("tab-finance");
    if (!section || section.dataset.ctcPeMounted) return;
    section.dataset.ctcPeMounted = "1";

    // Update top subtitle inside Personal Editor
    const firstDesc = section.querySelector(".field-row > div > div");
    if (firstDesc) {
      firstDesc.textContent = "Minimal copy generator, editor & repurposer across any industry — Long-Form Editorial, 7 Hook Mode, and Carousel.";
    }

    // Retire the old Market Region / Input Mode grid cleanly without removing DOM nodes
    const regionSelect = document.getElementById("fin-country");
    const legacyGrid = regionSelect?.closest(".grid-2");
    if (legacyGrid) legacyGrid.classList.add("ctc-pe-retired");

    peTextarea = document.getElementById("fin-idea");
    peRunBtn = document.getElementById("fin-run-btn");
    peOutputBox = document.getElementById("fin-output");
    if (!peTextarea || !peRunBtn || !peOutputBox) return;

    peTextarea.placeholder = "Paste copy to rewrite/repurpose (e.g., paste a carousel and switch to Newsletter), or toggle Generate to write from a prompt...";
    peOutputBox.setAttribute("data-placeholder", "Your Personal Editor output will appear here...");
    if (peOutputBox.classList.contains("empty")) {
      peOutputBox.textContent = "Your Personal Editor output will appear here...";
    }

    // Top bar: Rewrite | Generate pill + Auto-detecting Industry dropdown
    const topBar = document.createElement("div");
    topBar.className = "ctc-pe-topbar";
    topBar.innerHTML = `
      <div>
        <span class="fl" style="display:block;margin-bottom:0.3rem;">Editor Mode</span>
        <div class="ctc-mode-pill" role="group" aria-label="Editor input mode">
          <button type="button" data-pe-mode="rewrite" class="is-active" aria-pressed="true">Rewrite / Repurpose</button>
          <button type="button" data-pe-mode="generate" aria-pressed="false">Generate</button>
        </div>
      </div>
      <div class="ctc-pe-ind-wrap">
        <div class="ctc-niche-meta-row">
          <label class="fl" for="ctc-pe-industry" style="margin:0;">Industry / Niche</label>
          <span id="ctc-pe-niche-badge" class="ctc-niche-pill is-muted">Auto-detects as you write</span>
        </div>
        <select id="ctc-pe-industry"></select>
      </div>
    `;

    const ideaWrap = peTextarea.parentElement;
    ideaWrap.insertAdjacentElement("beforebegin", topBar);

    peIndustrySel = document.getElementById("ctc-pe-industry");
    peIndustryBadge = document.getElementById("ctc-pe-niche-badge");
    populateIndustrySelect(peIndustrySel, { includeAuto: true });
    peIndustrySel.value = "Auto";

    peDetector = attachAutoNicheDetector({
      selectEl: peIndustrySel,
      getTextEl: () => peTextarea,
      badgeEl: peIndustryBadge
    });

    // Input label + live word count
    const ideaLabel = section.querySelector('label[for="fin-idea"]');
    if (ideaLabel) {
      const lblRow = document.createElement("div");
      lblRow.className = "field-row";
      lblRow.style.marginBottom = "0.25rem";
      ideaLabel.style.margin = "0";
      ideaLabel.textContent = "Original Copy / Draft to Rewrite or Repurpose";
      peInputWords = document.createElement("span");
      peInputWords.className = "ctc-wc-badge";
      peInputWords.textContent = "0 words";
      ideaLabel.replaceWith(lblRow);
      lblRow.appendChild(ideaLabel);
      lblRow.appendChild(peInputWords);
    }
    peTextarea.addEventListener("input", updateWordCounters);

    // Rewrite | Generate pill switching
    const rewriteBtn = topBar.querySelector('[data-pe-mode="rewrite"]');
    const generateBtn = topBar.querySelector('[data-pe-mode="generate"]');
    function setInputMode(next) {
      state.inputMode = next;
      const isGen = next === "generate";
      rewriteBtn.classList.toggle("is-active", !isGen);
      rewriteBtn.setAttribute("aria-pressed", String(!isGen));
      generateBtn.classList.toggle("is-active", isGen);
      generateBtn.setAttribute("aria-pressed", String(isGen));
      if (ideaLabel) {
        ideaLabel.textContent = isGen
          ? "Prompt / Brief (Generate Mode)"
          : "Original Copy / Draft to Rewrite or Repurpose";
      }
      peTextarea.placeholder = isGen
        ? "Describe what you want to write (e.g., 'Write a carousel on the importance of treating your dog to good meals')..."
        : "Paste copy to rewrite or repurpose into the selected format/flavour (e.g., paste a carousel with Newsletter selected)...";
      peRunBtn.textContent = isGen ? "Generate Copy" : "Refine / Repurpose";
    }
    rewriteBtn.addEventListener("click", () => setInputMode("rewrite"));
    generateBtn.addEventListener("click", () => setInputMode("generate"));
    setInputMode("rewrite");

    // Output header label + live word count
    const outHeaderRow = peOutputBox.previousElementSibling;
    if (outHeaderRow) {
      const flSpan = outHeaderRow.querySelector(".fl");
      if (flSpan) flSpan.textContent = "Output (Click to Copy)";
      peOutputWords = document.createElement("span");
      peOutputWords.className = "ctc-wc-badge";
      const copyBtn = outHeaderRow.querySelector(".copy-target-btn");
      if (copyBtn) {
        const rightGroup = document.createElement("div");
        rightGroup.style.cssText = "display:inline-flex;align-items:center;gap:0.55rem;";
        copyBtn.replaceWith(rightGroup);
        rightGroup.appendChild(peOutputWords);
        rightGroup.appendChild(copyBtn);
      }
    }

    // Carousel slide deck host (after output box)
    peCarDeck = document.createElement("div");
    peCarDeck.className = "ctc-car-deck hidden";
    peOutputBox.insertAdjacentElement("afterend", peCarDeck);

    // AI Edit + Undo bar
    peEditBar = document.createElement("div");
    peEditBar.className = "ctc-pe-panel hidden";
    peEditBar.innerHTML = `
      <div class="ctc-pe-row">
        <input type="text" class="ctc-pe-input" id="ctc-pe-edit-input" placeholder="Edit output with AI (e.g., 'make it sharper', 'cut 20%', 'more conversational')..." aria-label="Edit output with AI">
        <button type="button" class="btn btn-primary btn-sm" id="ctc-pe-edit-btn">Edit Output with AI</button>
        <button type="button" class="btn btn-outline btn-sm" id="ctc-pe-undo-btn" disabled>Undo</button>
      </div>
      <div class="ctc-pe-status" id="ctc-pe-edit-status"></div>
    `;
    peCarDeck.insertAdjacentElement("afterend", peEditBar);

    peEditInput = document.getElementById("ctc-pe-edit-input");
    peEditBtn = document.getElementById("ctc-pe-edit-btn");
    peUndoBtn = document.getElementById("ctc-pe-undo-btn");
    peEditStatus = document.getElementById("ctc-pe-edit-status");

    peEditBtn.addEventListener("click", runAiEditOutput);
    peEditInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runAiEditOutput();
      }
    });
    peUndoBtn.addEventListener("click", () => {
      if (!state.editHistory.length) return;
      const prev = state.editHistory.pop();
      setOutputBox(prev.copy);
      const fmt = getActiveFormat();
      const bucket = state.draftsByFormat[fmt];
      const active = bucket?.list[bucket.idx];
      if (active) {
        active.copy = prev.copy;
        if (fmt === "carousel" && prev.carousel) {
          active.hook = prev.carousel.hook;
          active.slides = prev.carousel.slides;
          renderCarouselDeck(active);
        }
      }
      peUndoBtn.disabled = state.editHistory.length === 0;
      peEditStatus.classList.remove("is-err");
      peEditStatus.textContent = "Reverted to previous version.";
    });

    // Post-Generation Recommended Stats (RSS) + Paste Your Own Stat panel
    peStatsPanel = document.createElement("div");
    peStatsPanel.className = "ctc-pe-panel hidden";
    peStatsPanel.innerHTML = `
      <div class="field-row">
        <span class="fl" style="margin:0;color:var(--accent);">Optional: Recommended Live Stats &amp; Custom Stat</span>
        <span id="ctc-pe-stats-fresh" class="badge" style="font-size:0.7rem;"></span>
      </div>
      <div id="ctc-pe-stats-list" style="display:flex;flex-direction:column;gap:0.45rem;"></div>
      <div class="ctc-pe-row" style="margin-top:0.2rem;padding-top:0.45rem;border-top:1px solid var(--border, rgba(128,128,160,0.22));">
        <input type="text" class="ctc-pe-input" id="ctc-pe-custom-stat" placeholder="Or paste your own stat / source URL to strengthen the copy..." aria-label="Paste your own stat or source link">
        <button type="button" class="btn btn-outline btn-sm" id="ctc-pe-custom-stat-btn">Improve Copy with Stat</button>
      </div>
      <div class="ctc-pe-status" id="ctc-pe-stats-status"></div>
    `;
    peEditBar.insertAdjacentElement("afterend", peStatsPanel);

    peStatsFresh = document.getElementById("ctc-pe-stats-fresh");
    peStatsList = document.getElementById("ctc-pe-stats-list");
    peCustomStatInput = document.getElementById("ctc-pe-custom-stat");
    peCustomStatBtn = document.getElementById("ctc-pe-custom-stat-btn");
    peStatsStatus = document.getElementById("ctc-pe-stats-status");

    peCustomStatInput.addEventListener("input", () => {
      if (!peCustomStatInput.value.trim()) {
        state.stagedRssStat = null;
        peStatsList?.querySelectorAll(".ctc-stat-card").forEach((el) => el.classList.remove("is-staged"));
      }
    });

    peCustomStatBtn.addEventListener("click", () => {
      const val = (peCustomStatInput.value || "").trim();
      const inlineUrl = val.match(/https?:\/\/[^\s)>"']+/i)?.[0] || "";
      const staged = state.stagedRssStat;
      const useStaged = Boolean(staged && (!inlineUrl || inlineUrl === staged.url));
      applyStatToCurrentOutput({
        statText: val,
        statUrl: useStaged ? (staged.url || "") : "",
        statSource: useStaged ? (staged.source || "") : "",
        triggerBtn: peCustomStatBtn
      });
    });
    peCustomStatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        peCustomStatBtn.click();
      }
    });

    // Capture-phase interception of the primary run button
    peRunBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
      runPersonalEditor();
    }, true);

    updateWordCounters();
  }

  /* ==================== OPTION B BAR WIRING ==================== */
  let optBWired = false;
  function wireOptionBBar() {
    if (optBWired) return true;
    modeSelect = document.getElementById("waOptBMode");
    seedBtn = document.getElementById("waOptBSeedBtn");
    draftSelect = document.getElementById("waOptBDraftSelect");
    statusEl = document.getElementById("waOptBStatus");
    if (!modeSelect || !seedBtn) return false;
    optBWired = true;

    if (![...modeSelect.options].some((o) => o.value === "carousel")) {
      const opt = document.createElement("option");
      opt.value = "carousel";
      opt.textContent = "Carousel";
      modeSelect.appendChild(opt);
    }

    // 1. Long-Form Editorial inline controls: Content Flavour + Target Word Count
    longControls = document.createElement("div");
    longControls.id = "ctc-pe-long-controls";
    longControls.className = "ctc-optb-inline";
    const flavourOptionsHtml = FLAVOUR_GROUPS.map((g) => `
      <optgroup label="${esc(g.label)}">
        ${g.items.map((item) => `<option value="${esc(item)}">${esc(item)}</option>`).join("")}
      </optgroup>
    `).join("");
    longControls.innerHTML = `
      <label class="ctc-inline-field">
        <span>Flavour:</span>
        <select id="ctc-pe-flavour" aria-label="Content Flavour">${flavourOptionsHtml}</select>
      </label>
      <label class="ctc-inline-field">
        <span>Words:</span>
        <input id="ctc-pe-wordcount" type="number" min="30" max="5000" step="25" placeholder="auto" aria-label="Target word count">
      </label>
    `;

    // 2. Carousel inline controls: Slides + Hook chars + Text chars
    carControls = document.createElement("div");
    carControls.id = "ctc-car-controls";
    carControls.className = "ctc-optb-inline hidden";
    carControls.innerHTML = `
      <label class="ctc-inline-field">
        <span>Slides:</span>
        <input type="number" min="2" placeholder="e.g. 4" data-car-slides aria-label="Total slides">
      </label>
      <label class="ctc-inline-field">
        <span>Hook:</span>
        <input type="number" min="10" placeholder="chars" data-car-hook-chars aria-label="Hook character count">
      </label>
      <label class="ctc-inline-field">
        <span>Text:</span>
        <input type="number" min="20" placeholder="chars" data-car-text-chars aria-label="Text slide character count">
      </label>
      <span class="ctc-inline-split" data-car-split></span>
    `;

    const anchor = draftSelect || seedBtn;
    anchor.insertAdjacentElement("afterend", longControls);
    longControls.insertAdjacentElement("afterend", carControls);

    flavourSel = document.getElementById("ctc-pe-flavour");
    wordCountInput = document.getElementById("ctc-pe-wordcount");
    slidesInput = carControls.querySelector("[data-car-slides]");
    hookCharsInput = carControls.querySelector("[data-car-hook-chars]");
    textCharsInput = carControls.querySelector("[data-car-text-chars]");
    splitEl = carControls.querySelector("[data-car-split]");

    wordCountInput.addEventListener("input", updateWordCounters);
    slidesInput.addEventListener("input", () => {
      const n = Math.floor(Number(slidesInput.value));
      splitEl.textContent = Number.isFinite(n) && n >= 2 ? `1 hook + ${n - 1} text` : "";
    });

    modeSelect.addEventListener("change", () => {
      const fmt = getActiveFormat();
      const bucket = state.draftsByFormat[fmt];
      if (bucket?.list[bucket.idx]) displayDraft(bucket.list[bucket.idx]);
      syncToolbarForFormat();
    });

    seedBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
      runGenerate4Drafts();
    }, true);

    if (draftSelect) {
      draftSelect.addEventListener("change", (e) => {
        e.stopImmediatePropagation();
        const fmt = getActiveFormat();
        const bucket = state.draftsByFormat[fmt];
        const idx = Number(draftSelect.value);
        if (bucket && bucket.list[idx]) {
          bucket.idx = idx;
          displayDraft(bucket.list[idx]);
          if (statusEl) statusEl.textContent = `Showing ${bucket.list[idx].label || `Draft ${idx + 1}`} (${idx + 1}/${bucket.list.length})`;
        }
      }, true);
    }

    syncToolbarForFormat();
    return true;
  }

  /* ==================== GLOBAL COPY TO CLIPBOARD FIX ==================== */
  function wireGlobalCopyFix() {
    if (window.__ctcCopyFixV2) return;
    window.__ctcCopyFixV2 = true;

    function isOutputTarget(el) {
      if (!el) return false;
      return el.matches(".ai-readonly-box, textarea, input[type='text'], input:not([type]), [id$='-output'], [id$='-out']");
    }

    document.addEventListener("click", (e) => {
      const copyBtn = e.target?.closest?.(".copy-target-btn");
      if (copyBtn) {
        const targetId = copyBtn.getAttribute("data-copy-id") || copyBtn.dataset.copyId;
        const target = targetId ? document.getElementById(targetId) : null;
        if (!target || !isOutputTarget(target)) return;

        const { text, isEmpty } = readLiveText(target);
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();
        if (isEmpty) {
          flashBtn(copyBtn, "Nothing to copy");
          return;
        }
        writeClipboard(text).then((ok) => flashBtn(copyBtn, ok ? "Copied" : "Copy failed"));
        return;
      }

      const box = e.target?.closest?.(".ai-readonly-box");
      if (box) {
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0 && box.contains(sel.anchorNode)) return;
        const { text, isEmpty } = readLiveText(box);
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();
        if (isEmpty) return;
        writeClipboard(text).then((ok) => {
          if (ok) {
            const prev = box.style.outline;
            box.style.outline = "2px solid var(--accent, #2e6f40)";
            setTimeout(() => { box.style.outline = prev; }, 450);
          }
        });
      }
    }, true);
  }

  function init() {
    injectStyles();
    wireGlobalCopyFix();
    mountPersonalEditor();
    wireBrandingAndCaptionsIndustry();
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
