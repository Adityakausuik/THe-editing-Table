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

export function getNavbarHeightPx() {
  if (typeof window === "undefined") return 72;
  return window.innerWidth < 640 ? 64 : 72;
}

/**
 * Computes a header-safe ScrollTrigger pin start string ("top <px>") that:
 * - Centers stages shorter than the usable viewport height right in view on mobile/tablet/desktop
 * - Anchors taller stages cleanly below the fixed navbar so no content ever hides under the header
 */
export function computePinStartTop(stageEl) {
  const vh = getStableViewportHeight();
  const navH = getNavbarHeightPx();
  const stageH = stageEl ? stageEl.offsetHeight : 0;

  if (!stageH || stageH >= vh - navH - 16) {
    return `top ${navH + 4}px`;
  }

  const freeSpace = vh - navH - stageH;
  const topOffset = Math.round(navH + Math.min(freeSpace * 0.42, vh * 0.24));
  return `top ${topOffset}px`;
}

export function scheduleScrollTriggerRefresh() {
  if (typeof window === "undefined") return;
  bindGlobalScrollRefreshListeners();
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
    if (Math.abs(nextW - prevW) > 1) {
      prevW = nextW;
      lastMeasuredWidth = nextW;
      cachedStableHeight = document.documentElement.clientHeight || window.innerHeight || cachedStableHeight;
      scheduleScrollTriggerRefresh();
    }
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
