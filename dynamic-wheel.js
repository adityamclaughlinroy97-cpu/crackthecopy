/* dynamic-wheel.js — Strips Fix buttons and adds Adobe Color Wheel mode dropdown below Branding palette */
(() => {
  if (window.__ctcAdobeWheelDropdownMounted) return;
  window.__ctcAdobeWheelDropdownMounted = true;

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

  let applying = false;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const normH = (h) => ((h % 360) + 360) % 360;

  function normalizeHex(raw) {
    if (!raw) return null;
    const m = String(raw).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return null;
    let h = m[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return ("#" + h).toUpperCase();
  }

  function hexToHsl(hex) {
    const clean = (normalizeHex(hex) || "#5B6EE1").slice(1);
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) * 60; break;
        case g: h = ((b - r) / d + 2) * 60; break;
        default: h = ((r - g) / d + 4) * 60; break;
      }
    }
    return { h: normH(h), s: s * 100, l: l * 100 };
  }

  function hslToHex(h, s, l) {
    const H = normH(h) / 360;
    const S = clamp(s, 0, 100) / 100;
    const L = clamp(l, 0, 100) / 100;
    const hue2rgb = (p, q, t) => {
      let x = t;
      if (x < 0) x += 1;
      if (x > 1) x -= 1;
      if (x < 1 / 6) return p + (q - p) * 6 * x;
      if (x < 1 / 2) return q;
      if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
      return p;
    };
    let r, g, b;
    if (S === 0) {
      r = g = b = L;
    } else {
      const q = L < 0.5 ? L * (1 + S) : L + S - L * S;
      const p = 2 * L - q;
      r = hue2rgb(p, q, H + 1 / 3);
      g = hue2rgb(p, q, H);
      b = hue2rgb(p, q, H - 1 / 3);
    }
    const toHex = (x) => Math.round(clamp(x * 255, 0, 255)).toString(16).padStart(2, "0");
    return ("#" + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
  }

  function computeAdobeHarmony(baseHex, mode) {
    if (mode === "custom") return null;
    const { h, s, l } = hexToHsl(baseHex);
    const sat = clamp(s < 18 ? 48 : s, 18, 92);
    const lit = clamp(l, 22, 78);

    switch (mode) {
      case "analogous":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h - 30, clamp(sat - 6, 15, 95), clamp(lit + 6, 15, 88)),
          hslToHex(h - 15, sat, clamp(lit + 14, 18, 92)),
          hslToHex(h + 15, sat, clamp(lit - 8, 14, 84)),
          hslToHex(h + 30, clamp(sat + 6, 15, 95), clamp(lit - 16, 12, 78))
        ];
      case "monochromatic":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h, clamp(sat * 0.65, 10, 85), clamp(lit + 28, 72, 95)),
          hslToHex(h, clamp(sat * 0.85, 15, 90), clamp(lit + 14, 52, 86)),
          hslToHex(h, clamp(sat * 1.05, 20, 95), clamp(lit - 16, 18, 60)),
          hslToHex(h, clamp(sat * 0.9, 15, 90), clamp(lit - 30, 10, 38))
        ];
      case "triad":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h + 120, sat, lit),
          hslToHex(h + 240, sat, lit),
          hslToHex(h + 120, clamp(sat * 0.75, 15, 90), clamp(lit + 18, 25, 90)),
          hslToHex(h, clamp(sat * 0.9, 15, 90), clamp(lit - 18, 14, 65))
        ];
      case "complementary":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h, clamp(sat * 0.75, 15, 90), clamp(lit + 20, 30, 92)),
          hslToHex(h + 180, sat, lit),
          hslToHex(h + 180, clamp(sat * 0.8, 15, 90), clamp(lit + 18, 28, 90)),
          hslToHex(h, clamp(sat * 0.95, 15, 95), clamp(lit - 20, 12, 58))
        ];
      case "split-complementary":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h + 150, sat, lit),
          hslToHex(h + 210, sat, lit),
          hslToHex(h + 150, clamp(sat * 0.75, 15, 90), clamp(lit + 18, 28, 90)),
          hslToHex(h + 210, clamp(sat * 0.85, 15, 90), clamp(lit - 16, 14, 68))
        ];
      case "double-split-complementary":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h + 30, sat, clamp(lit + 8, 20, 86)),
          hslToHex(h + 180, sat, lit),
          hslToHex(h + 210, sat, clamp(lit - 8, 16, 80)),
          hslToHex(h - 30, clamp(sat * 0.8, 15, 90), clamp(lit + 16, 25, 90))
        ];
      case "square":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h + 90, sat, lit),
          hslToHex(h + 180, sat, lit),
          hslToHex(h + 270, sat, lit),
          hslToHex(h, clamp(sat * 0.7, 15, 85), clamp(lit + 22, 30, 92))
        ];
      case "compound":
        return [
          hslToHex(h, sat, lit),
          hslToHex(h + 30, clamp(sat * 0.9, 15, 92), clamp(lit + 12, 22, 88)),
          hslToHex(h + 160, sat, lit),
          hslToHex(h + 195, clamp(sat * 0.85, 15, 90), clamp(lit - 10, 16, 78)),
          hslToHex(h - 25, clamp(sat * 0.75, 15, 88), clamp(lit - 18, 14, 65))
        ];
      case "shades":
        return [
          hslToHex(h, sat, 86),
          hslToHex(h, sat, 68),
          hslToHex(h, sat, lit),
          hslToHex(h, sat, 34),
          hslToHex(h, sat, 18)
        ];
      default:
        return null;
    }
  }

  function getBrandingScope() {
    return document.getElementById("tab-branding") || document.querySelector("[id*='branding' i]") || document;
  }

  function purgeFixButtons() {
    document.querySelectorAll(
      "#dw-pin-styles, #dw-inline-styles, #dw-root, #dw-bar, .dw-pin-badge, .dw-vtoggle, .dw-vtoggle-meta, [data-dw-fix], [data-pin-btn]"
    ).forEach((el) => el.remove());

    document.querySelectorAll(".dw-pin-host, .dw-slot-wrap, .is-fixed, .dw-is-dynamic").forEach((el) => {
      el.classList.remove("dw-pin-host", "dw-slot-wrap", "is-fixed", "dw-is-dynamic");
    });

    const scope = getBrandingScope();
    scope.querySelectorAll("button, label, span").forEach((el) => {
      if (el.closest("#dw-harmony-bar")) return;
      const txt = (el.textContent || "").trim();
      if (/^(fix|fixed|unfix|pin|pinned)$/i.test(txt)) {
        const inWheelArea = el.closest("[id*='wheel' i], [id*='palette' i], [id*='swatch' i], [class*='wheel' i], [class*='palette' i], [class*='swatch' i]");
        if (inWheelArea) el.remove();
      }
    });
  }

  function findPaletteHost() {
    const scope = getBrandingScope();
    const candidates = [
      "#brand-palette-grid",
      "#brand-palette",
      "#brandPalette",
      "#b-palette",
      "#palette-box",
      ".brand-palette",
      ".palette-grid",
      ".palette-box",
      "[id*='palette' i]"
    ];
    for (const sel of candidates) {
      const el = scope.querySelector(sel);
      if (el && !el.closest("#dw-harmony-bar")) {
        if (/^(INPUT|BUTTON|SELECT|LABEL)$/i.test(el.tagName)) {
          return el.closest(".subcard, .card, .field, div") || el.parentElement;
        }
        return el;
      }
    }
    const colorInputs = [...scope.querySelectorAll("input[type='color']")];
    if (colorInputs.length) {
      return colorInputs[0].closest(".subcard, .card, .palette-grid, .swatch-grid, div");
    }
    const wheelCanvas = scope.querySelector("canvas, svg[id*='wheel' i], [id*='wheel' i]");
    return wheelCanvas ? (wheelCanvas.closest(".subcard, .card, div") || wheelCanvas.parentElement) : null;
  }

  function getBaseHex(scope) {
    const colorInput = scope.querySelector("input[type='color']");
    if (colorInput && normalizeHex(colorInput.value)) return normalizeHex(colorInput.value);
    const hexInput = [...scope.querySelectorAll("input[type='text']")].find((i) => normalizeHex(i.value));
    if (hexInput) return normalizeHex(hexInput.value);
    const swatch = scope.querySelector("[data-hex], [data-color]");
    if (swatch) return normalizeHex(swatch.dataset.hex || swatch.dataset.color) || "#5B6EE1";
    return "#5B6EE1";
  }

  function syncNativeHarmonyControl(scope, mode) {
    const nativeSelect = [...scope.querySelectorAll("select")].find(
      (s) => s.id !== "dw-harmony-select" && /harmony|scheme|rule|wheel|mode/i.test(`${s.id} ${s.name} ${s.className}`)
    );
    if (nativeSelect) {
      const match = [...nativeSelect.options].find((o) => {
        const v = `${o.value} ${o.textContent}`.toLowerCase();
        return v.includes(mode.replace(/-/g, " ")) || v.includes(mode);
      });
      if (match) {
        nativeSelect.value = match.value;
        nativeSelect.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }
    }
    const btn = [...scope.querySelectorAll("button[data-harmony], button[data-scheme], button[data-mode]")].find((b) => {
      const val = (b.dataset.harmony || b.dataset.scheme || b.dataset.mode || b.textContent || "").toLowerCase();
      return val.includes(mode.replace(/-/g, " ")) || val.includes(mode);
    });
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }

  function applyHarmonyMode(mode) {
    if (applying) return;
    applying = true;
    try {
      const scope = getBrandingScope();
      const syncedNative = syncNativeHarmonyControl(scope, mode);
      const baseHex = getBaseHex(scope);
      const colors = computeAdobeHarmony(baseHex, mode);
      const metaEl = document.getElementById("dw-harmony-meta");

      if (!colors) {
        if (metaEl) metaEl.textContent = "Custom mode: edit any colour swatch freely.";
        return;
      }

      if (!syncedNative) {
        const colorInputs = [...scope.querySelectorAll("input[type='color']")];
        colorInputs.forEach((inp, idx) => {
          const hex = colors[idx % colors.length];
          if (normalizeHex(inp.value) !== hex) {
            inp.value = hex.toLowerCase();
            inp.dispatchEvent(new Event("input", { bubbles: true }));
            inp.dispatchEvent(new Event("change", { bubbles: true }));
          }
        });

        const hexInputs = [...scope.querySelectorAll("input[type='text']")].filter((i) => normalizeHex(i.value));
        hexInputs.forEach((inp, idx) => {
          const hex = colors[idx % colors.length];
          if (normalizeHex(inp.value) !== hex) {
            inp.value = hex;
            inp.dispatchEvent(new Event("input", { bubbles: true }));
            inp.dispatchEvent(new Event("change", { bubbles: true }));
          }
        });

        const swatches = [...scope.querySelectorAll("[data-hex], [data-swatch-hex], .palette-swatch, .color-swatch")];
        swatches.forEach((sw, idx) => {
          const hex = colors[idx % colors.length];
          if (sw.dataset) {
            if ("hex" in sw.dataset) sw.dataset.hex = hex;
            if ("swatchHex" in sw.dataset) sw.dataset.swatchHex = hex;
          }
          sw.style.backgroundColor = hex;
        });
      }

      if (metaEl) {
        metaEl.textContent = `${MODES.find((m) => m.value === mode)?.label || mode}: ${colors.join(" · ")}`;
      }
    } finally {
      setTimeout(() => { applying = false; }, 50);
    }
  }

  function mountHarmonyDropdown() {
    if (document.getElementById("dw-harmony-bar")) return;
    const host = findPaletteHost();
    if (!host || !host.parentNode) return;

    const bar = document.createElement("div");
    bar.id = "dw-harmony-bar";
    bar.style.cssText = "margin-top:0.75rem;display:flex;flex-wrap:wrap;align-items:center;gap:0.65rem;padding:0.65rem 0.85rem;border:1px solid var(--border, rgba(128,128,160,0.28));border-radius:10px;background:var(--surface-2, rgba(128,128,160,0.06));";

    const label = document.createElement("label");
    label.htmlFor = "dw-harmony-select";
    label.textContent = "Adobe Color Wheel Mode";
    label.style.cssText = "font-size:0.84rem;font-weight:600;margin:0;color:var(--ink, inherit);";

    const select = document.createElement("select");
    select.id = "dw-harmony-select";
    select.className = "form-select";
    select.style.cssText = "min-width:210px;padding:0.42rem 0.65rem;border-radius:8px;border:1px solid var(--border, rgba(128,128,160,0.35));background:var(--surface, transparent);color:var(--ink, inherit);font-size:0.86rem;";

    MODES.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.value;
      opt.textContent = m.label;
      select.appendChild(opt);
    });

    const meta = document.createElement("span");
    meta.id = "dw-harmony-meta";
    meta.className = "mono";
    meta.style.cssText = "font-size:0.76rem;color:var(--ink-muted, #6b7280);margin-left:auto;";
    meta.textContent = "Select a harmony rule to update the palette.";

    select.addEventListener("change", () => applyHarmonyMode(select.value));

    bar.appendChild(label);
    bar.appendChild(select);
    bar.appendChild(meta);
    host.insertAdjacentElement("afterend", bar);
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
    const relevant = mutations.some((m) => !m.target?.closest?.("#dw-harmony-bar"));
    if (relevant) refresh();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
