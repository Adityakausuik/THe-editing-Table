import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
    autoRefreshEvents: "visibilitychange,DOMContentLoaded,load"
  });
}

let cachedStableHeight =
  typeof window !== "undefined"
    ? document.documentElement.clientHeight || window.innerHeight || 800
    : 800;
let lastMeasuredWidth = typeof window !== "undefined" ? window.innerWidth || 1280 : 1280;
let refreshRaf = 0;
let listenersBound = false;

export function getNavbarHeightPx() {
  if (typeof window === "undefined") return 72;
  const header = document.querySelector("header");
  if (header) {
    const h = Math.round(header.getBoundingClientRect().height);
    if (h >= 48 && h <= 120) return h;
  }
  return window.innerWidth < 640 ? 64 : 72;
}

export function getStableViewportHeight() {
  if (typeof window === "undefined") return 800;
  const w = window.innerWidth || 1280;
  const h = document.documentElement.clientHeight || window.innerHeight || 800;

  // Update cached height on width change (orientation / desktop resize) or large change,
  // ignoring dynamic mobile browser URL-bar collapse/expand (< 22% delta on same width).
  if (Math.abs(w - lastMeasuredWidth) > 1 || Math.abs(h - cachedStableHeight) > cachedStableHeight * 0.22) {
    lastMeasuredWidth = w;
    cachedStableHeight = h;
  }
  return cachedStableHeight;
}

export function getPinStageMinHeightPx() {
  const vh = getStableViewportHeight();
  const navH = getNavbarHeightPx();
  return Math.max(460, Math.round(vh - navH));
}

export function syncPinStageCssVars() {
  if (typeof document === "undefined") return;
  const vh = getStableViewportHeight();
  const navH = getNavbarHeightPx();
  const minH = getPinStageMinHeightPx();
  document.documentElement.style.setProperty("--pin-vh", `${vh}px`);
  document.documentElement.style.setProperty("--pin-nav-h", `${navH}px`);
  document.documentElement.style.setProperty("--pin-stage-min-h", `${minH}px`);
}

if (typeof window !== "undefined") {
  syncPinStageCssVars();
}

/**
 * Computes ScrollTrigger start/end bounds aligned exactly with CSS `position: sticky`
 * locking and releasing beneath the fixed header.
 */
export function computeStickyStartTop() {
  syncPinStageCssVars();
  return `top ${getNavbarHeightPx()}px`;
}

export function computeStickyEndBottom(stageEl) {
  syncPinStageCssVars();
  const navH = getNavbarHeightPx();
  const stageH = stageEl ? stageEl.offsetHeight : getPinStageMinHeightPx();
  return `bottom ${navH + stageH}px`;
}

/**
 * Computes a header-safe ScrollTrigger pin start string ("top <px>") that:
 * - Anchors full-viewport pinned stages flush below the fixed header so the next section stays
 *   strictly off-screen until 100% of the scroll animation completes.
 * - Falls back to centering shorter stages cleanly inside the usable viewport.
 */
export function computePinStartTop(stageEl) {
  syncPinStageCssVars();
  const vh = getStableViewportHeight();
  const navH = getNavbarHeightPx();
  const stageH = stageEl ? stageEl.offsetHeight : 0;

  if (!stageH || stageH >= vh - navH - 8) {
    return `top ${navH}px`;
  }

  const freeSpace = vh - navH - stageH;
  const topOffset = Math.round(navH + Math.min(freeSpace * 0.42, vh * 0.24));
  return `top ${topOffset}px`;
}

export function scheduleScrollTriggerRefresh() {
  if (typeof window === "undefined") return;
  bindGlobalScrollRefreshListeners();
  syncPinStageCssVars();
  window.cancelAnimationFrame(refreshRaf);
  refreshRaf = window.requestAnimationFrame(() => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });
}

function bindGlobalScrollRefreshListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;

  let prevW = window.innerWidth;
  const onResize = () => {
    const nextW = window.innerWidth;
    const nextH = document.documentElement.clientHeight || window.innerHeight || cachedStableHeight;
    const widthChanged = Math.abs(nextW - prevW) > 1;
    const stableHeightChanged = Math.abs(nextH - cachedStableHeight) > cachedStableHeight * 0.22;

    // Ignore small mobile browser chrome changes, but refresh pin geometry when a true
    // height-only resize changes the stable viewport by the same threshold used above.
    if (!widthChanged && !stableHeightChanged) return;

    prevW = nextW;
    lastMeasuredWidth = nextW;
    cachedStableHeight = nextH;
    scheduleScrollTriggerRefresh();
  };

  const onOrientation = () => {
    window.setTimeout(() => {
      lastMeasuredWidth = window.innerWidth;
      cachedStableHeight = document.documentElement.clientHeight || window.innerHeight || cachedStableHeight;
      scheduleScrollTriggerRefresh();
    }, 180);
  };

  const onLoad = () => {
    scheduleScrollTriggerRefresh();
  };

  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("orientationchange", onOrientation, { passive: true });
  window.addEventListener("load", onLoad, { passive: true });

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      scheduleScrollTriggerRefresh();
    }).catch(() => {});
  }
}
