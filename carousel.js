/* carousel.js — Integrates Carousel into #waOptBMode:
   - Quick Refine generates Carousel Draft 1 into Altered Copy Output & unlocks Generate 4 Drafts
   - Generate 4 Drafts (#waOptBSeedBtn) generates 4 carousel variations into #waOptBDraftSelect
   - Honors Finance Market Region, Idea Only / Add a stat rules, and populates #fin-evidence-card */
(() => {
  if (window.__ctcCarouselV5Mounted) return;
  window.__ctcCarouselV5Mounted = true;

  const DEFAULT_WORKER = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const TAB_MAP = [
    { id: "tab-finance", vertical: "finance" },
    { id: "tab-medical", vertical: "medicine" },
    { id: "tab-fashion", vertical: "fashion" }
  ];
  const VARIATION_ANGLES = [
    { label: "Draft 1 · Contrarian", directive: "Open with a sharp contrarian or myth-busting insight and build a logical proof across slides" },
    { label: "Draft 2 · Story / Scenario", directive: "Anchor Slide 1 in a relatable real-world scenario and walk the reader step-by-step to the principle" },
    { label: "Draft 3 · Principle Breakdown", directive: "Lead with a crisp foundational principle and unpack one clear pillar per slide" },
    { label: "Draft 4 · Direct Playbook", directive: "Lead with a direct practical hook and deliver concrete, immediately usable takeaways on each slide" }
  ];

  const draftsByVertical = {
    finance: { list: [], selectedIdx: 0 },
    medicine: { list: [], selectedIdx: 0 },
    fashion: { list: [], selectedIdx: 0 }
  };

  let wired = false;
  let isRunning = false;
  let origSeedText = "Generate 4 Drafts";
  let origSeedTitle = "";
  let origStatusText = "";
  let nativeSeedDisabled = true;
  let nativeDraftSelectDisabled = true;
  let nativeDraftOptionsHtml = "";

  let modeSelect, seedBtn, draftSelect, statusEl, controls, slidesInput, hookCharsInput, textCharsInput, splitEl;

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
        padding: 0.28rem 0.58rem;
        border: 1px solid var(--border, rgba(128,128,160,0.35));
        border-radius: 8px;
        background: var(--surface-2, rgba(128,128,160,0.08));
      }
      .ctc-car-controls.hidden { display: none !important; }
      .ctc-car-field {
        display: inline-flex;
        align-items: center;
        gap: 0.28rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--ink-muted, #6b7280);
        margin: 0;
      }
      .ctc-car-field input {
        width: 66px;
        padding: 0.24rem 0.4rem;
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
      .ctc-car-deck {
        margin-top: 0.8rem;
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }
      .ctc-car-deck.hidden { display: none !important; }
      .ctc-car-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.55rem;
      }
      .ctc-car-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
        gap: 0.75rem;
      }
      .ctc-car-card {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
        padding: 0.8rem 0.9rem;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        border-radius: 10px;
        background: var(--surface, rgba(128,128,160,0.04));
      }
      .ctc-car-card.is-hook {
        border-color: var(--accent, #2e6f40);
      }
      .ctc-car-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4rem;
      }
      .ctc-car-headline {
        margin: 0;
        font-size: 0.94rem;
        font-weight: 700;
        line-height: 1.35;
        color: var(--ink, inherit);
      }
      .ctc-car-body {
        margin: 0;
        font-size: 0.88rem;
        line-height: 1.48;
        white-space: pre-wrap;
        color: var(--ink, inherit);
      }
      .ctc-car-foot {
        margin-top: auto;
        padding-top: 0.35rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.45rem;
      }
      .ctc-car-msg {
        font-size: 0.84rem;
        padding: 0.55rem 0.75rem;
        border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        background: var(--surface-2, rgba(128,128,160,0.06));
      }
      .ctc-car-msg.is-err {
        border-color: #ef4444;
        color: #ef4444;
      }
      .ctc-fin-extra-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.45rem;
        padding: 0.35rem 0;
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

  function readFinanceParams() {
    const region = document.getElementById("fin-country")?.value || "India";
    const activeBtn = document.querySelector("[data-fin-mode].active");
    const mode = activeBtn?.dataset?.finMode === "add-stat" ? "add-stat" : "idea-only";
    const statInput = mode === "add-stat" ? (document.getElementById("fin-stat-input")?.value || "").trim() : "";
    return { financeRegion: region, financeMode: mode, financeStatInput: statInput };
  }

  function feedUrlToFinanceStatBox(url) {
    if (!url) return;
    const addStatBtn = document.querySelector('[data-fin-mode="add-stat"]');
    if (addStatBtn) addStatBtn.click();
    const wrap = document.getElementById("fin-stat-wrap");
    if (wrap) wrap.classList.remove("hidden");
    const inp = document.getElementById("fin-stat-input");
    if (inp) {
      inp.value = url;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.focus();
      inp.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function renderFinanceResearchCard(research) {
    if (!research) return;
    const card = document.getElementById("fin-evidence-card");
    const factBox = document.getElementById("fin-fact-inline");
    const metaEl = document.getElementById("fin-stat-meta");
    const textEl = document.getElementById("fin-stat-text");
    const urlEl = document.getElementById("fin-stat-url");
    const actionsEl = document.getElementById("fin-stat-actions");
    const extraEl = document.getElementById("fin-extra-sources");
    const verdictEl = document.getElementById("fin-verdict-badge");

    if (verdictEl && research.verdict) {
      verdictEl.textContent = research.verdict;
    }

    // Region recommendation banner (if AI suggests a better matching region)
    const recBanner = document.getElementById("fin-region-rec");
    const recName = document.getElementById("fin-rec-region-name");
    const recWhy = document.getElementById("fin-rec-region-why");
    const currentRegion = document.getElementById("fin-country")?.value || "";
    if (recBanner && research.recommendedRegion && research.recommendedRegion.toLowerCase() !== currentRegion.toLowerCase()) {
      if (recName) recName.textContent = research.recommendedRegion;
      if (recWhy) recWhy.textContent = research.regionReason || "AI-recommended region for this copy.";
      recBanner.classList.remove("hidden");
    }

    if (!card) return;
    const hasStat = Boolean(research.suggestedStat?.stat || research.suggestedStat?.url);
    const hasFact = Boolean(research.factCorrection);
    const hasExtra = Array.isArray(research.additionalSources) && research.additionalSources.length > 0;

    if (!hasStat && !hasFact && !hasExtra) return;
    card.classList.remove("hidden");

    if (factBox) {
      if (hasFact) {
        const prefix = research.lateralEnrichmentUsed ? "Lateral Enrichment & Fact Note: " : "Fact-Check & Compliance Note: ";
        factBox.innerHTML = `<strong>${esc(prefix)}</strong>${esc(research.factCorrection)}`;
        factBox.classList.remove("hidden");
      } else {
        factBox.classList.add("hidden");
      }
    }

    const st = research.suggestedStat || {};
    if (metaEl) {
      const bits = [st.region || research.region, st.as_of, st.source].filter(Boolean);
      metaEl.textContent = bits.join(" · ");
    }
    if (textEl) {
      textEl.textContent = st.stat || "Reference source matched to your Market Region.";
    }
    if (urlEl) {
      if (st.url && /^https?:\/\//i.test(st.url)) {
        urlEl.href = st.url;
        urlEl.textContent = st.source ? `${st.source} — ${st.url}` : st.url;
        urlEl.classList.remove("hidden");
        if (actionsEl) actionsEl.classList.remove("hidden");
      } else {
        urlEl.href = "#";
        urlEl.textContent = "";
        urlEl.classList.add("hidden");
        if (actionsEl) actionsEl.classList.add("hidden");
      }
    }

    if (extraEl) {
      if (hasExtra) {
        extraEl.innerHTML = `
          <div class="fl" style="margin:0 0 0.35rem 0;font-size:0.75rem;">Additional Credible Sources</div>
          ${research.additionalSources.map((s, idx) => `
            <div class="ctc-fin-extra-row">
              <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="font-size:0.82rem;color:var(--accent);font-weight:600;word-break:break-word;">
                ${esc(s.title)}${s.source && s.source !== s.title ? ` (${esc(s.source)})` : ""}
              </a>
              <div style="display:flex;gap:0.35rem;flex-shrink:0;">
                <button type="button" class="btn btn-outline btn-sm" data-car-fin-copy="${idx}">Copy Link</button>
                <button type="button" class="btn btn-outline btn-sm" data-car-fin-feed="${idx}">Use in Stat Box</button>
              </div>
            </div>
          `).join("")}
        `;
        extraEl.querySelectorAll("[data-car-fin-copy]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const s = research.additionalSources[Number(btn.dataset.carFinCopy)];
            if (s?.url) copyText(s.url, btn);
          });
        });
        extraEl.querySelectorAll("[data-car-fin-feed]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const s = research.additionalSources[Number(btn.dataset.carFinFeed)];
            if (s?.url) feedUrlToFinanceStatBox(s.url);
          });
        });
      } else {
        extraEl.innerHTML = "";
      }
    }
  }

  function findOutputBox(section) {
    const direct = section.querySelector(
      "#fin-out, #fin-output, #med-out, #med-output, #fash-out, #fash-output, [id$='-output'], [id$='-out'], .copy-output, .output-box"
    );
    if (direct && !direct.closest(".ctc-car-deck, .ctc-gen-out, .ctc-ai-edit-bar")) {
      return direct;
    }

    const labelEl = [...section.querySelectorAll("*")].find(
      (el) => el.children.length === 0 && /altered\s+copy\s+output/i.test((el.textContent || "").trim())
    );
    if (labelEl) {
      let row = labelEl.parentElement;
      for (let d = 0; d < 3 && row && row !== section; d++) {
        let sib = row.nextElementSibling;
        while (sib) {
          if (!sib.matches("button, script, style") && !sib.classList.contains("ctc-car-deck") && !sib.classList.contains("ctc-ai-edit-bar")) {
            return sib.tagName === "TEXTAREA" ? sib : (sib.querySelector("textarea") || sib);
          }
          sib = sib.nextElementSibling;
        }
        row = row.parentElement;
      }
    }
    return null;
  }

  function getOrCreateDeckHost(section, outBox) {
    let host = section.querySelector(".ctc-car-deck");
    if (!host) {
      host = document.createElement("div");
      host.className = "ctc-car-deck hidden";
      const aiEditBar = section.querySelector(".ctc-ai-edit-bar");
      if (aiEditBar) {
        aiEditBar.insertAdjacentElement("afterend", host);
      } else if (outBox) {
        outBox.insertAdjacentElement("afterend", host);
      } else {
        section.appendChild(host);
      }
    }
    return host;
  }

  function setOutputBoxText(outBox, text) {
    if (!outBox) return;
    if (outBox.tagName === "TEXTAREA" || outBox.tagName === "INPUT") {
      outBox.value = text;
      outBox.dispatchEvent(new Event("input", { bubbles: true }));
      outBox.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      outBox.classList.remove("empty");
      outBox.style.whiteSpace = "pre-wrap";
      outBox.textContent = text;
    }
  }

  function collectBriefSummary(section, outBox) {
    const lines = [];
    const fields = section.querySelectorAll("textarea, input[type='text'], input[type='search'], select");
    fields.forEach((el) => {
      if (el === outBox || (outBox && outBox.contains(el))) return;
      if (el.id === "waOptBMode" || el.id === "waOptBDraftSelect") return;
      if (el.closest(".ctc-car-controls, .ctc-car-deck, .ctc-gen-out, .ctc-ai-edit-bar")) return;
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

  function formatCarouselPlainText(data) {
    const hook = data.hook || {};
    const lines = [
      `SLIDE 1 — HOOK (${hook.chars ?? (hook.text || "").length}/${data.hookChars} chars)`,
      hook.text || ""
    ];
    for (const s of data.slides || []) {
      lines.push("");
      lines.push(`SLIDE ${s.slideNumber} (${s.chars}/${s.limit} chars)`);
      if (s.headline) lines.push(s.headline);
      if (s.body) lines.push(s.body);
    }
    return lines.join("\n").trim();
  }

  function buildMarkdown(data) {
    const hook = data.hook || {};
    const out = [
      `# ${data.vertical.toUpperCase()} Carousel — ${data.label || "Draft"} (${data.totalSlides} Slides)`,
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

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = prev; }, 1200);
      }
    } catch (_) {}
  }

  function readAndValidateInputs(host) {
    const totalSlides = Math.floor(Number(slidesInput.value));
    const hookChars = Math.floor(Number(hookCharsInput.value));
    const textChars = Math.floor(Number(textCharsInput.value));

    if (!Number.isFinite(totalSlides) || totalSlides < 2) {
      host.classList.remove("hidden");
      host.innerHTML = `<div class="ctc-car-msg is-err">Enter <strong>Slides</strong> (2 or more) next to the dropdown before clicking Quick Refine.</div>`;
      slidesInput.focus();
      return null;
    }
    if (!Number.isFinite(hookChars) || hookChars < 10) {
      host.classList.remove("hidden");
      host.innerHTML = `<div class="ctc-car-msg is-err">Enter a character count for <strong>Hook:</strong> (at least 10).</div>`;
      hookCharsInput.focus();
      return null;
    }
    if (!Number.isFinite(textChars) || textChars < 20) {
      host.classList.remove("hidden");
      host.innerHTML = `<div class="ctc-car-msg is-err">Enter a character count for <strong>Text:</strong> (at least 20).</div>`;
      textCharsInput.focus();
      return null;
    }
    return { totalSlides, hookChars, textChars };
  }

  async function requestCarousel({ vertical, totalSlides, hookChars, textChars, briefSummary, variationAngle }) {
    const finParams = vertical === "finance" ? readFinanceParams() : {};
    const resp = await fetch(`${getWorkerBase()}/optionb/carousel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vertical,
        totalSlides,
        hookChars,
        textChars,
        briefSummary,
        variationAngle: variationAngle || "",
        ...finParams
      })
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      throw new Error(data?.error || `HTTP ${resp.status}`);
    }
    return data;
  }

  function renderCarouselDraft(section, outBox, data) {
    setOutputBoxText(outBox, formatCarouselPlainText(data));
    if (data.vertical === "finance" && data.financeResearch) {
      renderFinanceResearchCard(data.financeResearch);
    }

    const host = getOrCreateDeckHost(section, outBox);
    host.classList.remove("hidden");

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

    host.innerHTML = `
      <div class="ctc-car-toolbar">
        <div class="mono" style="font-size:0.8rem;color:var(--ink-muted);">
          <strong>${esc(data.label || "Quick Refine")}</strong> · ${data.totalSlides} slides (1 Hook max ${data.hookChars} + ${slides.length} Text max ${data.textChars})
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" data-car-copy-all>Copy Full Carousel</button>
          <button type="button" class="btn btn-outline btn-sm" data-car-export-md>Export .md</button>
        </div>
      </div>
      <div class="ctc-car-grid">${hookCard}${textCards}</div>
    `;

    host.querySelector("[data-car-copy-hook]")?.addEventListener("click", (e) => copyText(hookText, e.currentTarget));
    host.querySelectorAll("[data-car-copy-slide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = slides[Number(btn.dataset.carCopySlide)];
        if (!s) return;
        copyText(s.headline ? `${s.headline}\n${s.body}` : s.body, btn);
      });
    });
    host.querySelector("[data-car-copy-all]")?.addEventListener("click", (e) => copyText(buildMarkdown(data), e.currentTarget));
    host.querySelector("[data-car-export-md]")?.addEventListener("click", () => {
      const blob = new Blob([buildMarkdown(data)], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${data.vertical}_carousel_${data.totalSlides}slides.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function syncDraftDropdown(vertical) {
    if (!draftSelect) return;
    const bucket = draftsByVertical[vertical];
    if (!bucket || bucket.list.length === 0) {
      draftSelect.innerHTML = `<option value="">Run Quick Refine first</option>`;
      draftSelect.disabled = true;
      return;
    }
    draftSelect.innerHTML = bucket.list
      .map((d, i) => `<option value="${i}">${esc(d.label || `Draft ${i + 1}`)}</option>`)
      .join("");
    draftSelect.value = String(bucket.selectedIdx);
    draftSelect.disabled = false;
  }

  function syncCarouselToolbar() {
    if (!modeSelect || !seedBtn) return;
    const isCar = modeSelect.value === "carousel";
    controls.classList.toggle("hidden", !isCar);

    const activeTab = getActiveTabInfo();
    document.querySelectorAll(".ctc-car-deck").forEach((el) => {
      if (!isCar) el.classList.add("hidden");
    });

    if (isCar) {
      const bucket = activeTab ? draftsByVertical[activeTab.vertical] : null;
      const hasFirstDraft = Boolean(bucket && bucket.list.length > 0);

      seedBtn.textContent = origSeedText;
      seedBtn.title = hasFirstDraft
        ? "Generate 4 carousel draft variations"
        : "Run Quick Refine first to generate Carousel Draft 1";
      seedBtn.disabled = isRunning || !hasFirstDraft;

      if (activeTab) syncDraftDropdown(activeTab.vertical);
      if (hasFirstDraft && activeTab) {
        const outBox = findOutputBox(activeTab.section);
        const host = getOrCreateDeckHost(activeTab.section, outBox);
        host.classList.remove("hidden");
      }

      if (statusEl && !isRunning) {
        statusEl.textContent = hasFirstDraft
          ? `Carousel ready (${bucket.list.length} draft${bucket.list.length > 1 ? "s" : ""}) · Click "Generate 4 Drafts" for 4 variations`
          : 'Carousel mode · Enter Slides, Hook:, Text: and click Quick Refine first';
      }
    } else {
      seedBtn.textContent = origSeedText;
      seedBtn.title = origSeedTitle;
      seedBtn.disabled = nativeSeedDisabled;
      if (draftSelect) {
        if (nativeDraftOptionsHtml) draftSelect.innerHTML = nativeDraftOptionsHtml;
        draftSelect.disabled = nativeDraftSelectDisabled;
      }
      if (statusEl) statusEl.textContent = origStatusText;
    }
  }

  async function runQuickRefineCarousel(triggerBtn) {
    if (isRunning) return;
    const activeTab = getActiveTabInfo();
    if (!activeTab) return;

    const outBox = findOutputBox(activeTab.section);
    const host = getOrCreateDeckHost(activeTab.section, outBox);
    const spec = readAndValidateInputs(host);
    if (!spec) return;

    const briefSummary = collectBriefSummary(activeTab.section, outBox);
    if (!briefSummary) {
      host.classList.remove("hidden");
      host.innerHTML = `<div class="ctc-car-msg is-err">Enter your brief, prompt, or copy in the ${esc(activeTab.vertical)} box first.</div>`;
      return;
    }

    isRunning = true;
    const prevBtnText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Refining Carousel…";
    }
    seedBtn.disabled = true;
    if (statusEl) statusEl.textContent = `Generating Carousel Draft 1 (${spec.totalSlides} slides)…`;
    setOutputBoxText(outBox, `Generating Carousel Draft 1 (1 Hook max ${spec.hookChars} chars + ${spec.totalSlides - 1} Text slides max ${spec.textChars} chars)…`);
    host.classList.remove("hidden");
    host.innerHTML = `<div class="ctc-car-msg">Gemma 4 generating Carousel Draft 1${activeTab.vertical === "finance" ? " + running Finance research & fact-check" : ""}…</div>`;

    try {
      const data = await requestCarousel({
        vertical: activeTab.vertical,
        totalSlides: spec.totalSlides,
        hookChars: spec.hookChars,
        textChars: spec.textChars,
        briefSummary
      });
      data.label = "Quick Refine (Draft 1)";
      const bucket = draftsByVertical[activeTab.vertical];
      bucket.list = [data];
      bucket.selectedIdx = 0;
      bucket.lastSpec = { ...spec, briefSummary };

      renderCarouselDraft(activeTab.section, outBox, data);
      syncDraftDropdown(activeTab.vertical);
      if (statusEl) statusEl.textContent = 'Carousel Draft 1 ready · Click "Generate 4 Drafts" for 4 variations';
    } catch (err) {
      setOutputBoxText(outBox, `Carousel error: ${err?.message || err}`);
      host.innerHTML = `<div class="ctc-car-msg is-err">Carousel generation failed: ${esc(err?.message || err)}</div>`;
      if (statusEl) statusEl.textContent = "Carousel generation failed";
    } finally {
      isRunning = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = prevBtnText;
      }
      syncCarouselToolbar();
    }
  }

  async function runGenerate4CarouselDrafts() {
    if (isRunning) return;
    const activeTab = getActiveTabInfo();
    if (!activeTab) return;

    const bucket = draftsByVertical[activeTab.vertical];
    const outBox = findOutputBox(activeTab.section);
    const host = getOrCreateDeckHost(activeTab.section, outBox);
    const spec = readAndValidateInputs(host);
    if (!spec) return;

    const briefSummary = collectBriefSummary(activeTab.section, outBox) || bucket?.lastSpec?.briefSummary || "";
    if (!briefSummary) {
      host.classList.remove("hidden");
      host.innerHTML = `<div class="ctc-car-msg is-err">Run Quick Refine first with your brief or copy.</div>`;
      return;
    }

    isRunning = true;
    seedBtn.disabled = true;
    seedBtn.textContent = "Generating 4 Drafts…";
    if (statusEl) statusEl.textContent = "Generating 4 carousel variations (2 at a time)…";
    host.classList.remove("hidden");
    host.innerHTML = `<div class="ctc-car-msg">Generating 4 distinct carousel drafts (batch 1 of 2)…</div>`;

    try {
      const results = [];
      for (let i = 0; i < VARIATION_ANGLES.length; i += 2) {
        const batch = VARIATION_ANGLES.slice(i, i + 2);
        host.innerHTML = `<div class="ctc-car-msg">Generating 4 distinct carousel drafts (batch ${i / 2 + 1} of 2)…</div>`;
        const settled = await Promise.allSettled(
          batch.map((v) =>
            requestCarousel({
              vertical: activeTab.vertical,
              totalSlides: spec.totalSlides,
              hookChars: spec.hookChars,
              textChars: spec.textChars,
              briefSummary,
              variationAngle: v.directive
            }).then((d) => ({ ...d, label: v.label }))
          )
        );
        for (const item of settled) {
          if (item.status === "fulfilled") results.push(item.value);
        }
      }

      if (!results.length) {
        throw new Error("All 4 draft requests failed. Please retry.");
      }

      const quickRefineDraft = bucket.list[0] && /quick refine/i.test(bucket.list[0].label || "") ? [bucket.list[0]] : [];
      bucket.list = [...quickRefineDraft, ...results];
      bucket.selectedIdx = quickRefineDraft.length;

      syncDraftDropdown(activeTab.vertical);
      renderCarouselDraft(activeTab.section, outBox, bucket.list[bucket.selectedIdx]);
      if (statusEl) statusEl.textContent = `${results.length} carousel drafts ready · Switch drafts using the dropdown`;
    } catch (err) {
      host.innerHTML = `<div class="ctc-car-msg is-err">Generate 4 Drafts failed: ${esc(err?.message || err)}</div>`;
      if (statusEl) statusEl.textContent = "Generate 4 Drafts failed";
    } finally {
      isRunning = false;
      seedBtn.textContent = origSeedText;
      syncCarouselToolbar();
    }
  }

  function wireOptionBBar() {
    if (wired) return true;
    modeSelect = document.getElementById("waOptBMode");
    seedBtn = document.getElementById("waOptBSeedBtn");
    draftSelect = document.getElementById("waOptBDraftSelect");
    statusEl = document.getElementById("waOptBStatus");
    if (!modeSelect || !seedBtn) return false;

    wired = true;
    origSeedText = seedBtn.textContent || "Generate 4 Drafts";
    origSeedTitle = seedBtn.title || "";
    origStatusText = statusEl ? statusEl.textContent : "";
    nativeSeedDisabled = seedBtn.disabled;
    if (draftSelect) {
      nativeDraftSelectDisabled = draftSelect.disabled;
      nativeDraftOptionsHtml = draftSelect.innerHTML;
    }

    if (![...modeSelect.options].some((o) => o.value === "carousel")) {
      const opt = document.createElement("option");
      opt.value = "carousel";
      opt.textContent = "Carousel";
      modeSelect.appendChild(opt);
    }

    controls = document.createElement("div");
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

    slidesInput = controls.querySelector("[data-car-slides]");
    hookCharsInput = controls.querySelector("[data-car-hook-chars]");
    textCharsInput = controls.querySelector("[data-car-text-chars]");
    splitEl = controls.querySelector("[data-car-split]");

    slidesInput.addEventListener("input", () => {
      const n = Math.floor(Number(slidesInput.value));
      splitEl.textContent = Number.isFinite(n) && n >= 2 ? `1 hook + ${n - 1} text` : "";
    });

    const seedObs = new MutationObserver(() => {
      if (modeSelect.value !== "carousel") {
        nativeSeedDisabled = seedBtn.disabled;
      } else {
        const activeTab = getActiveTabInfo();
        const hasFirst = activeTab && draftsByVertical[activeTab.vertical]?.list.length > 0;
        const shouldBeDisabled = isRunning || !hasFirst;
        if (seedBtn.disabled !== shouldBeDisabled) seedBtn.disabled = shouldBeDisabled;
      }
    });
    seedObs.observe(seedBtn, { attributes: true, attributeFilter: ["disabled"] });

    modeSelect.addEventListener("change", () => {
      if (modeSelect.value !== "carousel" && draftSelect) {
        nativeDraftSelectDisabled = draftSelect.disabled;
      }
      syncCarouselToolbar();
    });

    document.addEventListener(
      "click",
      (e) => {
        if (!modeSelect || modeSelect.value !== "carousel") return;
        const btn = e.target?.closest?.("button");
        if (!btn) return;
        const text = (btn.textContent || "").trim();
        if (!/quick\s*refine|run\s*ai\s*refine/i.test(text)) return;
        const inVertical = TAB_MAP.some((t) => btn.closest(`#${t.id}`));
        if (!inVertical) return;

        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();
        runQuickRefineCarousel(btn);
      },
      true
    );

    seedBtn.addEventListener(
      "click",
      (e) => {
        if (modeSelect.value !== "carousel") return;
        e.preventDefault();
        e.stopImmediatePropagation();
        runGenerate4CarouselDrafts();
      },
      true
    );

    if (draftSelect) {
      draftSelect.addEventListener(
        "change",
        (e) => {
          if (modeSelect.value !== "carousel") return;
          e.stopImmediatePropagation();
          const activeTab = getActiveTabInfo();
          if (!activeTab) return;
          const bucket = draftsByVertical[activeTab.vertical];
          const idx = Number(draftSelect.value);
          if (bucket && bucket.list[idx]) {
            bucket.selectedIdx = idx;
            const outBox = findOutputBox(activeTab.section);
            renderCarouselDraft(activeTab.section, outBox, bucket.list[idx]);
          }
        },
        true
      );
    }

    document.addEventListener("click", (e) => {
      if (e.target?.closest?.("button, [role='tab']")) {
        setTimeout(syncCarouselToolbar, 30);
      }
    });

    syncCarouselToolbar();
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
