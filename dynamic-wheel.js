/* dynamic-wheel.js — Branding Kit Dynamic Colour Wheel (max 2 custom on 3-colour palette, max 3 custom on 4+ colours) */
(() => {
  if (window.__ctcDynamicWheelMounted) return;

  const DEFAULT_PALETTE = [
    { hex: "#3F51B5", label: "Primary", custom: true },
    { hex: "#D8C27A", label: "Secondary", custom: true },
    { hex: "#5C7A82", label: "Accent", custom: false }
  ];

  const HARMONY_OFFSETS = {
    split: [150, 210, 30, 330, 180],
    triadic: [120, 240, 60, 180, 300],
    analogous: [32, -32, 64, -64, 180],
    complementary: [180, 150, 210, 35, 325]
  };

  const state = {
    dynamicEnabled: true,
    harmony: "split",
    activeIdx: 0,
    colors: DEFAULT_PALETTE.map((c) => ({ ...c })),
    note: ""
  };

  let dragging = false;

  const $ = (id) => document.getElementById(id);

  function normalizeHex(hex) {
    const raw = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(raw)) {
      return ("#" + raw.split("").map((ch) => ch + ch).join("")).toUpperCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(raw)) {
      return ("#" + raw).toUpperCase();
    }
    return "#3F51B5";
  }

  function hexToHsl(hex) {
    const hStr = normalizeHex(hex).slice(1);
    const r = parseInt(hStr.slice(0, 2), 16) / 255;
    const g = parseInt(hStr.slice(2, 4), 16) / 255;
    const b = parseInt(hStr.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }

    return {
      h: Math.round((h + 360) % 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  function hslToHex(h, s, l) {
    const hh = ((h % 360) + 360) % 360;
    const ss = Math.max(0, Math.min(100, s)) / 100;
    const ll = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * ll - 1)) * ss;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = ll - c / 2;
    let r = 0, g = 0, b = 0;

    if (hh < 60) { r = c; g = x; }
    else if (hh < 120) { r = x; g = c; }
    else if (hh < 180) { g = c; b = x; }
    else if (hh < 240) { g = x; b = c; }
    else if (hh < 300) { r = x; b = c; }
    else { r = c; b = x; }

    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return (`#${toHex(r)}${toHex(g)}${toHex(b)}`).toUpperCase();
  }

  function getMaxCustom(total) {
    if (total <= 1) return 1;
    if (total === 2) return 1;
    if (total === 3) return 2;
    return 3;
  }

  function getCustomIndices() {
    return state.colors.reduce((acc, c, idx) => {
      if (c.custom) acc.push(idx);
      return acc;
    }, []);
  }

  function enforceCustomCap() {
    if (!state.dynamicEnabled) return;
    const maxCustom = getMaxCustom(state.colors.length);
    const customIdxs = getCustomIndices();

    if (customIdxs.length === 0 && state.colors.length > 0) {
      state.colors[0].custom = true;
    } else if (customIdxs.length > maxCustom) {
      for (let i = maxCustom; i < customIdxs.length; i++) {
        state.colors[customIdxs[i]].custom = false;
      }
    }

    if (!state.colors[state.activeIdx]?.custom) {
      const firstCustom = state.colors.findIndex((c) => c.custom);
      state.activeIdx = firstCustom >= 0 ? firstCustom : 0;
    }
  }

  function getAnchorHsl(anchors) {
    const hsls = anchors.map((c) => hexToHsl(c.hex));
    let sinSum = 0;
    let cosSum = 0;
    let sSum = 0;
    let lSum = 0;

    hsls.forEach((c) => {
      const rad = (c.h * Math.PI) / 180;
      sinSum += Math.sin(rad);
      cosSum += Math.cos(rad);
      sSum += c.s;
      lSum += c.l;
    });

    const mag = Math.hypot(sinSum, cosSum);
    let avgH = mag < 0.05 ? hsls[0].h : (Math.atan2(sinSum, cosSum) * 180) / Math.PI;
    avgH = ((avgH % 360) + 360) % 360;

    return {
      h: avgH,
      s: Math.round(sSum / hsls.length),
      l: Math.round(lSum / hsls.length)
    };
  }

  function recomputeDynamic() {
    if (!state.dynamicEnabled) return;
    enforceCustomCap();
    const anchors = state.colors.filter((c) => c.custom);
    if (!anchors.length) return;

    const anchor = getAnchorHsl(anchors);
    const offsets = HARMONY_OFFSETS[state.harmony] || HARMONY_OFFSETS.split;
    const baseSat = Math.max(26, Math.min(72, anchor.s));
    const baseLight = anchor.l < 24 ? 54 : anchor.l > 82 ? 42 : anchor.l;

    let dCount = 0;
    state.colors.forEach((c) => {
      if (c.custom) return;
      const offset = offsets[dCount % offsets.length] + (dCount >= offsets.length ? 18 : 0);
      const lShift = dCount % 2 === 0 ? 0 : (baseLight > 55 ? -14 : 16);
      const sShift = dCount % 2 === 0 ? 0 : -8;
      c.hex = hslToHex(anchor.h + offset, Math.max(18, Math.min(78, baseSat + sShift)), Math.max(20, Math.min(82, baseLight + lShift)));
      dCount++;
    });
  }

  function injectStyles() {
    if ($("dw-styles")) return;
    const style = document.createElement("style");
    style.id = "dw-styles";
    style.textContent = `
      .dw-card { margin-top: 1rem; padding: 1rem 1.1rem; border: 1px solid var(--border, #d8d5cc); border-radius: 12px; background: var(--surface, #fcfbf8); display: flex; flex-direction: column; gap: 0.9rem; }
      .dw-head { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
      .dw-title { font-size: 0.82rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accent, #3f51b5); margin: 0; }
      .dw-sub { font-size: 0.82rem; color: var(--ink-muted, #5c6370); margin: 0.2rem 0 0; }
      .dw-controls { display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap; }
      .dw-toggle { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.84rem; font-weight: 600; cursor: pointer; padding: 0.35rem 0.65rem; border: 1px solid var(--border, #d8d5cc); border-radius: 999px; background: var(--surface-alt, #f1efe8); }
      .dw-toggle input { width: auto; margin: 0; cursor: pointer; }
      .dw-body { display: grid; grid-template-columns: 220px minmax(260px, 1fr); gap: 1.2rem; align-items: start; }
      @media (max-width: 720px) { .dw-body { grid-template-columns: 1fr; } }
      .dw-wheel-col { display: flex; flex-direction: column; align-items: center; gap: 0.65rem; }
      .dw-wheel { position: relative; width: 204px; height: 204px; border-radius: 50%; cursor: crosshair; touch-action: none; border: 2px solid var(--border, #d8d5cc); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.45); background: radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0) 70%), conic-gradient(from 0deg, hsl(0,95%,52%), hsl(60,95%,52%), hsl(120,95%,46%), hsl(180,95%,48%), hsl(240,95%,58%), hsl(300,95%,54%), hsl(360,95%,52%)); }
      .dw-dot { position: absolute; width: 20px; height: 20px; border-radius: 50%; transform: translate(-50%, -50%); border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.28); pointer-events: none; display: grid; place-items: center; font-size: 9px; font-weight: 800; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,0.65); }
      .dw-dot.dynamic { border-style: dashed; opacity: 0.94; }
      .dw-dot.active { width: 24px; height: 24px; box-shadow: 0 0 0 2px var(--ink, #1e2228), 0 3px 8px rgba(0,0,0,0.3); z-index: 3; }
      .dw-slider-row { width: 100%; display: flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: var(--ink-muted, #5c6370); }
      .dw-slider-row input[type="range"] { flex: 1; }
      .dw-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 0.65rem; }
      .dw-swatch { border: 1px solid var(--border, #d8d5cc); border-radius: 10px; padding: 0.6rem; background: var(--surface-alt, #f4f2ec); display: flex; flex-direction: column; gap: 0.45rem; }
      .dw-swatch.active { border-color: var(--accent, #3f51b5); box-shadow: 0 0 0 1px var(--accent, #3f51b5); }
      .dw-swatch-top { display: flex; justify-content: space-between; align-items: center; gap: 0.35rem; font-size: 0.78rem; font-weight: 700; }
      .dw-chip { font-size: 0.68rem; font-weight: 700; padding: 0.14rem 0.42rem; border-radius: 999px; border: 1px solid var(--border, #d8d5cc); background: var(--surface, #fff); color: var(--ink-muted, #5c6370); text-transform: uppercase; }
      .dw-chip.dyn { color: var(--accent, #3f51b5); border-color: var(--accent, #3f51b5); border-style: dashed; }
      .dw-pick-row { display: flex; align-items: center; gap: 0.45rem; }
      .dw-pick-row input[type="color"] { width: 42px; height: 32px; padding: 2px; border-radius: 6px; border: 1px solid var(--border, #d8d5cc); background: #fff; cursor: pointer; }
      .dw-pick-row input[type="color"]:disabled { cursor: not-allowed; opacity: 0.72; }
      .dw-hex { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; font-weight: 600; color: var(--ink, #1e2228); }
      .dw-swatch-actions { display: flex; justify-content: space-between; align-items: center; gap: 0.35rem; font-size: 0.75rem; }
      .dw-lock-label { display: inline-flex; align-items: center; gap: 0.3rem; cursor: pointer; }
      .dw-lock-label input { width: auto; margin: 0; }
      .dw-rm { background: none; border: none; color: var(--ink-muted, #5c6370); cursor: pointer; font-size: 1rem; line-height: 1; padding: 0 0.2rem; }
      .dw-rm:hover { color: #b91c1c; }
      .dw-meta { font-size: 0.8rem; color: var(--ink-muted, #5c6370); }
      .dw-meta strong { color: var(--ink, #1e2228); }
    `;
    document.head.appendChild(style);
  }

  function updateVisualsInPlace() {
    const wheel = $("dw-wheel");
    if (wheel) {
      const rMax = wheel.clientWidth / 2 || 102;
      wheel.querySelectorAll(".dw-dot").forEach((dot) => {
        const idx = Number(dot.dataset.dwDot);
        const c = state.colors[idx];
        if (!c) return;
        const hsl = hexToHsl(c.hex);
        const rad = ((hsl.h - 90) * Math.PI) / 180;
        const dist = (hsl.s / 100) * (rMax - 12);
        const x = rMax + Math.cos(rad) * dist;
        const y = rMax + Math.sin(rad) * dist;
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        dot.style.background = c.hex;
        dot.classList.toggle("active", idx === state.activeIdx);
        dot.classList.toggle("dynamic", state.dynamicEnabled && !c.custom);
      });
    }

    state.colors.forEach((c, idx) => {
      const picker = $(`dw-picker-${idx}`);
      const hexLbl = $(`dw-hex-${idx}`);
      const card = $(`dw-swatch-${idx}`);
      if (picker && picker.value.toUpperCase() !== c.hex.toUpperCase()) picker.value = c.hex;
      if (hexLbl) hexLbl.textContent = c.hex.toUpperCase();
      if (card) card.classList.toggle("active", idx === state.activeIdx);
    });

    const active = state.colors[state.activeIdx];
    const lightSlider = $("dw-lightness");
    const lightVal = $("dw-lightness-val");
    if (active && lightSlider) {
      const hsl = hexToHsl(active.hex);
      lightSlider.value = String(hsl.l);
      lightSlider.disabled = state.dynamicEnabled && !active.custom;
      if (lightVal) lightVal.textContent = `${hsl.l}%`;
    }
  }

  function renderFull() {
    const root = $("dw-root");
    if (!root) return;

    recomputeDynamic();
    const total = state.colors.length;
    const maxCustom = getMaxCustom(total);
    const customCount = getCustomIndices().length;
    const dynamicCount = total - customCount;
    const hasPrintTargets = Boolean($("prv2-col-bg") && $("prv2-col-accent"));

    const statusLine = state.dynamicEnabled
      ? `<strong>${customCount} / ${maxCustom} max custom</strong> &middot; ${dynamicCount} dynamic (${total === 3 ? "up to 2 custom on a 3-colour palette" : total > 3 ? "up to 3 custom on palettes with more than 3 colours" : "at least 1 colour stays dynamic"})`
      : `<strong>Manual mode:</strong> all ${total} colours are editable freely.`;

    root.innerHTML = `
      <div class="dw-card">
        <div class="dw-head">
          <div>
            <h3 class="dw-title">Brand Palette &mdash; Dynamic Colour Wheel</h3>
            <p class="dw-sub">${statusLine}${state.note ? ` &mdash; <em>${state.note}</em>` : ""}</p>
          </div>
          <div class="dw-controls">
            <label class="dw-toggle">
              <input id="dw-enable-toggle" type="checkbox" ${state.dynamicEnabled ? "checked" : ""} />
              <span>Dynamic Wheel</span>
            </label>
            <select id="dw-harmony-select" style="width:auto;padding:0.32rem 0.55rem;font-size:0.8rem;" ${state.dynamicEnabled ? "" : "disabled"}>
              <option value="split" ${state.harmony === "split" ? "selected" : ""}>Split-Complementary</option>
              <option value="triadic" ${state.harmony === "triadic" ? "selected" : ""}>Triadic</option>
              <option value="analogous" ${state.harmony === "analogous" ? "selected" : ""}>Analogous</option>
              <option value="complementary" ${state.harmony === "complementary" ? "selected" : ""}>Complementary</option>
            </select>
            <button id="dw-add-btn" type="button" class="btn btn-outline btn-sm" ${total >= 6 ? "disabled" : ""}>+ Add Colour</button>
            <button id="dw-copy-btn" type="button" class="btn btn-outline btn-sm">Copy Hexes</button>
            ${hasPrintTargets ? `<button id="dw-sync-print-btn" type="button" class="btn btn-primary btn-sm">Apply to Print Ad</button>` : ""}
          </div>
        </div>

        <div class="dw-body">
          <div class="dw-wheel-col">
            <div id="dw-wheel" class="dw-wheel" aria-label="Interactive HSL colour wheel">
              ${state.colors.map((c, idx) => `
                <div class="dw-dot ${state.dynamicEnabled && !c.custom ? "dynamic" : ""} ${idx === state.activeIdx ? "active" : ""}" data-dw-dot="${idx}" title="${c.label}: ${c.hex}">
                  ${state.dynamicEnabled && !c.custom ? "D" : idx + 1}
                </div>
              `).join("")}
            </div>
            <div class="dw-slider-row">
              <span>Lightness</span>
              <input id="dw-lightness" type="range" min="12" max="88" value="50" />
              <span id="dw-lightness-val" style="min-width:34px;text-align:right;">50%</span>
            </div>
            <div class="dw-meta">Click a Custom swatch, then drag on the wheel.</div>
          </div>

          <div class="dw-swatches">
            ${state.colors.map((c, idx) => {
              const isDyn = state.dynamicEnabled && !c.custom;
              const atCap = state.dynamicEnabled && !c.custom && customCount >= maxCustom;
              const isLastCustom = state.dynamicEnabled && c.custom && customCount <= 1;
              return `
                <div id="dw-swatch-${idx}" class="dw-swatch ${idx === state.activeIdx ? "active" : ""}" data-dw-select="${idx}">
                  <div class="dw-swatch-top">
                    <span>${idx + 1}. ${c.label}</span>
                    <span class="dw-chip ${isDyn ? "dyn" : ""}">${isDyn ? "Dynamic" : "Custom"}</span>
                  </div>
                  <div class="dw-pick-row">
                    <input id="dw-picker-${idx}" type="color" value="${c.hex}" data-dw-picker="${idx}" ${isDyn ? "disabled" : ""} />
                    <span id="dw-hex-${idx}" class="dw-hex">${c.hex}</span>
                  </div>
                  <div class="dw-swatch-actions">
                    <label class="dw-lock-label" title="${atCap ? `Max ${maxCustom} custom colours allowed` : isLastCustom ? "Keep at least 1 custom anchor" : "Toggle Custom vs Dynamic"}">
                      <input type="checkbox" data-dw-custom="${idx}" ${c.custom || !state.dynamicEnabled ? "checked" : ""} ${!state.dynamicEnabled || atCap || isLastCustom ? "disabled" : ""} />
                      <span>Customise</span>
                    </label>
                    ${total > 3 ? `<button type="button" class="dw-rm" data-dw-rm="${idx}" title="Remove colour">&times;</button>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    bindUi();
    updateVisualsInPlace();
  }

  function applyWheelPointer(clientX, clientY) {
    const wheel = $("dw-wheel");
    const target = state.colors[state.activeIdx];
    if (!wheel || !target || (state.dynamicEnabled && !target.custom)) return;

    const rect = wheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const rMax = Math.max(1, rect.width / 2 - 12);
    const dist = Math.min(rMax, Math.hypot(dx, dy));
    const sat = Math.round((dist / rMax) * 100);
    const hue = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;
    const curL = hexToHsl(target.hex).l;

    target.hex = hslToHex(hue, sat, curL);
    state.note = "";
    recomputeDynamic();
    updateVisualsInPlace();
  }

  function bindUi() {
    $("dw-enable-toggle")?.addEventListener("change", (e) => {
      state.dynamicEnabled = e.target.checked;
      state.note = "";
      enforceCustomCap();
      renderFull();
    });

    $("dw-harmony-select")?.addEventListener("change", (e) => {
      state.harmony = e.target.value;
      state.note = "";
      recomputeDynamic();
      updateVisualsInPlace();
    });

    $("dw-add-btn")?.addEventListener("click", () => {
      if (state.colors.length >= 6) return;
      const n = state.colors.length + 1;
      const names = ["Primary", "Secondary", "Accent", "Support", "Highlight", "Neutral"];
      state.colors.push({ hex: "#7A8CA3", label: names[n - 1] || `Colour ${n}`, custom: false });
      state.note = state.colors.length === 4 ? "4+ colours active: up to 3 can be customised." : "";
      renderFull();
    });

    $("dw-copy-btn")?.addEventListener("click", (e) => {
      const text = state.colors
        .map((c, i) => `${i + 1}. ${c.label} (${state.dynamicEnabled && !c.custom ? "Dynamic" : "Custom"}): ${c.hex}`)
        .join("\n");
      navigator.clipboard?.writeText(text);
      const orig = e.target.textContent;
      e.target.textContent = "Copied";
      setTimeout(() => { e.target.textContent = orig; }, 1200);
    });

    $("dw-sync-print-btn")?.addEventListener("click", () => {
      const accentEl = $("prv2-col-accent");
      const bgEl = $("prv2-col-bg");
      const inkEl = $("prv2-col-ink");
      const surfEl = $("prv2-col-surface");
      if (accentEl && state.colors[0]) {
        accentEl.value = state.colors[0].hex;
        accentEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (surfEl && state.colors[1]) {
        surfEl.value = state.colors[1].hex;
        surfEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (inkEl && state.colors[2]) {
        inkEl.value = state.colors[2].hex;
        inkEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (bgEl && state.colors[3]) {
        bgEl.value = state.colors[3].hex;
        bgEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const stack = $("toast-stack");
      if (stack) {
        const el = document.createElement("div");
        el.className = "toast";
        el.textContent = "Applied palette to Print Ad brand colours.";
        stack.appendChild(el);
        setTimeout(() => el.remove(), 2600);
      }
    });

    $("dw-lightness")?.addEventListener("input", (e) => {
      const target = state.colors[state.activeIdx];
      if (!target || (state.dynamicEnabled && !target.custom)) return;
      const hsl = hexToHsl(target.hex);
      target.hex = hslToHex(hsl.h, hsl.s, Number(e.target.value));
      recomputeDynamic();
      updateVisualsInPlace();
    });

    const wheel = $("dw-wheel");
    wheel?.addEventListener("pointerdown", (e) => {
      const target = state.colors[state.activeIdx];
      if (state.dynamicEnabled && target && !target.custom) {
        state.note = "Pick a Custom swatch to drag on the wheel.";
        renderFull();
        return;
      }
      dragging = true;
      wheel.setPointerCapture?.(e.pointerId);
      applyWheelPointer(e.clientX, e.clientY);
    });
    wheel?.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      applyWheelPointer(e.clientX, e.clientY);
    });
    const endDrag = () => { dragging = false; };
    wheel?.addEventListener("pointerup", endDrag);
    wheel?.addEventListener("pointercancel", endDrag);

    document.querySelectorAll("[data-dw-select]").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("input, button")) return;
        const idx = Number(card.dataset.dwSelect);
        if (state.dynamicEnabled && !state.colors[idx]?.custom) return;
        state.activeIdx = idx;
        updateVisualsInPlace();
      });
    });

    document.querySelectorAll("[data-dw-picker]").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        const idx = Number(inp.dataset.dwPicker);
        if (!state.colors[idx]) return;
        state.activeIdx = idx;
        state.colors[idx].hex = normalizeHex(e.target.value);
        recomputeDynamic();
        updateVisualsInPlace();
      });
    });

    document.querySelectorAll("[data-dw-custom]").forEach((chk) => {
      chk.addEventListener("change", (e) => {
        const idx = Number(chk.dataset.dwCustom);
        const maxCustom = getMaxCustom(state.colors.length);
        const customCount = getCustomIndices().length;

        if (e.target.checked && customCount >= maxCustom) {
          e.target.checked = false;
          state.note = `Maximum ${maxCustom} custom colours allowed.`;
          renderFull();
          return;
        }
        if (!e.target.checked && customCount <= 1) {
          e.target.checked = true;
          state.note = "Keep at least 1 custom colour as the wheel anchor.";
          renderFull();
          return;
        }

        state.colors[idx].custom = e.target.checked;
        if (e.target.checked) state.activeIdx = idx;
        state.note = "";
        enforceCustomCap();
        renderFull();
      });
    });

    document.querySelectorAll("[data-dw-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.colors.length <= 3) return;
        const idx = Number(btn.dataset.dwRm);
        state.colors.splice(idx, 1);
        if (state.activeIdx >= state.colors.length) state.activeIdx = 0;
        enforceCustomCap();
        state.note = state.colors.length === 3 ? "Back to 3 colours: max 2 custom, 1 dynamic." : "";
        renderFull();
      });
    });
  }

  function mount() {
    injectStyles();
    let root = $("dw-root");
    if (!root) {
      const host = $("tab-brandkit") || $("tab-brand-kit") || $("tab-branding");
      if (!host) return;
      root = document.createElement("div");
      root.id = "dw-root";
      const bv2 = $("bv2-root");
      if (bv2 && bv2.parentElement === host) {
        host.insertBefore(root, bv2);
      } else {
        host.appendChild(root);
      }
    }
    renderFull();
    window.__ctcDynamicWheelMounted = true;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
