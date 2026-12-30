/* generate-mode.js — Rewrite | Generate toggle + Quick Refine + Generate 4 Drafts (Long-Form & 7 Hooks)
   + AI Edit Output bar + Undo + structured Finance live research grounding */
(() => {
  if (window.__ctcGenerateToggleV6Mounted) return;
  window.__ctcGenerateToggleV6Mounted = true;

  const DEFAULT_WORKER = "https://crackthecopy-proxy.aditya-mclaughlin-roy-97.workers.dev";
  const VERTICALS = [
    { key: "finance", sectionId: "tab-finance" },
    { key: "medicine", sectionId: "tab-medical" },
    { key: "fashion", sectionId: "tab-fashion" }
  ];
  const VARIATION_ANGLES = [
    { label: "Draft 2 · Contrarian", directive: "Open with a sharp contrarian or myth-busting angle and prove it cleanly." },
    { label: "Draft 3 · Story / Scenario", directive: "Anchor the piece in a relatable real-world scenario before landing the core takeaway." },
    { label: "Draft 4 · Principle Breakdown", directive: "Frame the message around one crisp foundational principle unpacked with concrete clarity." },
    { label: "Draft 5 · Direct Playbook", directive: "Lead with a direct practical hook and give immediately usable steps or takeaways." }
  ];
  const stateByVertical = {};

  const PROMPT_PLACEHOLDERS = {
    finance: "Prompt: describe the finance post, angle, product, audience, or market insight you want generated...",
    medicine: "Prompt: describe the medical/wellness topic, audience, and message to generate (readability scores the output below, not this prompt)...",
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

  function readFinanceParams() {
    if (window.__ctcFinanceResearch?.readParams) {
      return window.__ctcFinanceResearch.readParams();
    }
    const region = document.getElementById("fin-country")?.value || "India";
    const activeBtn = document.querySelector("[data-fin-mode].active");
    const mode = activeBtn?.dataset?.finMode === "add-stat" ? "add-stat" : "idea-only";
    const statInput = mode === "add-stat" ? (document.getElementById("fin-stat-input")?.value || "").trim() : "";
    return { financeRegion: region, financeMode: mode, financeStatInput: statInput };
  }

  function getActiveVerticalState() {
    for (const cfg of VERTICALS) {
      const el = document.getElementById(cfg.sectionId);
      if (el && !el.classList.contains("hidden") && el.offsetParent !== null) {
        return stateByVertical[cfg.key] || null;
      }
    }
    for (const cfg of VERTICALS) {
      const el = document.getElementById(cfg.sectionId);
      if (el && !el.classList.contains("hidden")) {
        return stateByVertical[cfg.key] || null;
      }
    }
    return null;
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
      color = "var(--accent, #2e6f40)";
    }
    return { wordCount, sentenceCount, ease, grade, band, color };
  }

  function findOutputBox(section) {
    const direct = section.querySelector(
      "#fin-out, #fin-output, #med-out, #med-output, #fash-out, #fash-output, [id$='-output'], [id$='-out'], .copy-output, .output-box"
    );
    if (direct && !direct.closest(".ctc-car-deck, .ctc-ai-edit-bar")) return direct;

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
    const textareas = [...section.querySelectorAll("textarea")].filter(
      (ta) => !ta.closest(".ctc-car-deck, .ctc-ai-edit-bar")
    );
    return textareas[1] || null;
  }

  function getOutputText(outBox) {
    if (!outBox) return "";
    if (outBox.tagName === "TEXTAREA" || outBox.tagName === "INPUT") return (outBox.value || "").trim();
    return (outBox.innerText || outBox.textContent || "").trim();
  }

  function setOutputText(outBox, text) {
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

  function injectStyles() {
    if (document.getElementById("ctc-gen-mode-styles")) return;
    const style = document.createElement("style");
    style.id = "ctc-gen-mode-styles";
    style.textContent = `
      .ctc-mode-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; margin-bottom: 0.65rem; }
      .ctc-mode-pill {
        display: inline-flex; padding: 3px; border-radius: 9px;
        border: 1px solid var(--border, rgba(128,128,160,0.35));
        background: var(--surface-2, rgba(128,128,160,0.08)); gap: 3px;
      }
      .ctc-mode-pill button {
        border: none; background: transparent; color: var(--ink-muted, #6b7280);
        padding: 0.32rem 0.78rem; border-radius: 6px; font-size: 0.82rem; font-weight: 600; cursor: pointer;
      }
      .ctc-mode-pill button.is-active { background: var(--accent, #2e6f40); color: #ffffff; }
      .ctc-mode-hint { font-size: 0.78rem; color: var(--ink-muted, #6b7280); }
      .ctc-ai-edit-bar {
        margin-top: 0.75rem; padding: 0.75rem 0.85rem;
        border: 1px solid var(--border, rgba(128,128,160,0.32)); border-radius: 10px;
        background: var(--surface-2, rgba(128,128,160,0.06));
        display: flex; flex-direction: column; gap: 0.5rem;
      }
      .ctc-ai-edit-bar.hidden { display: none !important; }
      .ctc-ai-edit-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
      .ctc-ai-edit-input {
        flex: 1 1 260px; min-width: 200px; padding: 0.5rem 0.7rem; border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.38));
        background: var(--surface, #ffffff); color: var(--ink, inherit); font-size: 0.88rem; font-family: inherit;
      }
      .ctc-ai-edit-status { font-size: 0.78rem; color: var(--ink-muted, #6b7280); }
      .ctc-ai-edit-status.is-err { color: #ef4444; }
      .ctc-med-readability-bar {
        margin-top: 0.5rem; padding: 0.5rem 0.75rem; border-radius: 8px;
        border: 1px solid var(--border, rgba(128,128,160,0.28));
        background: var(--surface-2, rgba(128,128,160,0.06));
        display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; font-size: 0.78rem;
      }
      .ctc-med-readability-bar.hidden { display: none !important; }
      .ctc-prompt-readability-muted { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  function collectContextMeta(section, primaryTa, outBox) {
    const lines = [];
    section.querySelectorAll("select, input[type='text'], input[type='search']").forEach((el) => {
      if (el === primaryTa || el === outBox || el.id === "waOptBMode" || el.id === "waOptBDraftSelect" || el.id === "fin-stat-input") return;
      if (el.closest(".ctc-car-controls, .ctc-car-deck, .ctc-mode-bar, .ctc-ai-edit-bar")) return;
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

  function syncOptBForGen(st) {
    const modeSel = document.getElementById("waOptBMode");
    if (modeSel && modeSel.value === "carousel") return;
    const seedBtn = document.getElementById("waOptBSeedBtn");
    const draftSel = document.getElementById("waOptBDraftSelect");
    const statusEl = document.getElementById("waOptBStatus");
    if (!st || !st.ownsOptB) return;

    if (draftSel) {
      if (st.genDrafts.length) {
        draftSel.innerHTML = st.genDrafts
          .map((d, i) => `<option value="${i}">${esc(d.label || `Draft ${i + 1}`)}</option>`)
          .join("");
        draftSel.value = String(st.selectedDraftIdx);
        draftSel.disabled = false;
      } else {
        draftSel.innerHTML = `<option value="">Run Quick Refine first</option>`;
        draftSel.disabled = true;
      }
    }
    if (seedBtn) {
      seedBtn.disabled = st.isRunning || !st.lastGenSpec;
    }
    if (statusEl && !st.isRunning && st.genDrafts.length) {
      statusEl.textContent = st.genDrafts.length > 1
        ? `${st.genDrafts.length} drafts ready in dropdown (Generate Mode)`
        : 'Draft 1 ready · Click "Generate 4 Drafts" for 4 variations';
    }
  }

  function updateMedicineReadability(st) {
    if (st.vertical !== "medicine" || !st.readabilityBar || !st.outBox) return;
    const stats = computeReadability(getOutputText(st.outBox));
    if (!stats) {
      st.readabilityBar.innerHTML = `<span style="color:var(--ink-muted);">Output Readability: run Quick Refine or Edit with AI to score the generated copy.</span>`;
      return;
    }
    st.readabilityBar.innerHTML = `
      <strong>Generated Output Readability:</strong>
      <span class="badge" style="color:${stats.color};border-color:${stats.color};">${esc(stats.band)}</span>
      <span class="mono">Grade ${stats.grade}</span>
      <span class="mono">Flesch Ease ${stats.ease}/100</span>
      <span class="mono" style="color:var(--ink-muted);">${stats.wordCount} words · ${stats.sentenceCount} sentences</span>
    `;
  }

  async function runQuickRefineGenerate(vertical, triggerBtn) {
    const st = stateByVertical[vertical];
    if (!st || st.isRunning) return;

    const promptText = (st.primaryTa?.value || "").trim();
    if (!promptText) {
      if (st.editStatus) {
        st.editStatus.classList.add("is-err");
        st.editStatus.textContent = "Enter a prompt above before clicking Quick Refine.";
      }
      st.primaryTa?.focus();
      return;
    }

    const modeSel = document.getElementById("waOptBMode");
    const modeValue = modeSel?.value || "long";
    const formatMode = modeSel
      ? (modeSel.options[modeSel.selectedIndex]?.textContent?.trim() || modeValue)
      : "Long-Form Editorial";
    const contextMeta = collectContextMeta(st.section, st.primaryTa, st.outBox);
    const finParams = vertical === "finance" ? readFinanceParams() : {};

    st.isRunning = true;
    const prevText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Generating…";
    }
    const seedBtn = document.getElementById("waOptBSeedBtn");
    const statusEl = document.getElementById("waOptBStatus");
    if (seedBtn) seedBtn.disabled = true;
    if (statusEl) statusEl.textContent = `Generating Draft 1 (${formatMode})…`;

    setOutputText(st.outBox, `Generating ${vertical} copy${vertical === "finance" ? " + fetching live feeds & URL context" : ""}…`);
    if (st.editStatus) {
      st.editStatus.classList.remove("is-err");
      st.editStatus.textContent = "Gemma 4 generating copy…";
    }

    try {
      const resp = await fetch(`${getWorkerBase()}/optionb/generate-vertical`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vertical,
          prompt: promptText,
          formatMode,
          contextMeta,
          draftCount: 1,
          ...finParams
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !Array.isArray(data.drafts) || !data.drafts[0]?.text) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
      const firstText = data.drafts[0].text;
      st.editHistory = [];
      if (st.undoBtn) st.undoBtn.disabled = true;
      st.ownsOptB = true;
      st.lastGenSpec = { prompt: promptText, formatMode, modeValue, contextMeta, finParams };
      st.genDrafts = [{ label: "Draft 1 (Quick Refine)", text: firstText }];
      st.selectedDraftIdx = 0;

      setOutputText(st.outBox, firstText);
      if (vertical === "finance" && data.financeResearch && window.__ctcFinanceResearch?.renderEvidence) {
        window.__ctcFinanceResearch.renderEvidence(data.financeResearch);
      }
      updateMedicineReadability(st);
      if (st.editStatus) {
        const fresh = data.financeResearch?.researchMeta?.dataFreshness;
        st.editStatus.classList.remove("is-err");
        st.editStatus.textContent = fresh
          ? `Ready (${fresh}) · Edit below with AI or click Generate 4 Drafts above.`
          : "Ready · Edit below with AI or click Generate 4 Drafts above.";
      }
    } catch (err) {
      setOutputText(st.outBox, `Generation failed: ${err?.message || err}`);
      if (st.editStatus) {
        st.editStatus.classList.add("is-err");
        st.editStatus.textContent = `Generation failed: ${err?.message || err}`;
      }
      if (statusEl) statusEl.textContent = "Generation failed";
    } finally {
      st.isRunning = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = prevText;
      }
      syncOptBForGen(st);
    }
  }

  async function runGenerate4InGenMode(vertical) {
    const st = stateByVertical[vertical];
    if (!st || st.isRunning || !st.lastGenSpec) return;

    const modeSel = document.getElementById("waOptBMode");
    const formatMode = modeSel
      ? (modeSel.options[modeSel.selectedIndex]?.textContent?.trim() || st.lastGenSpec.formatMode)
      : st.lastGenSpec.formatMode;
    const promptText = (st.primaryTa?.value || "").trim() || st.lastGenSpec.prompt;
    const contextMeta = collectContextMeta(st.section, st.primaryTa, st.outBox) || st.lastGenSpec.contextMeta;
    const finParams = vertical === "finance" ? readFinanceParams() : {};

    const seedBtn = document.getElementById("waOptBSeedBtn");
    const statusEl = document.getElementById("waOptBStatus");
    const prevSeedText = seedBtn ? seedBtn.textContent : "Generate 4 Drafts";

    st.isRunning = true;
    if (seedBtn) {
      seedBtn.disabled = true;
      seedBtn.textContent = "Generating 4 Drafts…";
    }
    if (statusEl) statusEl.textContent = `Generating 4 ${formatMode} drafts (batch 1 of 2)…`;

    const newDrafts = [];
    try {
      for (let i = 0; i < VARIATION_ANGLES.length; i += 2) {
        const batch = VARIATION_ANGLES.slice(i, i + 2);
        if (statusEl) statusEl.textContent = `Generating 4 ${formatMode} drafts (batch ${i / 2 + 1} of 2)…`;
        const settled = await Promise.allSettled(
          batch.map((v) =>
            fetch(`${getWorkerBase()}/optionb/generate-vertical`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                vertical,
                prompt: promptText,
                formatMode,
                contextMeta: [contextMeta, `Creative variation directive: ${v.directive}`].filter(Boolean).join("\n"),
                draftCount: 1,
                ...finParams
              })
            })
              .then((r) => r.json().then((d) => ({ ok: r.ok, status: r.status, d })))
              .then(({ ok, status, d }) => {
                if (!ok || !d?.ok || !d.drafts?.[0]?.text) throw new Error(d?.error || `HTTP ${status}`);
                return { label: v.label, text: d.drafts[0].text, financeResearch: d.financeResearch || null };
              })
          )
        );
        for (const item of settled) {
          if (item.status === "fulfilled") newDrafts.push(item.value);
        }
      }

      if (!newDrafts.length) {
        throw new Error("All 4 draft requests failed. Please retry.");
      }

      const first = st.genDrafts[0] && /draft 1/i.test(st.genDrafts[0].label || "") ? [st.genDrafts[0]] : [];
      st.genDrafts = [...first, ...newDrafts.map(({ label, text }) => ({ label, text }))];
      st.selectedDraftIdx = first.length;
      st.editHistory = [];
      if (st.undoBtn) st.undoBtn.disabled = true;

      setOutputText(st.outBox, st.genDrafts[st.selectedDraftIdx].text);
      const lastFin = newDrafts.find((x) => x.financeResearch)?.financeResearch;
      if (vertical === "finance" && lastFin && window.__ctcFinanceResearch?.renderEvidence) {
        window.__ctcFinanceResearch.renderEvidence(lastFin);
      }
      updateMedicineReadability(st);
      if (statusEl) statusEl.textContent = `${st.genDrafts.length} drafts ready in dropdown (${newDrafts.length} new)`;
    } catch (err) {
      if (statusEl) statusEl.textContent = `Generate 4 Drafts failed: ${err?.message || err}`;
      if (st.editStatus) {
        st.editStatus.classList.add("is-err");
        st.editStatus.textContent = `Generate 4 Drafts failed: ${err?.message || err}`;
      }
    } finally {
      st.isRunning = false;
      if (seedBtn) seedBtn.textContent = prevSeedText;
      syncOptBForGen(st);
    }
  }

  async function runAiEdit(vertical) {
    const st = stateByVertical[vertical];
    if (!st || st.isRunning) return;

    const currentOutput = getOutputText(st.outBox);
    const instruction = (st.editInput?.value || "").trim();

    if (!currentOutput) {
      st.editStatus.classList.add("is-err");
      st.editStatus.textContent = "Generate output with Quick Refine first before editing with AI.";
      return;
    }
    if (!instruction) {
      st.editStatus.classList.add("is-err");
      st.editStatus.textContent = "Enter an edit instruction (e.g., 'make it shorter' or 'sharper hook').";
      st.editInput.focus();
      return;
    }

    const modeSel = document.getElementById("waOptBMode");
    const isCarousel = modeSel?.value === "carousel" || /^SLIDE\s+1\b/i.test(currentOutput);
    const hookChars = document.querySelector("[data-car-hook-chars]")?.value;
    const textChars = document.querySelector("[data-car-text-chars]")?.value;

    st.isRunning = true;
    st.editBtn.disabled = true;
    st.editBtn.textContent = "Editing…";
    st.editStatus.classList.remove("is-err");
    st.editStatus.textContent = "Gemma 4 applying your edit to the output…";

    try {
      const resp = await fetch(`${getWorkerBase()}/optionb/edit-output`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vertical,
          currentOutput,
          instruction,
          formatMode: isCarousel ? "carousel" : (modeSel?.value || "standard"),
          hookChars: isCarousel && hookChars ? Number(hookChars) : undefined,
          textChars: isCarousel && textChars ? Number(textChars) : undefined
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !data.editedText) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }

      st.editHistory.push(currentOutput);
      st.undoBtn.disabled = false;
      setOutputText(st.outBox, data.editedText);
      if (st.ownsOptB && st.genDrafts[st.selectedDraftIdx]) {
        st.genDrafts[st.selectedDraftIdx].text = data.editedText;
      }
      st.editInput.value = "";
      updateMedicineReadability(st);
      st.editStatus.classList.remove("is-err");
      st.editStatus.textContent = `Edited via AI (${st.editHistory.length} previous version${st.editHistory.length > 1 ? "s" : ""} saved — click Undo to revert).`;
    } catch (err) {
      st.editStatus.classList.add("is-err");
      st.editStatus.textContent = `AI edit failed: ${err?.message || err}`;
    } finally {
      st.isRunning = false;
      st.editBtn.disabled = false;
      st.editBtn.textContent = "Edit Output with AI";
    }
  }

  function wireVertical({ key: vertical, sectionId }) {
    const section = document.getElementById(sectionId);
    if (!section || section.querySelector(`[data-ctc-mode-bar="${vertical}"]`)) return;

    const outBox = findOutputBox(section);
    const textareas = [...section.querySelectorAll("textarea")].filter(
      (ta) => ta !== outBox && !ta.closest(".ctc-car-deck, .ctc-ai-edit-bar")
    );
    const primaryTa = textareas[0];
    if (!primaryTa) return;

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
      <span class="ctc-mode-hint" data-mode-hint>Rewrite mode: paste draft copy to refine.</span>
    `;

    const insertTarget = primaryLabel && primaryLabel.parentNode === primaryTa.parentNode ? primaryLabel : primaryTa;
    insertTarget.insertAdjacentElement("beforebegin", modeBar);

    const rewriteBtn = modeBar.querySelector('[data-mode="rewrite"]');
    const generateBtn = modeBar.querySelector('[data-mode="generate"]');
    const hintEl = modeBar.querySelector('[data-mode-hint]');

    const editBar = document.createElement("div");
    editBar.className = "ctc-ai-edit-bar hidden";
    editBar.dataset.ctcAiEditBar = vertical;
    editBar.innerHTML = `
      <div class="ctc-ai-edit-row">
        <input type="text" class="ctc-ai-edit-input" data-ai-edit-input placeholder="Edit output with AI (e.g., 'make it punchier', 'shorten by 30%', 'rewrite Slide 2')..." aria-label="Edit output with AI">
        <button type="button" class="btn btn-primary btn-sm" data-ai-edit-btn>Edit Output with AI</button>
        <button type="button" class="btn btn-outline btn-sm" data-ai-undo-btn disabled>Undo</button>
      </div>
      <div class="ctc-ai-edit-status" data-ai-edit-status>Generate copy with Quick Refine, then type any follow-up edit instruction here.</div>
    `;
    if (outBox) outBox.insertAdjacentElement("afterend", editBar);
    else primaryTa.insertAdjacentElement("afterend", editBar);

    const editInput = editBar.querySelector("[data-ai-edit-input]");
    const editBtn = editBar.querySelector("[data-ai-edit-btn]");
    const undoBtn = editBar.querySelector("[data-ai-undo-btn]");
    const editStatus = editBar.querySelector("[data-ai-edit-status]");

    let readabilityBar = null;
    if (vertical === "medicine" && outBox) {
      readabilityBar = document.createElement("div");
      readabilityBar.className = "ctc-med-readability-bar hidden";
      editBar.insertAdjacentElement("afterend", readabilityBar);

      if (outBox.tagName === "TEXTAREA" || outBox.tagName === "INPUT") {
        outBox.addEventListener("input", () => updateMedicineReadability(st));
      } else {
        const obs = new MutationObserver(() => {
          if (st.mode === "generate") updateMedicineReadability(st);
        });
        obs.observe(outBox, { childList: true, characterData: true, subtree: true });
      }
    }

    const promptReadabilityNodes = vertical === "medicine"
      ? [...section.querySelectorAll("[id*='readability' i], [class*='readability' i], [id*='flesch' i], [class*='flesch' i], [id*='grade' i], [data-readability]")].filter(
          (el) => !el.closest(".ctc-med-readability-bar, .ctc-ai-edit-bar")
        )
      : [];

    const st = {
      vertical,
      section,
      mode: "rewrite",
      isRunning: false,
      primaryTa,
      outBox,
      editBar,
      editInput,
      editBtn,
      undoBtn,
      editStatus,
      editHistory: [],
      ownsOptB: false,
      lastGenSpec: null,
      genDrafts: [],
      selectedDraftIdx: 0,
      readabilityBar,
      promptReadabilityNodes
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
      editBar.classList.toggle("hidden", !isGen);

      if (isGen) {
        primaryTa.placeholder = PROMPT_PLACEHOLDERS[vertical] || "Enter your prompt...";
        if (primaryLabel) primaryLabel.textContent = `${vertical[0].toUpperCase() + vertical.slice(1)} Prompt (Generate Mode)`;
        hintEl.textContent = vertical === "medicine"
          ? "Generate mode: prompt box only (readability scores the output below)."
          : "Generate mode: write a prompt, click Quick Refine, then edit below or click Generate 4 Drafts.";
        if (vertical === "medicine") {
          st.promptReadabilityNodes.forEach((n) => n.classList.add("ctc-prompt-readability-muted"));
          if (st.readabilityBar) {
            st.readabilityBar.classList.remove("hidden");
            updateMedicineReadability(st);
          }
        }
        if (st.ownsOptB) syncOptBForGen(st);
      } else {
        st.ownsOptB = false;
        primaryTa.placeholder = origPlaceholder;
        if (primaryLabel) primaryLabel.textContent = origLabelText;
        hintEl.textContent = "Rewrite mode: paste draft copy to refine.";
        if (vertical === "medicine") {
          st.promptReadabilityNodes.forEach((n) => n.classList.remove("ctc-prompt-readability-muted"));
          if (st.readabilityBar) st.readabilityBar.classList.add("hidden");
          primaryTa.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    }

    rewriteBtn.addEventListener("click", () => applyMode("rewrite"));
    generateBtn.addEventListener("click", () => applyMode("generate"));
    editBtn.addEventListener("click", () => runAiEdit(vertical));
    editInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runAiEdit(vertical);
      }
    });
    undoBtn.addEventListener("click", () => {
      if (!st.editHistory.length) return;
      const prev = st.editHistory.pop();
      setOutputText(st.outBox, prev);
      if (st.ownsOptB && st.genDrafts[st.selectedDraftIdx]) {
        st.genDrafts[st.selectedDraftIdx].text = prev;
      }
      undoBtn.disabled = st.editHistory.length === 0;
      updateMedicineReadability(st);
      st.editStatus.classList.remove("is-err");
      st.editStatus.textContent = "Reverted to previous output version.";
    });
  }

  // Capture Quick Refine / Run AI Refine in Generate mode (non-carousel only); hand Rewrite mode back to index.html
  document.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("button");
    if (!btn || !/quick\s*refine|run\s*ai\s*refine/i.test((btn.textContent || "").trim())) return;
    const modeSel = document.getElementById("waOptBMode");
    if (modeSel && modeSel.value === "carousel") return;

    for (const cfg of VERTICALS) {
      if (btn.closest(`#${cfg.sectionId}`)) {
        const st = stateByVertical[cfg.key];
        if (!st) return;
        if (st.mode === "generate") {
          e.preventDefault();
          e.stopImmediatePropagation();
          e.stopPropagation();
          runQuickRefineGenerate(cfg.key, btn);
        } else {
          st.ownsOptB = false;
        }
        return;
      }
    }
  }, true);

  // Capture Generate 4 Drafts in Generate mode (Long-Form & 7 Hook Mode)
  document.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("#waOptBSeedBtn");
    if (!btn) return;
    const modeSel = document.getElementById("waOptBMode");
    if (modeSel && modeSel.value === "carousel") return;
    const st = getActiveVerticalState();
    if (!st || st.mode !== "generate" || !st.ownsOptB || !st.lastGenSpec) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    e.stopPropagation();
    runGenerate4InGenMode(st.vertical);
  }, true);

  // Capture draft dropdown switching in Generate mode (Long-Form & 7 Hook Mode)
  document.addEventListener("change", (e) => {
    const sel = e.target?.closest?.("#waOptBDraftSelect");
    if (!sel) return;
    const modeSel = document.getElementById("waOptBMode");
    if (modeSel && modeSel.value === "carousel") return;
    const st = getActiveVerticalState();
    if (!st || st.mode !== "generate" || !st.ownsOptB || !st.genDrafts.length) return;
    const idx = Number(sel.value);
    const picked = st.genDrafts[idx];
    if (!picked) return;
    e.stopImmediatePropagation();
    st.selectedDraftIdx = idx;
    setOutputText(st.outBox, picked.text);
    updateMedicineReadability(st);
    const statusEl = document.getElementById("waOptBStatus");
    if (statusEl) statusEl.textContent = `Showing ${picked.label || `Draft ${idx + 1}`} (${idx + 1}/${st.genDrafts.length})`;
  }, true);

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
