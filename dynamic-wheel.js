/* dynamic-wheel.js — Adds a clean "Fix" checkbox directly onto each colour box in Step 3's Visual Colour Wheel */
(() => {
  if (window.__ctcDynamicWheelMounted) return;

  const pinned = new Map(); // index -> hex
  let isRestoring = false;

  const $ = (id) => document.getElementById(id);

  function normalizeHex(v) {
    const raw = String(v || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(raw)) return ("#" + raw.split("").map((c) => c + c).join("")).toUpperCase();
    if (/^[0-9a-fA-F]{6}$/.test(raw)) return ("#" + raw).toUpperCase();
    return "";
  }

  function injectStyles() {
    if ($("dw-pin-styles")) return;
    const style = document.createElement("style");
    style.id = "dw-pin-styles";
    style.textContent = `
      .dw-pin-host { position: relative !important; }
      .dw-pin-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        padding: 0.12rem 0.38rem;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.88);
        color: #1f242c;
        border: 1px solid rgba(0, 0, 0, 0.18);
        cursor: pointer;
        user-select: none;
        line-height: 1.2;
        margin-left: 0.35rem;
        vertical-align: middle;
      }
      .dw-pin-badge input[type="checkbox"] {
        width: 13px !important;
        height: 13px !important;
        margin: 0 !important;
        cursor: pointer;
        accent-color: var(--accent, #3f51b5);
      }
      .dw-pin-badge.is-fixed {
        background: var(--accent, #3f51b5);
        color: #ffffff;
        border-color: var(--accent, #3f51b5);
      }
      .dw-pin-host.is-fixed {
        outline: 2px solid var(--accent, #3f51b5);
        outline-offset: -2px;
      }
    `;
    document.head.appendChild(style);
  }

  function getBrandingRoot() {
    return $("tab-branding") || $("tab-brandkit") || $("tab-brand-kit");
  }

  function getStep3ColorInputs(root) {
    return [...root.querySelectorAll('input[type="color"]')].filter(
      (inp) => !inp.closest("#bv2-root") && !inp.closest("#dw-root")
    );
  }

  // Finds the visible 60% / 30% / 10% colour boxes (e.g. "60% #E3D9C6") in Step 3
  function getRatioColourBoxes(root) {
    const candidates = [...root.querySelectorAll("div, span, button")].filter((el) => {
      if (el.closest("#bv2-root") || el.closest("#dw-root")) return false;
      if (el.children.length > 2) return false;
      const txt = (el.textContent || "").trim();
      return /^\d{1,2}%\s+#[0-9a-fA-F]{6}\b/.test(txt);
    });
    return candidates;
  }

  function extractHexFromBox(box, fallbackInput) {
    const m = (box?.textContent || "").match(/#[0-9a-fA-F]{6}/);
    if (m) return m[0].toUpperCase();
    return normalizeHex(fallbackInput?.value) || "#3F51B5";
  }

  function restorePinnedInputs(inputs, boxes) {
    if (isRestoring || !pinned.size) return;
    isRestoring = true;
    try {
      pinned.forEach((hex, idx) => {
        const inp = inputs[idx];
        if (inp && normalizeHex(inp.value) !== hex) {
          inp.value = hex;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          inp.dispatchEvent(new Event("change", { bubbles: true }));
        }
        const box = boxes[idx];
        if (box) {
          const curHex = extractHexFromBox(box, inp);
          if (curHex && curHex !== hex) {
            box.style.backgroundColor = hex;
            for (const node of box.childNodes) {
              if (node.nodeType === 3 && /#[0-9a-fA-F]{6}/.test(node.textContent)) {
                node.textContent = node.textContent.replace(/#[0-9a-fA-F]{6}/, hex);
              }
            }
          }
        }
      });
    } finally {
      setTimeout(() => { isRestoring = false; }, 30);
    }
  }

  function attachCheckboxes() {
    const root = getBrandingRoot();
    if (!root) return;

    // Remove any leftover standalone wheel/bar from previous version
    $("dw-root")?.remove();
    $("dw-bar")?.remove();

    const inputs = getStep3ColorInputs(root);
    const boxes = getRatioColourBoxes(root);
    const targets = boxes.length >= 2 ? boxes : inputs.map((inp) => inp.parentElement || inp);
    if (!targets.length) return;

    targets.forEach((target, idx) => {
      if (target.querySelector(".dw-pin-badge")) return;
      target.classList.add("dw-pin-host");

      const badge = document.createElement("label");
      badge.className = "dw-pin-badge";
      badge.title = "Fix this colour in place on the visual colour wheel";

      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = pinned.has(idx);
      chk.setAttribute("aria-label", `Fix colour ${idx + 1} in place`);

      const txt = document.createElement("span");
      txt.textContent = "Fix";

      badge.appendChild(chk);
      badge.appendChild(txt);
      badge.addEventListener("click", (e) => e.stopPropagation());

      chk.addEventListener("change", () => {
        const curInputs = getStep3ColorInputs(root);
        const curBoxes = getRatioColourBoxes(root);
        const hex = extractHexFromBox(curBoxes[idx] || target, curInputs[idx]);
        if (chk.checked) {
          pinned.set(idx, hex);
          badge.classList.add("is-fixed");
          target.classList.add("is-fixed");
          if (curInputs[idx]) curInputs[idx].dataset.dwFixed = "1";
        } else {
          pinned.delete(idx);
          badge.classList.remove("is-fixed");
          target.classList.remove("is-fixed");
          if (curInputs[idx]) delete curInputs[idx].dataset.dwFixed;
        }
      });

      target.appendChild(badge);
    });

    // Keep pinned colours locked whenever any non-pinned colour or scheme dropdown changes
    inputs.forEach((inp, idx) => {
      if (inp.dataset.dwWatch) return;
      inp.dataset.dwWatch = "1";
      const onEdit = () => {
        if (isRestoring) return;
        const curInputs = getStep3ColorInputs(root);
        const curBoxes = getRatioColourBoxes(root);
        if (pinned.has(idx)) {
          // If the user explicitly edits a pinned input directly, update its pinned hex
          const h = normalizeHex(inp.value);
          if (h) pinned.set(idx, h);
        } else if (pinned.size) {
          requestAnimationFrame(() => restorePinnedInputs(curInputs, curBoxes));
        }
      };
      inp.addEventListener("input", onEdit);
      inp.addEventListener("change", onEdit);
    });

    // Also guard Adobe colour-relationship dropdowns / scheme selectors inside #tab-branding
    root.querySelectorAll("select").forEach((sel) => {
      if (sel.closest("#bv2-root") || sel.dataset.dwSelWatch) return;
      sel.dataset.dwSelWatch = "1";
      sel.addEventListener("change", () => {
        if (!pinned.size) return;
        setTimeout(() => {
          const curInputs = getStep3ColorInputs(root);
          const curBoxes = getRatioColourBoxes(root);
          restorePinnedInputs(curInputs, curBoxes);
        }, 60);
      });
    });
  }

  function boot() {
    injectStyles();
    attachCheckboxes();

    const root = getBrandingRoot();
    if (root) {
      const obs = new MutationObserver(() => {
        attachCheckboxes();
        if (pinned.size && !isRestoring) {
          restorePinnedInputs(getStep3ColorInputs(root), getRatioColourBoxes(root));
        }
      });
      obs.observe(root, { childList: true, subtree: true, characterData: true });
    }

    window.__ctcDynamicWheelMounted = true;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
