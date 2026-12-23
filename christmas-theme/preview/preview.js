import { DEFAULT_CHRISTMAS_LAYERS } from "../assets/animations/snowfallConfig.js";
import {
  mountChristmasTheme,
  unmountChristmasTheme
} from "../scripts/christmasOverlay.js";

const iframe = document.getElementById("site-preview-iframe");
const frameShell = document.getElementById("viewport-frame-shell");
const masterBtn = document.getElementById("toggle-master-btn");
const autoScrollBtn = document.getElementById("auto-scroll-btn");
const integrityEl = document.getElementById("integrity-status");
const viewportBtns = Array.from(document.querySelectorAll("[data-viewport]"));
const sceneBtns = Array.from(document.querySelectorAll("[data-scene]"));
const layerCheckboxes = Array.from(document.querySelectorAll("[data-layer]"));

let themeEnabled = true;
let activeController = null;
let autoScrollTimer = null;
const currentLayers = { ...DEFAULT_CHRISTMAS_LAYERS };

const HOME_SCROLL_TARGETS = {
  hero: "#hero-section",
  "global-reach": "#global-reach",
  "why-choose-us": "#why-choose-us",
  creators: "#creators-chronicle",
  colour: "#colour-grading-showcase",
  stats: "#achievements",
  contact: "#contact",
  footer: "footer"
};

const PAGE_ROUTES = {
  services: "/services",
  portfolio: "/portfolio",
  about: "/about"
};

function setHoldHomeCookie(enabled) {
  document.cookie = enabled
    ? "tet_hold_home=1; path=/; SameSite=Lax"
    : "tet_hold_home=0; path=/; Max-Age=0; SameSite=Lax";
}

function stopAutoScroll() {
  if (autoScrollTimer) {
    window.clearInterval(autoScrollTimer);
    autoScrollTimer = null;
  }
  autoScrollBtn?.classList.remove("is-selected");
  if (autoScrollBtn) autoScrollBtn.textContent = "Auto-Scroll All";
}

function updateIntegrityStatus(doc) {
  if (!doc || !doc.body) return;
  const isLoading = Boolean(doc.querySelector('[data-testid="site-loading-screen"]'));
  const hasHeroHeading = Boolean(doc.querySelector('[data-testid="hero-headline"]'));
  const navLinksCount = doc.querySelectorAll("header nav a").length;
  const logoCount = doc.querySelectorAll('img[alt="The Editing Table"]').length;
  const snowCount = doc.querySelectorAll(".tet-xmas-snow-canvas").length;
  const xmasMounted = Boolean(doc.getElementById("tet-xmas-overlay-root"));

  const statusText = isLoading
    ? `Loading Screen Intact | Logo Count: ${logoCount} | Snow Canvas: ${snowCount} | Theme: ${xmasMounted ? "ON" : "OFF"}`
    : `Original Site Intact (${hasHeroHeading ? "Hero + " : ""}Nav: ${navLinksCount}, Logos: ${logoCount}) | Snow Canvas: ${snowCount} | Theme: ${xmasMounted ? "ON" : "OFF"}`;
  integrityEl.textContent = statusText;
}

function attachOverlayToIframe() {
  const doc = iframe.contentDocument;
  if (!doc || !doc.body) return;

  if (themeEnabled) {
    activeController = mountChristmasTheme(doc, { layers: currentLayers });
  } else {
    unmountChristmasTheme(doc);
    activeController = null;
  }
  updateIntegrityStatus(doc);
}

// Re-attach cleanly whenever iframe finishes a full document navigation
iframe.addEventListener("load", () => {
  attachOverlayToIframe();
  window.setTimeout(() => updateIntegrityStatus(iframe.contentDocument), 400);
});

// Master ON/OFF Toggle
masterBtn.addEventListener("click", () => {
  themeEnabled = !themeEnabled;
  masterBtn.textContent = themeEnabled ? "Christmas Theme: ON" : "Christmas Theme: OFF (Original)";
  masterBtn.classList.toggle("preview-btn--active", themeEnabled);
  attachOverlayToIframe();
});

// Viewport Switcher
viewportBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    viewportBtns.forEach((b) => b.classList.remove("is-selected"));
    btn.classList.add("is-selected");
    const width = Number(btn.dataset.viewport || 1440);
    frameShell.style.width = `${width}px`;
    window.setTimeout(() => {
      const doc = iframe.contentDocument;
      if (doc && activeController) {
        activeController.updateLayers(currentLayers);
      }
    }, 300);
  });
});

function scrollToSelector(doc, win, selector) {
  if (selector === "#hero-section") {
    win.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  const el = doc.querySelector(selector);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: selector === "footer" ? "end" : "start" });
  }
}

// Scene / Route Preset Navigation (keeps same snowfall canvas alive across all Home sections!)
async function navigateScene(scene) {
  stopAutoScroll();
  sceneBtns.forEach((b) => b.classList.toggle("is-selected", b.dataset.scene === scene));

  if (scene === "loading") {
    setHoldHomeCookie(true);
    iframe.contentWindow.location.replace("/");
    return;
  }

  setHoldHomeCookie(false);
  await fetch("/__preview/release-home").catch(() => {});

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  const currentPath = win?.location?.pathname || "/";
  const isHomeLoaded =
    currentPath === "/" && Boolean(doc?.querySelector('[data-testid="hero-headline"]'));

  if (HOME_SCROLL_TARGETS[scene]) {
    if (isHomeLoaded) {
      // Scroll smoothly within the existing page so the single snowfall canvas never resets!
      scrollToSelector(doc, win, HOME_SCROLL_TARGETS[scene]);
      return;
    }

    win.location.assign("/");
    const onLoad = () => {
      iframe.removeEventListener("load", onLoad);
      window.setTimeout(() => {
        const loadedDoc = iframe.contentDocument;
        const loadedWin = iframe.contentWindow;
        if (loadedDoc && loadedWin) {
          scrollToSelector(loadedDoc, loadedWin, HOME_SCROLL_TARGETS[scene]);
        }
      }, 650);
    };
    iframe.addEventListener("load", onLoad);
    return;
  }

  const routeTarget = PAGE_ROUTES[scene] || "/";
  win.location.assign(routeTarget);
}

sceneBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    navigateScene(btn.dataset.scene);
  });
});

// Smooth Auto-Scroll Through Every Landing Section
autoScrollBtn?.addEventListener("click", async () => {
  if (autoScrollTimer) {
    stopAutoScroll();
    return;
  }

  setHoldHomeCookie(false);
  await fetch("/__preview/release-home").catch(() => {});

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!win || !doc || win.location.pathname !== "/" || !doc.querySelector('[data-testid="hero-headline"]')) {
    await navigateScene("hero");
    await new Promise((r) => window.setTimeout(r, 700));
  }

  const targetWin = iframe.contentWindow;
  const targetDoc = iframe.contentDocument;
  if (!targetWin || !targetDoc) return;

  targetWin.scrollTo({ top: 0, behavior: "instant" });
  autoScrollBtn.classList.add("is-selected");
  autoScrollBtn.textContent = "Stop Auto-Scroll";

  autoScrollTimer = window.setInterval(() => {
    const maxScroll =
      (targetDoc.documentElement?.scrollHeight || 0) - (targetWin.innerHeight || 800);
    if ((targetWin.scrollY || 0) >= maxScroll - 4) {
      stopAutoScroll();
      return;
    }
    targetWin.scrollBy(0, 12);
  }, 16);
});

// Individual Decorative Layer Toggles
layerCheckboxes.forEach((checkbox) => {
  checkbox.addEventListener("change", () => {
    const key = checkbox.dataset.layer;
    currentLayers[key] = checkbox.checked;
    if (activeController && themeEnabled) {
      activeController.updateLayers({ [key]: checkbox.checked });
    }
  });
});

// Clear cookie cleanly on unload
window.addEventListener("beforeunload", () => {
  stopAutoScroll();
  setHoldHomeCookie(false);
});
