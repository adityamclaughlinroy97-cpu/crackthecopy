/* finance-research.js — Shared Finance Evidence card renderer, freshness badge,
   real-time link-vs-stat input detector, and separate Use Link / Use Stat / Use Both buttons */
(() => {
  if (window.__ctcFinanceResearchV1) return;
  window.__ctcFinanceResearchV1 = true;

  let isUpdatingDom = false;
  let lastMainSource = { stat: "", source: "", as_of: "", url: "" };
  let lastResearch = null;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectStyles() {
    if (document.getElementById("ctc-fin-research-styles")) return;
    const style = document.createElement("style");
    style.id = "ctc-fin-research-styles";
    style.textContent = `
      .ctc-fin-detect-pill {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.4rem;
        margin-top: 0.4rem;
        padding: 0.25rem 0.6rem;
        border-radius: 6px;
        border: 1px solid var(--border, rgba(128,128,160,0.32));
        background: var(--surface-2, rgba(128,128,160,0.08));
        font-size: 0.74rem;
        color: var(--ink-muted, #4b5563);
      }
      .ctc-fin-freshness-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.16rem 0.5rem;
        border-radius: 999px;
        border: 1px solid var(--accent, #2e6f40);
        font-size: 0.7rem;
        font-weight: 700;
        color: var(--accent, #2e6f40);
        white-space: nowrap;
      }
      .ctc-fin-freshness-badge.is-warn {
        border-color: #d97706;
        color: #b45309;
      }
      .ctc-fin-extra-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.45rem;
        padding: 0.42rem 0;
        border-bottom: 1px dashed var(--border, rgba(128,128,160,0.2));
      }
      .ctc-fin-extra-row:last-child { border-bottom: none; }
      .ctc-fin-btn-group {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 0.35rem;
        flex-shrink: 0;
      }
    `;
    document.head.appendChild(style);
  }

  function classifyInput(mode, val) {
    if (mode !== "add-stat") return "none";
    const raw = String(val || "").trim();
    if (!raw) return "auto-live";
    const m = raw.match(/https?:\/\/[^\s)>"']+/i);
    const hasUrl = Boolean(m);
    const rest = m ? raw.replace(m[0], " ").replace(/^[\s\-–—:|,;()]+|[\s\-–—:|,;()]+$/g, "").trim() : raw;
    if (hasUrl && rest) return "stat-and-link";
    if (hasUrl) return "link-only";
    return "stat-only";
  }

  function readParams() {
    const region = document.getElementById("fin-country")?.value || "India";
    const activeBtn = document.querySelector("[data-fin-mode].active");
    const mode = activeBtn?.dataset?.finMode === "add-stat" ? "add-stat" : "idea-only";
    const statInput = mode === "add-stat" ? (document.getElementById("fin-stat-input")?.value || "").trim() : "";
    return { financeRegion: region, financeMode: mode, financeStatInput: statInput };
  }

  async function copyText(text, btn) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = prev; }, 1200);
      }
    } catch (_) {}
  }

  function formatStatValue(src) {
    const stat = String(src?.stat || src?.snippet || src?.title || "").trim();
    if (!stat) return "";
    const meta = [src?.source, src?.as_of || src?.pubDate].filter((x) => x && !/^user cited stat$/i.test(x)).join(", ");
    return meta ? `${stat} (Source: ${meta})` : stat;
  }

  function feedToStatBox(src, kind) {
    const url = String(src?.url || "").trim();
    const validUrl = /^https?:\/\//i.test(url) ? url : "";
    const statVal = formatStatValue(src);

    let nextValue = "";
    if (kind === "link") {
      nextValue = validUrl;
    } else if (kind === "stat") {
      nextValue = statVal;
    } else if (kind === "both") {
      nextValue = statVal && validUrl ? `${statVal} — ${validUrl}` : (statVal || validUrl);
    }
    if (!nextValue) return;

    const addStatBtn = document.querySelector('[data-fin-mode="add-stat"]');
    if (addStatBtn && !addStatBtn.classList.contains("active")) addStatBtn.click();

    const wrap = document.getElementById("fin-stat-wrap");
    if (wrap) wrap.classList.remove("hidden");

    const inp = document.getElementById("fin-stat-input");
    if (inp) {
      inp.value = nextValue;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      updateDetectorPill();
      inp.focus();
      inp.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function readDomMainSource() {
    const statEl = document.getElementById("fin-stat-text");
    const urlEl = document.getElementById("fin-stat-url");
    const metaEl = document.getElementById("fin-stat-meta");
    const hrefAttr = urlEl?.getAttribute("href") || "";
    const validUrl = /^https?:\/\//i.test(hrefAttr) ? hrefAttr : "";
    const metaParts = (metaEl?.textContent || "").split("·").map((s) => s.trim()).filter(Boolean);
    return {
      stat: (statEl?.textContent || "").trim(),
      url: validUrl,
      source: metaParts[2] || metaParts[1] || "",
      as_of: metaParts[1] || ""
    };
  }

  function ensureMainStatButtons() {
    const actionsEl = document.getElementById("fin-stat-actions");
    if (!actionsEl) return;

    const src = lastMainSource.stat || lastMainSource.url ? lastMainSource : readDomMainSource();
    const hasUrl = /^https?:\/\//i.test(src.url || "");
    const hasStat = Boolean(src.stat);

    const copyBtn = document.getElementById("fin-copy-main-url");
    const linkBtn = document.getElementById("fin-feed-main-url");
    if (copyBtn) copyBtn.classList.toggle("hidden", !hasUrl);
    if (linkBtn) {
      linkBtn.textContent = "Use Link";
      linkBtn.title = "Insert ONLY the URL into the stat box (Worker fetches page content)";
      linkBtn.classList.toggle("hidden", !hasUrl);
    }

    let statBtn = document.getElementById("ctc-feed-main-stat");
    if (!statBtn) {
      statBtn = document.createElement("button");
      statBtn.id = "ctc-feed-main-stat";
      statBtn.type = "button";
      statBtn.className = "btn btn-outline btn-sm";
      statBtn.textContent = "Use Stat";
      statBtn.title = "Insert ONLY the cited stat text & source into the stat box";
      statBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = lastMainSource.stat ? lastMainSource : readDomMainSource();
        feedToStatBox(cur, "stat");
      });
      actionsEl.appendChild(statBtn);
    }
    statBtn.classList.toggle("hidden", !hasStat);

    let bothBtn = document.getElementById("ctc-feed-main-both");
    if (!bothBtn) {
      bothBtn = document.createElement("button");
      bothBtn.id = "ctc-feed-main-both";
      bothBtn.type = "button";
      bothBtn.className = "btn btn-outline btn-sm";
      bothBtn.textContent = "Use Both";
      bothBtn.title = "Insert both the cited stat text and its URL";
      bothBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = lastMainSource.stat || lastMainSource.url ? lastMainSource : readDomMainSource();
        feedToStatBox(cur, "both");
      });
      actionsEl.appendChild(bothBtn);
    }
    bothBtn.classList.toggle("hidden", !(hasStat && hasUrl));

    if (hasStat || hasUrl) {
      actionsEl.classList.remove("hidden");
    }
  }

  function ensureFreshnessBadge(meta) {
    const metaEl = document.getElementById("fin-stat-meta");
    if (!metaEl) return;
    let badge = document.getElementById("ctc-fin-freshness-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.id = "ctc-fin-freshness-badge";
      badge.className = "ctc-fin-freshness-badge";
      metaEl.insertAdjacentElement("beforebegin", badge);
    }
    const label = meta?.dataFreshness || "";
    if (!label) {
      badge.classList.add("hidden");
      return;
    }
    badge.classList.remove("hidden");
    badge.textContent = label;
    const isWarn = /pre-|blocked|redirect|memory/i.test(label) || /blocked|redirect/i.test(meta?.urlFetchStatus || "");
    badge.classList.toggle("is-warn", isWarn);
  }

  function renderExtraSources(sources) {
    const extraEl = document.getElementById("fin-extra-sources");
    if (!extraEl) return;
    if (!Array.isArray(sources) || !sources.length) {
      extraEl.innerHTML = "";
      return;
    }
    extraEl.innerHTML = `
      <div class="fl" style="margin:0 0 0.35rem 0;font-size:0.75rem;">Additional Live Sources</div>
      ${sources.map((s, idx) => `
        <div class="ctc-fin-extra-row" data-ctc-src-row="${idx}">
          <div style="min-width:200px;flex:1 1 240px;">
            <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="font-size:0.82rem;color:var(--accent);font-weight:600;word-break:break-word;">
              ${esc(s.title)}${s.source && s.source !== s.title ? ` (${esc(s.source)})` : ""}
            </a>
            ${s.pubDate ? `<span class="mono" style="margin-left:0.4rem;font-size:0.7rem;color:var(--ink-muted);">${esc(s.pubDate)}</span>` : ""}
          </div>
          <div class="ctc-fin-btn-group">
            <button type="button" class="btn btn-outline btn-sm" data-ctc-src-copy="${idx}">Copy Link</button>
            <button type="button" class="btn btn-outline btn-sm" data-ctc-src-link="${idx}">Use Link</button>
            <button type="button" class="btn btn-outline btn-sm" data-ctc-src-stat="${idx}">Use Stat</button>
            <button type="button" class="btn btn-outline btn-sm" data-ctc-src-both="${idx}">Use Both</button>
          </div>
        </div>
      `).join("")}
    `;

    extraEl.querySelectorAll("[data-ctc-src-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = sources[Number(btn.dataset.ctcSrcCopy)];
        if (s?.url) copyText(s.url, btn);
      });
    });
    extraEl.querySelectorAll("[data-ctc-src-link]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = sources[Number(btn.dataset.ctcSrcLink)];
        if (s) feedToStatBox(s, "link");
      });
    });
    extraEl.querySelectorAll("[data-ctc-src-stat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = sources[Number(btn.dataset.ctcSrcStat)];
        if (s) feedToStatBox(s, "stat");
      });
    });
    extraEl.querySelectorAll("[data-ctc-src-both]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = sources[Number(btn.dataset.ctcSrcBoth)];
        if (s) feedToStatBox(s, "both");
      });
    });
  }

  function enhanceNativeExtraRows() {
    const extraEl = document.getElementById("fin-extra-sources");
    if (!extraEl || extraEl.querySelector("[data-ctc-src-row]")) return;
    const links = [...extraEl.querySelectorAll("a[href^='http']")];
    links.forEach((a) => {
      if (a.closest("[data-ctc-src-row], [data-ctc-enhanced-row]")) return;
      const row = a.parentElement;
      if (!row || row === extraEl) return;
      row.setAttribute("data-ctc-enhanced-row", "1");
      const srcObj = {
        url: a.getAttribute("href") || "",
        title: (a.textContent || "").trim(),
        stat: (a.textContent || "").trim(),
        source: ""
      };
      if (!row.querySelector("[data-ctc-enh-stat]")) {
        const bStat = document.createElement("button");
        bStat.type = "button";
        bStat.className = "btn btn-outline btn-sm";
        bStat.dataset.ctcEnhStat = "1";
        bStat.textContent = "Use Stat";
        bStat.addEventListener("click", () => feedToStatBox(srcObj, "stat"));

        const bBoth = document.createElement("button");
        bBoth.type = "button";
        bBoth.className = "btn btn-outline btn-sm";
        bBoth.dataset.ctcEnhBoth = "1";
        bBoth.textContent = "Use Both";
        bBoth.addEventListener("click", () => feedToStatBox(srcObj, "both"));

        const targetGroup = row.querySelector(".fin-src-actions") || row;
        targetGroup.appendChild(bStat);
        targetGroup.appendChild(bBoth);
      }
    });
  }

  function renderEvidence(research) {
    if (!research) return;
    lastResearch = research;
    isUpdatingDom = true;
    try {
      const card = document.getElementById("fin-evidence-card");
      const factBox = document.getElementById("fin-fact-inline");
      const metaEl = document.getElementById("fin-stat-meta");
      const textEl = document.getElementById("fin-stat-text");
      const urlEl = document.getElementById("fin-stat-url");
      const verdictEl = document.getElementById("fin-verdict-badge");

      if (verdictEl && research.verdict) verdictEl.textContent = research.verdict;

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
      const st = research.suggestedStat || {};
      const hasStat = Boolean(st.stat || st.url);
      const hasFact = Boolean(research.factCorrection);
      const hasExtra = Array.isArray(research.additionalSources) && research.additionalSources.length > 0;
      if (!hasStat && !hasFact && !hasExtra) return;

      card.classList.remove("hidden");
      lastMainSource = {
        stat: String(st.stat || "").trim(),
        source: String(st.source || "").trim(),
        as_of: String(st.as_of || "").trim(),
        url: /^https?:\/\//i.test(st.url || "") ? st.url.trim() : ""
      };
      window.__ctcLatestFinSource = lastMainSource;

      if (factBox) {
        if (hasFact) {
          const prefix = research.lateralEnrichmentUsed
            ? "Lateral Enrichment & Fact Note: "
            : "Fact-Check & Retrieval Note: ";
          factBox.innerHTML = `<strong>${esc(prefix)}</strong>${esc(research.factCorrection)}`;
          factBox.classList.remove("hidden");
        } else {
          factBox.classList.add("hidden");
        }
      }

      if (metaEl) {
        metaEl.textContent = [st.region || research.region, st.as_of, st.source].filter(Boolean).join(" · ");
      }
      ensureFreshnessBadge(research.researchMeta || null);

      if (textEl) {
        textEl.textContent = st.stat || (st.url ? "Reference source matched to your Market Region." : "");
      }
      if (urlEl) {
        if (lastMainSource.url) {
          urlEl.href = lastMainSource.url;
          urlEl.textContent = st.source ? `${st.source} — ${lastMainSource.url}` : lastMainSource.url;
          urlEl.classList.remove("hidden");
        } else {
          urlEl.href = "#";
          urlEl.textContent = "";
          urlEl.classList.add("hidden");
        }
      }

      ensureMainStatButtons();
      renderExtraSources(research.additionalSources || []);
    } finally {
      setTimeout(() => { isUpdatingDom = false; }, 0);
    }
  }

  function updateDetectorPill() {
    const inp = document.getElementById("fin-stat-input");
    if (!inp) return;
    let pill = document.getElementById("ctc-fin-detect-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "ctc-fin-detect-pill";
      pill.className = "ctc-fin-detect-pill";
      inp.insertAdjacentElement("afterend", pill);
    }
    const { financeMode, financeStatInput } = readParams();
    const kind = classifyInput(financeMode, financeStatInput);
    const messages = {
      "auto-live": "<strong>Detected: Empty (Auto Live Lookup)</strong> · Pulls dated 2025–2026 RSS news for your Market Region.",
      "link-only": "<strong>Detected: Link Only</strong> · Worker fetches page text/stats directly (warns if blocked or paywalled).",
      "stat-only": "<strong>Detected: Cited Stat Only</strong> · Preserves your exact figure &amp; attribution (no unverified URL added).",
      "stat-and-link": "<strong>Detected: Cited Stat + Link</strong> · Anchors your figure and cross-checks the fetched page."
    };
    pill.innerHTML = messages[kind] || "";
    pill.classList.toggle("hidden", kind === "none");
  }

  function init() {
    injectStyles();
    updateDetectorPill();

    const inp = document.getElementById("fin-stat-input");
    if (inp) {
      inp.addEventListener("input", updateDetectorPill);
      inp.addEventListener("change", updateDetectorPill);
    }
    document.querySelectorAll("[data-fin-mode]").forEach((b) => {
      b.addEventListener("click", () => setTimeout(updateDetectorPill, 20));
    });

    // Capture-phase override so main card buttons never read stale closure values
    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("#fin-feed-main-url, #fin-copy-main-url");
      if (!btn) return;
      const cur = lastMainSource.stat || lastMainSource.url ? lastMainSource : readDomMainSource();
      if (!cur.url && btn.id === "fin-feed-main-url") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (btn.id === "fin-feed-main-url") {
        feedToStatBox(cur, "link");
      } else {
        copyText(cur.url, btn);
      }
    }, true);

    // Upgrade #fin-evidence-card even when updated by native Finance Rewrite handler
    const card = document.getElementById("fin-evidence-card");
    if (card) {
      const obs = new MutationObserver(() => {
        if (isUpdatingDom) return;
        isUpdatingDom = true;
        try {
          lastMainSource = readDomMainSource();
          window.__ctcLatestFinSource = lastMainSource;
          ensureMainStatButtons();
          enhanceNativeExtraRows();
        } finally {
          setTimeout(() => { isUpdatingDom = false; }, 0);
        }
      });
      obs.observe(card, { childList: true, subtree: true, characterData: true });
    }
  }

  window.__ctcFinanceResearch = {
    readParams,
    classifyInput,
    feedToStatBox,
    renderEvidence,
    getLastResearch: () => lastResearch
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
