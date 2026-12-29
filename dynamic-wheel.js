/* dynamic-wheel.js — Enhances the existing Step 3 Visual Colour Wheel in-place with vertical Customise toggles */
(() => {
  if (window.__ctcDynamicWheelMounted) return;

  const HARMONY_OFFSETS = {
    split: [150, 210, 30, 330, 180],
    triadic: [120, 240, 60, 180, 300],
    analogous: [32, -32, 64, -64, 180],
    complementary: [180, 150, 210, 35, 325]
  };

  const state = {
    enabled: true,
    harmony: "split",
    customFlags: [],
    isSyncing: false,
    host: null
  };

  const $ = (id) => document.getElementById(id);

  function normalizeHex(hex) {
    const raw = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(raw)) return ("#" + raw.split("").map((c) => c + c).join("")).toUpperCase();
    if (/^[0-9a-fA-F]{6}$/.test(raw)) return ("#" + raw).toUpperCase();
    return "#3F51B5";
  }

  function hexToHsl(hex) {
    const hStr = normalizeHex(hex).slice(1);
    const r = parseInt(hStr.slice(0, 2), 16) / 255;
    const g = parseInt(hStr.slice(2, 4), 16) / 255;
    const b = parseInt(hStr.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: Math.round((h + 360) % 360), s: Math.round(s * 100), l: Math.round(l * 100) };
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

  function injectStyles() {
    if ($("dw-inline-styles")) return;
    const s = document.createElement("style");
    s.id = "dw-inline-styles";
    s.textContent = `
      .dw-bar { display: flex; justify-content: space-between; align-items: center; gap: 0.65rem; flex-wrap: wrap; padding: 0.55rem 0.75rem; margin: 0.5rem 0 0.75rem; border: 1px solid var(--border, #d8d5cc); border-radius: 10px; background: var(--surface-alt, #f4f2ec); }
      .dw-bar-left { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
      .dw-toggle-pill { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.82rem; font-weight: 700; cursor: pointer; }
      .dw-toggle-pill input { width: auto; margin: 0; cursor: pointer; }
      .dw-status-txt { font-size: 0.78rem; color: var(--ink-muted, #5c6370); }
      .dw-slot-wrap { display: inline-flex; align-items: center; gap: 0.45rem; }
      .dw-vtoggle {
        position: relative;
        width: 24px;
        height: 46px;
        padding: 0;
        border-radius: 999px;
        border: 1.5px solid var(--border, #c9c5bb);
        background: var(--surface-alt, #eceae2);
        cursor: pointer;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        transition: background 0.16s ease, border-color 0.16s ease, opacity 0.16s ease;
        flex-shrink: 0;
      }
      .dw-vtoggle::after {
        content: "";
        position: absolute;
        left: 3px;
        bottom: 3px;
        width: 15px;
        height: 15px;
        border-radius: 50%;
        background: var(--ink-muted, #6b7280);
        transition: transform 0.16s ease, background 0.16s ease;
      }
      .dw-vtoggle[aria-pressed="true"] {
        background: var(--accent, #3f51b5);
        border-color: var(--accent, #3f51b5);
      }
      .dw-vtoggle[aria-pressed="true"]::after {
        transform: translateY(-22px);
        background: #ffffff;
      }
      .dw-vtoggle:disabled { opacity: 0.42; cursor: not-allowed; }
      .dw-vtoggle-meta {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.15rem;
      }
      .dw-vtoggle-lbl {
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--ink-muted, #5c6370);
        line-height: 1;
      }
      .dw-vtoggle-lbl.is-custom { color: var(--accent, #3f51b5); }
      input[type="color"].dw-is-dynamic {
        opacity: 0.72;
        cursor: not-allowed;
        outline: 1.5px dashed var(--accent, #3f51b5);
        outline-offset: 2px;
      }
    `;
    document.head.appendChild(s);
  }

  function findStep3WheelContainer() {
    const branding = $("tab-branding") || $("tab-brandkit") || $("tab-brand-kit");
    if (!branding) return null;

    // 1. Look for a heading/label mentioning Visual Colour/Color Wheel or Step 3
    const nodes = [...branding.querySelectorAll("h1,h2,h3,h4,legend,label,span,div,p")];
    const heading = nodes.find((el) => {
      if (el.closest("#bv2-root") || el.closest("#dw-root")) return false;
      const t = (el.textContent || "").trim();
      return t.length < 90 && /visual\s+colou?r\s+wheel/i.test(t);
    });
    if (heading) {
      let cur = heading.parentElement;
      while (cur && cur !== branding) {
        if (cur.querySelectorAll('input[type="color"]').length >= 2) return cur;
        cur = cur.parentElement;
      }
    }

    // 2. Fallback: find any card inside #tab-branding (outside #bv2-root) that holds >= 2 color inputs
    const cards = [...branding.querySelectorAll(".subcard, .pv2-box, .card, section, div")];
    return cards.find((el) => {
      if (el.closest("#bv2-root") || el.closest("#dw-root")) return false;
      const count = el.querySelectorAll('input[type="color"]').length;
      return count >= 2 && count <= 8;
    }) || null;
  }

  function getColorInputs() {
    if (!state.host) return [];
    return [...state.host.querySelectorAll('input[type="color"]')].filter(
      (inp) => !inp.closest("#bv2-root") && !inp.closest("#dw-root")
    );
  }

  function syncFlagsLength(total) {
    const maxCustom = getMaxCustom(total);
    while (state.customFlags.length < total) {
      const idx = state.customFlags.length;
      state.customFlags.push(idx < maxCustom);
    }
    if (state.customFlags.length > total) {
      state.customFlags.length = total;
    }

    if (state.enabled) {
      const customIdxs = state.customFlags.reduce((a, f, i) => (f ? (a.push(i), a) : a), []);
      if (customIdxs.length === 0 && total > 0) {
        state.customFlags[0] = true;
      } else if (customIdxs.length > maxCustom) {
        for (let i = maxCustom; i < customIdxs.length; i++) {
          state.customFlags[customIdxs[i]] = false;
        }
      }
    }
  }

  function getAnchorHsl(hexes) {
    const hsls = hexes.map(hexToHsl);
    let sinSum = 0, cosSum = 0, sSum = 0, lSum = 0;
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
    return { h: avgH, s: Math.round(sSum / hsls.length), l: Math.round(lSum / hsls.length) };
  }

  function recomputeDynamic() {
    if (!state.enabled || state.isSyncing) return;
    const inputs = getColorInputs();
    if (inputs.length < 2) return;
    syncFlagsLength(inputs.length);

    const anchorHexes = inputs.filter((_, i) => state.customFlags[i]).map((inp) => inp.value);
    if (!anchorHexes.length) return;

    const anchor = getAnchorHsl(anchorHexes);
    const offsets = HARMONY_OFFSETS[state.harmony] || HARMONY_OFFSETS.split;
    const baseSat = Math.max(26, Math.min(72, anchor.s));
    const baseLight = anchor.l < 24 ? 54 : anchor.l > 82 ? 42 : anchor.l;

    state.isSyncing = true;
    try {
      let dIdx = 0;
      inputs.forEach((inp, i) => {
        if (state.customFlags[i]) return;
        const offset = offsets[dIdx % offsets.length] + (dIdx >= offsets.length ? 18 : 0);
        const lShift = dIdx % 2 === 0 ? 0 : (baseLight > 55 ? -14 : 16);
        const sShift = dIdx % 2 === 0 ? 0 : -8;
        const nextHex = hslToHex(
          anchor.h + offset,
          Math.max(18, Math.min(78, baseSat + sShift)),
          Math.max(20, Math.min(82, baseLight + lShift))
        );
        if (inp.value.toUpperCase() !== nextHex) {
          inp.value = nextHex;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          inp.dispatchEvent(new Event("change", { bubbles: true }));
        }
        dIdx++;
      });
    } finally {
      state.isSyncing = false;
    }
  }

  function updateControlsUi() {
    const inputs = getColorInputs();
    const total = inputs.length;
    if (!total) return;
    syncFlagsLength(total);

    const maxCustom = getMaxCustom(total);
    const customCount = state.customFlags.filter(Boolean).length;
    const dynCount = total - customCount;

    const statusEl = $("dw-bar-status");
    if (statusEl) {
      statusEl.innerHTML = state.enabled
        ? `<strong>${customCount}/${maxCustom} Custom</strong> &middot; ${dynCount} Dynamic (${total === 3 ? "max 2 custom on 3 colours" : total > 3 ? "max 3 custom on 4+ colours" : "1 dynamic"})`
        : `Manual mode: all ${total} colours editable`;
    }

    const harmSel = $("dw-bar-harmony");
    if (harmSel) harmSel.disabled = !state.enabled;

    inputs.forEach((inp, i) => {
      const isCustom = !state.enabled || state.customFlags[i];
      const atCap = state.enabled && !isCustom && customCount >= maxCustom;
      const isLastCustom = state.enabled && isCustom && customCount <= 1;

      inp.disabled = state.enabled && !isCustom;
      inp.classList.toggle("dw-is-dynamic", state.enabled && !isCustom);

      const btn = inp.parentElement?.querySelector(".dw-vtoggle");
      const lbl = inp.parentElement?.querySelector(".dw-vtoggle-lbl");
      if (btn) {
        btn.setAttribute("aria-pressed", String(isCustom));
        btn.disabled = !state.enabled || atCap || isLastCustom;
        btn.title = !state.enabled
          ? "Enable Dynamic Wheel to toggle Custom vs Dynamic"
          : atCap
            ? `Maximum ${maxCustom} custom colours allowed`
            : isLastCustom
              ? "Keep at least 1 custom anchor colour"
              : isCustom
                ? "Customised (click to make Dynamic)"
                : "Dynamic (click to Customise)";
      }
      if (lbl) {
        lbl.textContent = isCustom ? "Custom" : "Dyn";
        lbl.classList.toggle("is-custom", isCustom);
      }
    });
  }

  function attachSwatches() {
    const inputs = getColorInputs();
    if (!inputs.length) return;
    syncFlagsLength(inputs.length);

    inputs.forEach((inp, i) => {
      if (!inp.dataset.dwBound) {
        inp.dataset.dwBound = "1";
        inp.addEventListener("input", () => {
          if (!state.isSyncing && state.enabled) recomputeDynamic();
        });
        inp.addEventListener("change", () => {
          if (!state.isSyncing && state.enabled) recomputeDynamic();
        });
      }

      if (!inp.parentElement?.classList.contains("dw-slot-wrap")) {
        const wrap = document.createElement("span");
        wrap.className = "dw-slot-wrap";
        inp.parentNode.insertBefore(wrap, inp);
        wrap.appendChild(inp);

        const meta = document.createElement("span");
        meta.className = "dw-vtoggle-meta";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dw-vtoggle";
        btn.setAttribute("aria-label", "Toggle Customise vs Dynamic");
        btn.addEventListener("click", () => {
          if (!state.enabled) return;
          const all = getColorInputs();
          const idx = all.indexOf(inp);
          if (idx === -1) return;
          const maxCustom = getMaxCustom(all.length);
          const customCount = state.customFlags.filter(Boolean).length;
          const currentlyCustom = state.customFlags[idx];

          if (!currentlyCustom && customCount >= maxCustom) return;
          if (currentlyCustom && customCount <= 1) return;

          state.customFlags[idx] = !currentlyCustom;
          recomputeDynamic();
          updateControlsUi();
        });

        const lbl = document.createElement("span");
        lbl.className = "dw-vtoggle-lbl";
        lbl.textContent = "Custom";

        meta.appendChild(btn);
        meta.appendChild(lbl);
        wrap.appendChild(meta);
      }
    });

    recomputeDynamic();
    updateControlsUi();
  }

  function ensureControlBar() {
    if (!state.host || $("dw-bar")) return;
    const bar = document.createElement("div");
    bar.id = "dw-bar";
    bar.className = "dw-bar";
    bar.innerHTML = `
      <div class="dw-bar-left">
        <label class="dw-toggle-pill">
          <input id="dw-bar-enable" type="checkbox" checked />
          <span>Dynamic Wheel</span>
        </label>
        <select id="dw-bar-harmony" style="width:auto;padding:0.25rem 0.5rem;font-size:0.78rem;">
          <option value="split">Split-Complementary</option>
          <option value="triadic">Triadic</option>
          <option value="analogous">Analogous</option>
          <option value="complementary">Complementary</option>
        </select>
      </div>
      <span id="dw-bar-status" class="dw-status-txt"></span>
    `;

    const firstColor = state.host.querySelector('input[type="color"]');
    if (firstColor && firstColor.parentElement && state.host.contains(firstColor.parentElement)) {
      state.host.insertBefore(bar, state.host.firstChild.nextSibling || state.host.firstChild);
    } else {
      state.host.prepend(bar);
    }

    $("dw-bar-enable")?.addEventListener("change", (e) => {
      state.enabled = e.target.checked;
      recomputeDynamic();
      updateControlsUi();
    });
    $("dw-bar-harmony")?.addEventListener("change", (e) => {
      state.harmony = e.target.value;
      recomputeDynamic();
      updateControlsUi();
    });
  }

  function mount() {
    // Remove any leftover standalone wheel container
    $("dw-root")?.remove();
    injectStyles();

    const host = findStep3WheelContainer();
    if (!host) return;
    state.host = host;

    ensureControlBar();
    attachSwatches();

    // Watch Step 3 for dynamically added/removed colour swatches (e.g. 3 -> 4+ colours)
    const obs = new MutationObserver(() => {
      if (state.isSyncing) return;
      attachSwatches();
    });
    obs.observe(host, { childList: true, subtree: true });

    window.__ctcDynamicWheelMounted = true;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
