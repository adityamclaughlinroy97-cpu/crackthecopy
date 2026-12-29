/* dynamic-wheel.js — Clean no-op/cleanup shim (no injected Fix buttons on the colour wheel) */
(() => {
  if (window.__ctcDynamicWheelCleaned) return;
  window.__ctcDynamicWheelCleaned = true;

  const purge = () => {
    document.getElementById("dw-pin-styles")?.remove();
    document.getElementById("dw-inline-styles")?.remove();
    document.getElementById("dw-root")?.remove();
    document.getElementById("dw-bar")?.remove();
    document.querySelectorAll(".dw-pin-badge, .dw-vtoggle, .dw-vtoggle-meta").forEach((el) => el.remove());
    document.querySelectorAll(".dw-pin-host, .dw-slot-wrap, .is-fixed, .dw-is-dynamic").forEach((el) => {
      el.classList.remove("dw-pin-host", "dw-slot-wrap", "is-fixed", "dw-is-dynamic");
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", purge, { once: true });
  } else {
    purge();
  }
})();
