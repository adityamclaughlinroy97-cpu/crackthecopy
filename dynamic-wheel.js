/* dynamic-wheel.js — Bridges Adobe Color Wheel Mode directly to #brand-wheel (HSV 60/30/10 pins,
   Brightness slider, #brand-split-bar, SVG harmony guides, and Brand Brief state) */
(() => {
  if (window.__ctcAdobeWheelDropdownV2) return;
  window.__ctcAdobeWheelDropdownV2 = true;

  const STORAGE_KEY = "ctc_wheel_harmony_mode";
  const MODES = [
    { value: "analogous", label: "Analogous" },
    { value: "monochromatic", label: "Monochromatic" },
    { value: "triad", label: "Triad" },
    { value: "complementary", label: "Complementary" },
    { value: "split-complementary", label: "Split Complementary" },
    { value: "double-split-complementary", label: "Double Split Complementary" },
    { value: "square", label: "Square" },
    { value: "compound", label: "Compound" },
    { value: "shades", label: "Shades" },
    { value: "custom", label: "Custom (Freeform)" }
  ];

  let currentMode = "custom";
  let lastPreviewHexes = [];

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const normH = (h) => ((Number(h) || 0) % 360 + 360) % 360;

  function hsvToHex(h, s, v) {
    const H = normH(h);
    const S = clamp(s, 0, 1);
    const V = clamp(v, 0, 1);
    const c = V * S;
    const x = c * (1 - Math.abs(((H / 60) % 2) - 1));
    const m = V - c;
    let r = 0, g = 0, b = 0;
    if (H < 60) [r, g, b] = [c, x, 0];
    else if (H < 120) [r, g, b] = [x, c, 0];
    else if (H < 180) [r, g, b] = [0, c, x];
    else if (H < 240) [r, g, b] = [0, x, c];
    else if (H < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    const toHex = (n) => Math.round(clamp((n + m) * 255, 0, 255)).toString(16).padStart(2, "0");
    return ("#" + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
  }

  function computeModeHsv(baseHsv, mode) {
    if (!baseHsv || mode === "custom") return null;
    const h = normH(baseHsv.h);
    const s = clamp(baseHsv.s, 0, 1);
    const v = clamp(baseHsv.v, 0, 1);

    // Keep pin 60 exact while avoiding invisible stacked white/black pins on 30 & 10
    const effS = clamp(s < 0.12 ? 0.52 : s, 0.12, 0.96);
    const effV = clamp(v < 0.2 ? 0.74 : v, 0.2, 0.98);
    const p60 = { h, s, v };

    let p30, p10, extras = [];
    switch (mode) {
      case "analogous":
        p30 = { h: normH(h + 30), s: clamp(effS * 0.9, 0.15, 0.95), v: clamp(effV + 0.05, 0.25, 0.96) };
        p10 = { h: normH(h - 30), s: clamp(effS * 1.05, 0.18, 0.98), v: clamp(effV > 0.65 ? effV - 0.14 : effV + 0.14, 0.22, 0.95) };
        extras = [
          { h: normH(h + 15), s: effS, v: effV },
          { h: normH(h - 15), s: effS, v: clamp(effV - 0.1, 0.2, 0.95) }
        ];
        break;
      case "monochromatic":
        p30 = { h, s: clamp(effS * 0.45, 0.12, 0.75), v: clamp(effV > 0.55 ? effV + 0.08 : effV + 0.3, 0.55, 0.96) };
        p10 = { h, s: clamp(effS * 1.15, 0.3, 0.98), v: clamp(effV > 0.5 ? effV - 0.38 : effV + 0.4, 0.22, 0.92) };
        extras = [
          { h, s: clamp(effS * 0.7, 0.15, 0.9), v: clamp(effV - 0.18, 0.2, 0.9) },
          { h, s: clamp(effS * 0.25, 0.06, 0.5), v: 0.96 }
        ];
        break;
      case "triad":
        p30 = { h: normH(h + 120), s: effS, v: effV };
        p10 = { h: normH(h + 240), s: effS, v: effV };
        extras = [
          { h: normH(h + 120), s: clamp(effS * 0.72, 0.15, 0.9), v: clamp(effV + 0.08, 0.28, 0.96) },
          { h, s: clamp(effS * 0.92, 0.15, 0.95), v: clamp(effV - 0.22, 0.18, 0.78) }
        ];
        break;
      case "complementary":
        p30 = { h: normH(h + 180), s: effS, v: effV };
        p10 = { h: normH(h + 180), s: clamp(effS * 0.6, 0.16, 0.9), v: clamp(effV > 0.55 ? effV - 0.22 : effV + 0.25, 0.24, 0.95) };
        extras = [
          { h, s: clamp(effS * 0.55, 0.12, 0.85), v: clamp(effV + 0.1, 0.3, 0.96) },
          { h, s: clamp(effS * 1.05, 0.2, 0.98), v: clamp(effV - 0.26, 0.16, 0.72) }
        ];
        break;
      case "split-complementary":
        p30 = { h: normH(h + 150), s: effS, v: effV };
        p10 = { h: normH(h + 210), s: effS, v: effV };
        extras = [
          { h: normH(h + 150), s: clamp(effS * 0.65, 0.15, 0.9), v: clamp(effV + 0.1, 0.3, 0.96) },
          { h: normH(h + 210), s: clamp(effS * 0.85, 0.15, 0.92), v: clamp(effV - 0.2, 0.2, 0.8) }
        ];
        break;
      case "double-split-complementary":
        p30 = { h: normH(h + 30), s: clamp(effS * 0.92, 0.15, 0.96), v: effV };
        p10 = { h: normH(h + 180), s: effS, v: effV };
        extras = [
          { h: normH(h + 210), s: effS, v: clamp(effV - 0.08, 0.2, 0.94) },
          { h: normH(h - 30), s: clamp(effS * 0.75, 0.15, 0.9), v: clamp(effV + 0.08, 0.25, 0.96) }
        ];
        break;
      case "square":
        p30 = { h: normH(h + 90), s: effS, v: effV };
        p10 = { h: normH(h + 180), s: effS, v: effV };
        extras = [
          { h: normH(h + 270), s: effS, v: effV },
          { h, s: clamp(effS * 0.55, 0.12, 0.85), v: clamp(effV + 0.1, 0.3, 0.96) }
        ];
        break;
      case "compound":
        p30 = { h: normH(h + 160), s: effS, v: effV };
        p10 = { h: normH(h + 30), s: clamp(effS * 0.9, 0.15, 0.94), v: clamp(effV + 0.06, 0.24, 0.96) };
        extras = [
          { h: normH(h + 195), s: clamp(effS * 0.85, 0.15, 0.94), v: clamp(effV - 0.12, 0.2, 0.88) },
          { h: normH(h - 25), s: clamp(effS * 0.75, 0.15, 0.9), v: clamp(effV - 0.2, 0.18, 0.8) }
        ];
        break;
      case "shades":
        p30 = { h, s: effS, v: clamp(v > 0.55 ? v - 0.26 : v + 0.26, 0.22, 0.88) };
        p10 = { h, s: effS, v: clamp(v > 0.55 ? v - 0.52 : v + 0.52, 0.14, 0.95) };
        extras = [
          { h, s: effS, v: 0.92 },
          { h, s: effS, v: 0.28 }
        ];
        break;
      default:
        return null;
    }

    const pins = [p60, p30, p10];
    const previewHexes = [...pins, ...extras].map((c) => hsvToHex(c.h, c.s, c.v));
    return { pins, previewHexes };
  }

  function matchNativeHarmonyKey(mode, keys) {
    if (!Array.isArray(keys) || !keys.length) return "";
    const norm = mode.toLowerCase().replace(/[^a-z]/g, "");
    const exact = keys.find((k) => k.toLowerCase().replace(/[^a-z]/g, "") === norm);
    if (exact) return exact;
    const aliases = {
      "split-complementary": ["split", "splitcomp"],
      "double-split-complementary": ["double", "tetrad", "doublesplit"],
      "monochromatic": ["mono", "monochrome"],
      "complementary": ["comp", "complement"],
      "analogous": ["analog"],
      "triad": ["triadic", "triad"],
      "square": ["square", "quad"],
      "compound": ["compound"],
      "shades": ["shade", "shades"]
    };
    const cands = aliases[mode] || [mode];
    return keys.find((k) => {
      const kl = k.toLowerCase().replace(/[^a-z]/g, "");
      return cands.some((a) => kl === a || kl.includes(a));
    }) || "";
  }

  function mapNativeKeyToMode(nativeKey) {
    if (!nativeKey) return "";
    const kl = String(nativeKey).toLowerCase().replace(/[^a-z]/g, "");
    if (kl.includes("doublesplit") || kl.includes("tetrad")) return "double-split-complementary";
    if (kl.includes("split")) return "split-complementary";
    if (kl.includes("mono")) return "monochromatic";
    if (kl.includes("triad")) return "triad";
    if (kl.includes("comp") && !kl.includes("compound")) return "complementary";
    if (kl.includes("compound")) return "compound";
    if (kl.includes("analog")) return "analogous";
    if (kl.includes("square") || kl.includes("quad")) return "square";
    if (kl.includes("shade")) return "shades";
    return "";
  }

  function purgeFixButtons() {
    document.querySelectorAll(
      "#dw-pin-styles, #dw-inline-styles, #dw-root, #dw-bar, .dw-pin-badge, .dw-vtoggle, .dw-vtoggle-meta, [data-dw-fix], [data-pin-btn]"
    ).forEach((el) => el.remove());

    document.querySelectorAll(".dw-pin-host, .dw-slot-wrap, .is-fixed, .dw-is-dynamic").forEach((el) => {
      el.classList.remove("dw-pin-host", "dw-slot-wrap", "is-fixed", "dw-is-dynamic");
    });

    const scope = document.getElementById("tab-branding");
    if (!scope) return;
    scope.querySelectorAll("button, label, span").forEach((el) => {
      if (el.closest("#dw-harmony-bar")) return;
      const txt = (el.textContent || "").trim();
      if (/^(fix|fixed|unfix|pin|pinned)$/i.test(txt)) {
        const inWheelArea = el.closest("[id*='wheel' i], [id*='palette' i], [id*='swatch' i], [class*='wheel' i], [class*='palette' i], [class*='swatch' i]");
        if (inWheelArea) el.remove();
      }
    });
  }

  function drawHarmonyGuides(hsvArr) {
    const wrap = document.querySelector(".wheel-wrap");
    const canvas = document.getElementById("brand-wheel");
    if (!wrap || !canvas || !Array.isArray(hsvArr) || hsvArr.length < 3) return;

    let svg = document.getElementById("dw-wheel-guides");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.id = "dw-wheel-guides";
      svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;";
      const handles = document.getElementById("brand-wheel-handles");
      if (handles) wrap.insertBefore(svg, handles);
      else wrap.appendChild(svg);
    }

    const size = canvas.width || 220;
    const r = size / 2;
    const wheelR = r - 2;
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);

    const pts = hsvArr.slice(0, 3).map((c) => {
      const rad = (normH(c.h) * Math.PI) / 180;
      const dist = clamp(c.s, 0, 1) * wheelR;
      return { x: r + Math.cos(rad) * dist, y: r + Math.sin(rad) * dist };
    });

    const spokes = pts.map((p) =>
      `<line x1="${r}" y1="${r}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="rgba(255,255,255,0.85)" stroke-width="2" />` +
      `<line x1="${r}" y1="${r}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="rgba(0,0,0,0.38)" stroke-width="1" stroke-dasharray="3 2" />`
    ).join("");

    const linkShape = currentMode !== "custom" && currentMode !== "monochromatic" && currentMode !== "shades"
      ? `<polygon points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.2" stroke-dasharray="4 3" />`
      : "";

    svg.innerHTML = `${linkShape}${spokes}<circle cx="${r}" cy="${r}" r="3" fill="#FFFFFF" stroke="rgba(0,0,0,0.45)" stroke-width="1" />`;
  }

  function updateMeta(palette) {
    const metaEl = document.getElementById("dw-harmony-meta");
    if (!metaEl) return;
    const label = MODES.find((m) => m.value === currentMode)?.label || currentMode;
    const list = Array.isArray(palette) ? palette.slice(0, 3) : [];
    if (currentMode === "custom") {
      metaEl.textContent = list.length
        ? `Custom: 60% ${list[0]} · 30% ${list[1]} · 10% ${list[2]} (drag any pin freely)`
        : "Custom mode: drag any pin freely.";
      return;
    }
    const swatches = lastPreviewHexes.length >= 3 ? lastPreviewHexes : list;
    metaEl.textContent = `${label}: ${swatches.join(" · ")}  (drag 60 to rotate)`;
  }

  function syncSelectUi() {
    const sel = document.getElementById("dw-harmony-select");
    if (sel && sel.value !== currentMode) sel.value = currentMode;
  }

  function saveMode(mode) {
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (_) {}
  }

  function applyMode(mode) {
    currentMode = mode;
    saveMode(mode);
    syncSelectUi();

    const bridge = window.__ctcBrandWheel;
    if (!bridge) {
      updateMeta([]);
      return;
    }

    const st = bridge.getState();
    if (mode === "custom") {
      lastPreviewHexes = [];
      drawHarmonyGuides(st.hsv);
      updateMeta(st.palette);
      return;
    }

    const computed = computeModeHsv(st.hsv[0], mode);
    if (!computed) return;

    lastPreviewHexes = computed.previewHexes;
    const nativeKey = matchNativeHarmonyKey(mode, st.harmonyKeys);
    bridge.applyHsv(computed.pins, nativeKey, { customized: true, commit: true });
    drawHarmonyGuides(computed.pins);
    updateMeta(computed.pins.map((c) => hsvToHex(c.h, c.s, c.v)));
  }

  // Live hooks invoked by index.html right before renderWheelHandlesAndBar()
  window.__ctcWheelOnPick = (slot, hsvArr, palArr) => {
    if (currentMode === "custom") {
      lastPreviewHexes = [];
      return;
    }
    if (slot === 0) {
      const computed = computeModeHsv(hsvArr[0], currentMode);
      if (!computed) return;
      for (let i = 1; i < 3; i++) {
        hsvArr[i] = computed.pins[i];
        palArr[i] = hsvToHex(computed.pins[i].h, computed.pins[i].s, computed.pins[i].v);
      }
      lastPreviewHexes = computed.previewHexes;
    } else {
      // User manually dragged pin 30 or 10 -> unlock to Custom
      currentMode = "custom";
      lastPreviewHexes = [];
      saveMode("custom");
      syncSelectUi();
    }
  };

  window.__ctcWheelOnValue = (slot, hsvArr, palArr) => {
    if (currentMode === "custom" || slot !== 0) return;
    const computed = computeModeHsv(hsvArr[0], currentMode);
    if (!computed) return;
    for (let i = 1; i < 3; i++) {
      hsvArr[i] = computed.pins[i];
      palArr[i] = hsvToHex(computed.pins[i].h, computed.pins[i].s, computed.pins[i].v);
    }
    lastPreviewHexes = computed.previewHexes;
  };

  window.__ctcWheelAfterRender = (hsvArr, palArr) => {
    drawHarmonyGuides(hsvArr);
    updateMeta(palArr);
  };

  function mountHarmonyDropdown() {
    if (document.getElementById("dw-harmony-bar")) return;
    const splitBar = document.getElementById("brand-split-bar");
    if (!splitBar || !splitBar.parentNode) return;

    const bar = document.createElement("div");
    bar.id = "dw-harmony-bar";
    bar.style.cssText = "width:100%;max-width:440px;margin-top:0.2rem;display:flex;flex-direction:column;gap:0.42rem;padding:0.65rem 0.85rem;border:1px solid var(--border, rgba(128,128,160,0.28));border-radius:10px;background:var(--surface-2, rgba(128,128,160,0.06));";

    const row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;";

    const label = document.createElement("label");
    label.htmlFor = "dw-harmony-select";
    label.textContent = "Adobe Color Wheel Mode";
    label.style.cssText = "font-size:0.84rem;font-weight:600;margin:0;color:var(--ink, inherit);";

    const select = document.createElement("select");
    select.id = "dw-harmony-select";
    select.className = "form-select";
    select.style.cssText = "min-width:210px;padding:0.38rem 0.65rem;border-radius:8px;border:1px solid var(--border, rgba(128,128,160,0.35));background:var(--surface, transparent);color:var(--ink, inherit);font-size:0.86rem;";

    MODES.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.value;
      opt.textContent = m.label;
      select.appendChild(opt);
    });

    const meta = document.createElement("div");
    meta.id = "dw-harmony-meta";
    meta.className = "mono";
    meta.style.cssText = "font-size:0.74rem;color:var(--ink-muted, #6b7280);word-break:break-word;";

    select.addEventListener("change", () => applyMode(select.value));

    row.appendChild(label);
    row.appendChild(select);
    bar.appendChild(row);
    bar.appendChild(meta);
    splitBar.insertAdjacentElement("afterend", bar);

    // Sync initial state without overwriting restored draft colors
    let saved = "";
    try { saved = localStorage.getItem(STORAGE_KEY) || ""; } catch (_) {}
    const bridge = window.__ctcBrandWheel;
    if (bridge) {
      const st = bridge.getState();
      if (saved && MODES.some((m) => m.value === saved)) {
        currentMode = saved;
      } else {
        currentMode = mapNativeKeyToMode(st.activeHarmony) || (st.customized ? "custom" : "analogous");
      }
      syncSelectUi();
      const computed = currentMode !== "custom" ? computeModeHsv(st.hsv[0], currentMode) : null;
      lastPreviewHexes = computed ? computed.previewHexes : [];
      drawHarmonyGuides(st.hsv);
      updateMeta(st.palette);
    }

    // Re-sync when user releases Brightness slider so Brand Brief reflects final colors
    const valSlider = document.getElementById("brand-wheel-val");
    if (valSlider && !valSlider.dataset.dwChangeHooked) {
      valSlider.dataset.dwChangeHooked = "1";
      valSlider.addEventListener("change", () => {
        const b = window.__ctcBrandWheel;
        if (b && currentMode !== "custom") {
          const st = b.getState();
          b.applyHsv(st.hsv, matchNativeHarmonyKey(currentMode, st.harmonyKeys), { customized: true, commit: true });
        }
      });
    }

    // Sync dropdown when clicking harmony cards inside #brand-variations-grid
    const varGrid = document.getElementById("brand-variations-grid");
    if (varGrid && !varGrid.dataset.dwHooked) {
      varGrid.dataset.dwHooked = "1";
      varGrid.addEventListener("click", (e) => {
        const card = e.target?.closest?.("[data-hc]");
        if (!card) return;
        setTimeout(() => {
          const mapped = mapNativeKeyToMode(card.dataset.hc);
          if (mapped) {
            currentMode = mapped;
            saveMode(mapped);
            syncSelectUi();
          }
          const b = window.__ctcBrandWheel;
          if (b) {
            const st = b.getState();
            const computed = currentMode !== "custom" ? computeModeHsv(st.hsv[0], currentMode) : null;
            lastPreviewHexes = computed ? computed.previewHexes : [];
            drawHarmonyGuides(st.hsv);
            updateMeta(st.palette);
          }
        }, 20);
      });
    }

    // Sync readout after "Use Industry Starter Colours" reset
    const resetBtn = document.getElementById("brand-reset-colors-btn");
    if (resetBtn && !resetBtn.dataset.dwHooked) {
      resetBtn.dataset.dwHooked = "1";
      resetBtn.addEventListener("click", () => {
        setTimeout(() => {
          const b = window.__ctcBrandWheel;
          if (!b) return;
          const st = b.getState();
          currentMode = mapNativeKeyToMode(st.activeHarmony) || "custom";
          lastPreviewHexes = [];
          syncSelectUi();
          drawHarmonyGuides(st.hsv);
          updateMeta(st.palette);
        }, 30);
      });
    }
  }

  let rafId = null;
  function refresh() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      purgeFixButtons();
      mountHarmonyDropdown();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh, { once: true });
  } else {
    refresh();
  }

  const obs = new MutationObserver((mutations) => {
    const relevant = mutations.some((m) => !m.target?.closest?.("#dw-harmony-bar, #dw-wheel-guides"));
    if (relevant) refresh();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
