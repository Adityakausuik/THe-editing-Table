import { DEFAULT_CHRISTMAS_LAYERS } from "../assets/animations/snowfallConfig.js";
import {
  CHRISTMAS_ASSETS,
  CHRISTMAS_STYLESHEET_URL
} from "../assets/images/decorative-manifest.js";
import { startSnowfallEngine } from "./snowfallEngine.js";
import { mountAnimatedSvg } from "./svgInjector.js";

const OVERLAY_ROOT_ID = "tet-xmas-overlay-root";
const STYLESHEET_ID = "tet-xmas-stylesheet";
const controllers = new WeakMap();

function isPineAssetUrl(url) {
  return typeof url === "string" && (url.includes("pine-") || url.length > 10000);
}

/**
 * Helper to create a declarative decorative slot inside a section band.
 * Large dense pine-branch SVGs mount as GPU-cached <img> elements (`staticImage: true`)
 * so their outer slot sways smoothly via CSS transform without spawning thousands of inline paths.
 */
function createSvgSlot(doc, { className = "", layer = "cornerPineBranches", sublayer = "", style = {}, url, preserveAspectRatio, staticImage = false }) {
  const el = doc.createElement("div");
  el.className = `tet-xmas-slot ${className}`.trim();
  if (layer) el.setAttribute("data-tet-xmas-layer", layer);
  if (sublayer) el.setAttribute("data-tet-xmas-sublayer", sublayer);
  Object.entries(style).forEach(([k, v]) => {
    el.style[k] = v;
  });
  const useImg = staticImage || isPineAssetUrl(url);
  if (useImg) {
    const img = doc.createElement("img");
    img.src = url;
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    img.className = "tet-xmas-img-block";
    img.setAttribute("aria-hidden", "true");
    img.setAttribute("data-tet-xmas-svg-media", "true");
    el.appendChild(img);
  } else {
    mountAnimatedSvg(el, url, { className: "tet-xmas-svg-block", preserveAspectRatio });
  }
  return el;
}

/**
 * Mounts the modular, fully animated Christmas decorative overlay onto `targetDoc`
 * without editing or wrapping any existing website elements.
 * Decorates Loading Screen, Hero, Global Reach, Why Choose Us, Creators, Colour,
 * Achievements, Services, Portfolio, About Us, Contact, and Footer independently.
 */
export function mountChristmasTheme(targetDoc = document, initialOptions = {}) {
  if (!targetDoc || !targetDoc.body || !targetDoc.head) {
    return {
      updateLayers: () => {},
      dismissWelcome: () => {},
      unmount: () => {}
    };
  }

  controllers.get(targetDoc)?.unmount();
  unmountChristmasTheme(targetDoc);

  const win = targetDoc.defaultView || window;
  const state = {
    layers: {
      ...DEFAULT_CHRISTMAS_LAYERS,
      ...(initialOptions.layers || {})
    },
    welcomeDismissed: false
  };

  // 1. Scoped Stylesheet (optional when caller already bundles christmas-theme.css via Vite)
  if (!initialOptions.skipStylesheet) {
    const linkEl = targetDoc.createElement("link");
    linkEl.id = STYLESHEET_ID;
    linkEl.rel = "stylesheet";
    linkEl.href = initialOptions.stylesheetUrl || CHRISTMAS_STYLESHEET_URL;
    targetDoc.head.appendChild(linkEl);
  }

  // 2. Detached Overlay Root
  const root = targetDoc.createElement("div");
  root.id = OVERLAY_ROOT_ID;
  root.className = "tet-xmas-root";
  root.setAttribute("aria-hidden", "true");
  root.setAttribute("data-tet-xmas-root", "true");

  // 3. Single Unified Full-Site Snowfall Canvas
  const snowCanvas = targetDoc.createElement("canvas");
  snowCanvas.className = "tet-xmas-snow-canvas";
  snowCanvas.setAttribute("data-tet-xmas-layer", "snowfall");
  root.appendChild(snowCanvas);

  // 4. Upper Sweeping Fairy-Light Garland (Animated Inline SVG Cord & Staggered Bulbs)
  const topGarlandWrap = targetDoc.createElement("div");
  topGarlandWrap.className = "tet-xmas-top-garland";
  topGarlandWrap.setAttribute("data-tet-xmas-layer", "hangingLightsAndOrnaments");
  mountAnimatedSvg(topGarlandWrap, CHRISTMAS_ASSETS.decorations.stringLightsGarland, {
    className: "tet-xmas-svg-block",
    preserveAspectRatio: "none"
  });
  root.appendChild(topGarlandWrap);

  // 5. Section-Aware Decorative Bands Registry
  const bandsContainer = targetDoc.createElement("div");
  root.appendChild(bandsContainer);

  const registeredBands = [];

  function registerBand(id, resolveEl, buildSlots, { stickyClamp = false, topPaddingPx = 0 } = {}) {
    const entry = {
      id,
      bandEl: null,
      cachedEl: null,
      resolveEl,
      buildSlots,
      built: false,
      stickyClamp,
      topPaddingPx,
      slots: [],
      lastVisible: false,
      lastTop: null,
      lastHeight: null
    };
    registeredBands.push(entry);
    return entry;
  }

  function ensureBandBuilt(band) {
    if (band.built) return;
    band.built = true;
    const bandEl = targetDoc.createElement("div");
    bandEl.className = "tet-xmas-band";
    bandEl.setAttribute("data-tet-xmas-band", band.id);
    bandEl.style.visibility = "hidden";
    band.bandEl = bandEl;
    const builtSlots = band.buildSlots(bandEl);
    band.slots = builtSlots;
    // Apply current layer visibility flags immediately to freshly built band
    const L = state.layers;
    bandEl.querySelectorAll('[data-tet-xmas-layer="cornerPineBranches"]').forEach((el) => {
      el.style.display = L.cornerPineBranches ? "block" : "none";
    });
    bandEl.querySelectorAll('[data-tet-xmas-layer="hangingLightsAndOrnaments"]').forEach((el) => {
      el.style.display = L.hangingLightsAndOrnaments ? "block" : "none";
    });
    bandEl.querySelectorAll('[data-tet-xmas-layer="giftAccent"]').forEach((el) => {
      el.style.display = L.giftAccent ? "block" : "none";
    });
    bandsContainer.appendChild(bandEl);
  }

  // Band A: Loading Screen
  registerBand(
    "loading",
    () => targetDoc.querySelector('[data-testid="site-loading-screen"]'),
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const trGold = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "44%", right: "34%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      const trRed = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "30%", right: "16%" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tr.appendChild(trGold);
      tr.appendChild(trRed);

      const br = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-br",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerBottomRight
      });
      const gift = createSvgSlot(targetDoc, {
        className: "tet-xmas-gift-slot tet-xmas-gift-slot--rhythm-1",
        layer: "giftAccent",
        style: { bottom: "8px", right: "clamp(64px, 10.5vw, 156px)" },
        url: CHRISTMAS_ASSETS.icons.giftBox
      });
      const holly = createSvgSlot(targetDoc, {
        className: "tet-xmas-holly-slot",
        layer: "cornerPineBranches",
        style: { bottom: "12px", left: "14px" },
        url: CHRISTMAS_ASSETS.decorations.hollySprig
      });
      const starA = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { top: "18%", left: "18%" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });
      const starB = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--b",
        layer: "hangingLightsAndOrnaments",
        style: { bottom: "20%", right: "19%" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, br, gift, holly, starA, starB].forEach((n) => band.appendChild(n));
      return [tl, tr, br, gift, holly, starA, starB];
    }
  );

  // Band B: Hero Section
  registerBand(
    "hero",
    () => targetDoc.querySelector("#hero-section"),
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const trGold = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "44%", right: "34%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      const trRed = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "30%", right: "16%" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tr.appendChild(trGold);
      tr.appendChild(trRed);

      const br = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-br",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerBottomRight
      });
      const gift = createSvgSlot(targetDoc, {
        className: "tet-xmas-gift-slot tet-xmas-gift-slot--rhythm-1",
        layer: "giftAccent",
        style: { bottom: "8px", right: "clamp(64px, 10.5vw, 156px)" },
        url: CHRISTMAS_ASSETS.icons.giftBox
      });
      const holly = createSvgSlot(targetDoc, {
        className: "tet-xmas-holly-slot",
        layer: "cornerPineBranches",
        style: { bottom: "12px", left: "14px" },
        url: CHRISTMAS_ASSETS.decorations.hollySprig
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { top: "24%", left: "15%" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, br, gift, holly, star].forEach((n) => band.appendChild(n));
      return [tl, tr, br, gift, holly, star];
    },
    { topPaddingPx: 62 }
  );

  // Band C: Global Reach Section (Balanced Outer Edge Sprigs + Hanging Gold Ornament + Star)
  registerBand(
    "global-reach",
    () => targetDoc.querySelector("#global-reach"),
    (band) => {
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const goldOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "42%", right: "32%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      tr.appendChild(goldOrb);

      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--b",
        layer: "hangingLightsAndOrnaments",
        style: { top: "14%", left: "24px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tr, star].forEach((n) => band.appendChild(n));
      return [tr, star];
    },
    { stickyClamp: true, topPaddingPx: 14 }
  );

  // Band D: Why Choose Us Section (Compact Evergreen Top-Left + Twinkling Star & Ornament)
  registerBand(
    "why-choose-us",
    () => targetDoc.querySelector("#why-choose-us"),
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { top: "24px", right: "28px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });
      const redOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "22%", left: "58px" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tl.appendChild(redOrb);

      [tl, star].forEach((n) => band.appendChild(n));
      return [tl, star];
    }
  );

  // Band E: Creators Chronicle Section
  registerBand(
    "creators",
    () => targetDoc.querySelector("#creators-chronicle"),
    (band) => {
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--b",
        layer: "hangingLightsAndOrnaments",
        style: { bottom: "26px", left: "24px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });
      const redOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "40%", right: "28%" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tr.appendChild(redOrb);

      [tr, star].forEach((n) => band.appendChild(n));
      return [tr, star];
    },
    { stickyClamp: true, topPaddingPx: 14 }
  );

  // Band F: Colour Showcase Section (Includes subtle tilted gift accent in lower corner)
  registerBand(
    "colour",
    () => targetDoc.querySelector("#colour-grading-showcase"),
    (band) => {
      const br = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-br tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerBottomRight
      });
      const gift = createSvgSlot(targetDoc, {
        className: "tet-xmas-gift-slot tet-xmas-gift-slot--rhythm-2",
        layer: "giftAccent",
        style: { bottom: "14px", right: "clamp(58px, 8.5vw, 128px)" },
        url: CHRISTMAS_ASSETS.icons.giftBox
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { top: "24px", left: "28px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [br, gift, star].forEach((n) => band.appendChild(n));
      return [br, gift, star];
    },
    { stickyClamp: true, topPaddingPx: 14 }
  );

  // Band G: Studio Achievements / Stats Section
  registerBand(
    "stats",
    () => targetDoc.querySelector("#achievements"),
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--b",
        layer: "hangingLightsAndOrnaments",
        style: { top: "28px", right: "30px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });
      const holly = createSvgSlot(targetDoc, {
        className: "tet-xmas-holly-slot",
        layer: "cornerPineBranches",
        style: { bottom: "20px", right: "18px" },
        url: CHRISTMAS_ASSETS.decorations.hollySprig
      });

      [tl, star, holly].forEach((n) => band.appendChild(n));
      return [tl, star, holly];
    },
    { stickyClamp: true, topPaddingPx: 14 }
  );

  // Band H: Contact Hero Section (`#contact` Dark Cinema Video Overlay)
  registerBand(
    "contact",
    () => targetDoc.querySelector("#contact"),
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const goldOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "44%", right: "34%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      const redOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "30%", right: "16%" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tr.appendChild(goldOrb);
      tr.appendChild(redOrb);

      const br = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-br tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerBottomRight
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { bottom: "26px", left: "26px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, br, star].forEach((n) => band.appendChild(n));
      return [tl, tr, br, star];
    }
  );

  // Band I: Inner Subpages Header Band (Services, Portfolio, About Us, Contact Page, Blog, Careers)
  registerBand(
    "subpage-services",
    () => {
      const p = win.location?.pathname || "/";
      if (!p.startsWith("/services")) return null;
      return (
        targetDoc.querySelector("#main-content > .relative") ||
        targetDoc.querySelector("#main-content section:first-of-type") ||
        targetDoc.querySelector("#main-content")
      );
    },
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const goldOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "44%", right: "32%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      const redOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "28%", right: "14%" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tr.appendChild(goldOrb);
      tr.appendChild(redOrb);

      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { bottom: "18px", left: "24px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, star].forEach((n) => band.appendChild(n));
      return [tl, tr, star];
    },
    { topPaddingPx: 62 }
  );

  registerBand(
    "subpage-portfolio",
    () => {
      const p = win.location?.pathname || "/";
      if (!p.startsWith("/portfolio")) return null;
      return (
        targetDoc.querySelector("#main-content > .relative") ||
        targetDoc.querySelector("#main-content section:first-of-type") ||
        targetDoc.querySelector("#main-content")
      );
    },
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const redOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot tet-xmas-bauble-slot--alt",
        layer: "hangingLightsAndOrnaments",
        style: { top: "40%", right: "28%" },
        url: CHRISTMAS_ASSETS.icons.ornamentCrimson
      });
      tr.appendChild(redOrb);

      const gift = createSvgSlot(targetDoc, {
        className: "tet-xmas-gift-slot tet-xmas-gift-slot--rhythm-2",
        layer: "giftAccent",
        style: { top: "148px", left: "16px" },
        url: CHRISTMAS_ASSETS.icons.giftBox
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--b",
        layer: "hangingLightsAndOrnaments",
        style: { top: "152px", right: "26px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, gift, star].forEach((n) => band.appendChild(n));
      return [tl, tr, gift, star];
    },
    { topPaddingPx: 62 }
  );

  registerBand(
    "subpage-about",
    () => {
      const p = win.location?.pathname || "/";
      if (!p.startsWith("/about")) return null;
      return (
        targetDoc.querySelector("#main-content > .relative") ||
        targetDoc.querySelector("#main-content section:first-of-type") ||
        targetDoc.querySelector("#main-content")
      );
    },
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const goldOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "42%", right: "32%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      tr.appendChild(goldOrb);

      const holly = createSvgSlot(targetDoc, {
        className: "tet-xmas-holly-slot",
        layer: "cornerPineBranches",
        style: { top: "140px", left: "20px" },
        url: CHRISTMAS_ASSETS.decorations.hollySprig
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { top: "144px", right: "28px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, holly, star].forEach((n) => band.appendChild(n));
      return [tl, tr, holly, star];
    },
    { topPaddingPx: 62 }
  );

  registerBand(
    "subpage-other",
    () => {
      const p = win.location?.pathname || "/";
      if (p === "/" || p.startsWith("/services") || p.startsWith("/portfolio") || p.startsWith("/about")) {
        return null;
      }
      return (
        targetDoc.querySelector("#main-content > .relative") ||
        targetDoc.querySelector("#main-content section:first-of-type") ||
        targetDoc.querySelector("#main-content")
      );
    },
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-compact",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const goldOrb = createSvgSlot(targetDoc, {
        className: "tet-xmas-bauble-slot",
        layer: "hangingLightsAndOrnaments",
        style: { top: "42%", right: "32%" },
        url: CHRISTMAS_ASSETS.icons.ornamentGold
      });
      tr.appendChild(goldOrb);

      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--a",
        layer: "hangingLightsAndOrnaments",
        style: { top: "142px", left: "24px" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, star].forEach((n) => band.appendChild(n));
      return [tl, tr, star];
    },
    { topPaddingPx: 62 }
  );

  // Band J: Footer Band (Cleanly anchored inside `pt-16 sm:pt-20` top border zone so all footer links & text remain untouched)
  registerBand(
    "footer",
    () => targetDoc.querySelector("footer"),
    (band) => {
      const tl = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tl tet-xmas-pine-footer",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineCornerTopLeft
      });
      const tr = createSvgSlot(targetDoc, {
        className: "tet-xmas-pine-tr tet-xmas-pine-footer",
        layer: "cornerPineBranches",
        url: CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight
      });
      const star = createSvgSlot(targetDoc, {
        className: "tet-xmas-star-slot tet-xmas-star-slot--b",
        layer: "hangingLightsAndOrnaments",
        style: { top: "16px", left: "48%" },
        url: CHRISTMAS_ASSETS.icons.starSparkle
      });

      [tl, tr, star].forEach((n) => band.appendChild(n));
      return [tl, tr, star];
    }
  );

  // 6. Logo-Anchored Santa Hat Layer (Inline animated SVG + independent swinging pom-pom)
  const hatLayer = targetDoc.createElement("div");
  hatLayer.className = "tet-xmas-hat-layer";
  hatLayer.setAttribute("data-tet-xmas-layer", "santaHatLogo");
  root.appendChild(hatLayer);

  // 7. Optional Opt-In Frosted Holly Card
  const welcomeWrap = targetDoc.createElement("div");
  welcomeWrap.className = "tet-xmas-welcome-backdrop";
  welcomeWrap.style.display = "none";
  welcomeWrap.setAttribute("aria-hidden", "false");
  welcomeWrap.setAttribute("role", "dialog");
  welcomeWrap.setAttribute("aria-label", "Festive Season Greeting");

  const welcomeCard = targetDoc.createElement("div");
  welcomeCard.className = "tet-xmas-welcome-card";

  const closeBtn = targetDoc.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "tet-xmas-welcome-close";
  closeBtn.setAttribute("aria-label", "Close festive overlay");
  closeBtn.textContent = "×";

  const hollyHeroWrap = targetDoc.createElement("div");
  hollyHeroWrap.className = "tet-xmas-welcome-holly";
  mountAnimatedSvg(hollyHeroWrap, CHRISTMAS_ASSETS.decorations.hollySprig, {
    className: "tet-xmas-svg-block"
  });

  const dividerWrap = targetDoc.createElement("div");
  dividerWrap.style.display = "flex";
  dividerWrap.style.alignItems = "center";
  dividerWrap.style.justifyContent = "center";
  dividerWrap.style.gap = "14px";
  dividerWrap.style.marginTop = "0.5rem";

  const makeRule = () => {
    const line = targetDoc.createElement("span");
    line.style.width = "48px";
    line.style.height = "1px";
    line.style.background = "linear-gradient(90deg, transparent, rgba(72, 125, 72, 0.35), transparent)";
    return line;
  };

  const centerFlake = targetDoc.createElement("img");
  centerFlake.src = CHRISTMAS_ASSETS.icons.snowflakeCrystal;
  centerFlake.alt = "";
  centerFlake.style.width = "22px";
  centerFlake.style.height = "22px";

  dividerWrap.appendChild(makeRule());
  dividerWrap.appendChild(centerFlake);
  dividerWrap.appendChild(makeRule());

  welcomeCard.appendChild(closeBtn);
  welcomeCard.appendChild(hollyHeroWrap);
  welcomeCard.appendChild(dividerWrap);
  welcomeWrap.appendChild(welcomeCard);
  root.appendChild(welcomeWrap);

  closeBtn.addEventListener("click", () => {
    state.welcomeDismissed = true;
    syncLayerVisibility();
  });

  welcomeWrap.addEventListener("click", (evt) => {
    if (evt.target === welcomeWrap) {
      state.welcomeDismissed = true;
      syncLayerVisibility();
    }
  });

  targetDoc.body.appendChild(root);

  let stopSnowfall = null;
  let syncScheduled = false;
  let syncFrame = 0;
  let disposed = false;
  let domDirty = true;
  let cachedHasNavbar = false;
  let cachedLogoImgs = [];
  let lastPathname = win.location?.pathname || "/";

  function releaseBand(band) {
    band.bandEl?.remove();
    band.bandEl = null;
    band.slots = [];
    band.built = false;
    band.lastVisible = false;
    band.lastTop = null;
    band.lastHeight = null;
  }

  const ensureSnowfallState = () => {
    if (state.layers.snowfall && !stopSnowfall) {
      stopSnowfall = startSnowfallEngine(snowCanvas);
    } else if (!state.layers.snowfall && stopSnowfall) {
      stopSnowfall();
      stopSnowfall = null;
    }
  };

  // Batched DOM reads before DOM writes with cached queries and dirty-checked style writes
  const syncTrackedDecorations = () => {
    syncScheduled = false;
    syncFrame = 0;
    if (disposed) return;

    const currentPathname = win.location?.pathname || "/";
    if (currentPathname !== lastPathname) {
      lastPathname = currentPathname;
      domDirty = true;
      for (const band of registeredBands) releaseBand(band);
    }

    if (domDirty) {
      domDirty = false;
      cachedHasNavbar = Boolean(targetDoc.querySelector("header.liquid-header"));
      cachedLogoImgs = Array.from(targetDoc.querySelectorAll('img[alt="The Editing Table"]'));
      for (const band of registeredBands) {
        const next = band.resolveEl();
        if (next !== band.cachedEl) releaseBand(band);
        band.cachedEl = next;
      }
    }

    const hasNavbar = cachedHasNavbar;
    const menuOpen = targetDoc.body.classList.contains("menu-open");
    root.classList.toggle("tet-xmas-hidden-menu", menuOpen);
    stopSnowfall?.setPaused?.(menuOpen);

    topGarlandWrap.classList.toggle("tet-xmas-top-garland--with-navbar", hasNavbar);

    const vw = win.innerWidth || 1440;
    const vh = win.innerHeight || 900;
    const navOffset = hasNavbar ? (vw < 640 ? 54 : 62) : 0;

    // 1. Read all active section rects in one batch (lazy-builds bands only when their DOM exists)
    const bandMeasures = [];
    for (const band of registeredBands) {
      let targetEl = band.cachedEl;
      if (targetEl && !targetEl.isConnected) {
        targetEl = band.resolveEl();
        band.cachedEl = targetEl;
      }
      if (!targetEl) {
        releaseBand(band);
        continue;
      }
      const rect = targetEl.getBoundingClientRect();
      const visible = rect.bottom > -100 && rect.top < vh + 100 && rect.height > 20;
      bandMeasures.push({ band, visible, rect });
    }

    // 2. Apply GPU translate3d transforms in one write batch, skipping unchanged properties
    for (const m of bandMeasures) {
      if (!m.visible) {
        if (m.band.built && m.band.lastVisible) {
          m.band.lastVisible = false;
          m.band.bandEl.classList.add("tet-xmas-band--paused");
          m.band.bandEl.style.visibility = "hidden";
        }
        continue;
      }

      const topPad = m.band.id === "hero" || m.band.id.startsWith("subpage-") ? navOffset : m.band.topPaddingPx;
      let bandTop = m.rect.top + topPad;
      let bandHeight = m.band.id.startsWith("subpage-")
        ? Math.min(540, Math.max(220, m.rect.height - topPad))
        : Math.max(120, m.rect.height - topPad);

      // Keep pinned tall showcase sections (GlobalReach, Creators, Colour, Stats)
      // visible in corners while scrolling cleanly through them
      if (m.band.stickyClamp && m.rect.height > vh * 1.15) {
        const clampedTop = Math.max(navOffset, m.rect.top);
        const maxBottom = m.rect.bottom;
        const viewSpan = Math.min(vh - clampedTop, maxBottom - clampedTop);
        if (viewSpan < 140) {
          if (m.band.built) {
            m.band.lastVisible = false;
            m.band.bandEl.classList.add("tet-xmas-band--paused");
            m.band.bandEl.style.visibility = "hidden";
          }
          continue;
        }
        bandTop = clampedTop;
        bandHeight = Math.max(140, viewSpan);
      }

      ensureBandBuilt(m.band);

      const roundedTop = Math.round(bandTop);
      const roundedHeight = Math.round(bandHeight);
      if (!m.band.lastVisible) {
        m.band.lastVisible = true;
        m.band.bandEl.classList.remove("tet-xmas-band--paused");
        m.band.bandEl.style.visibility = "visible";
      }
      if (m.band.lastHeight !== roundedHeight) {
        m.band.lastHeight = roundedHeight;
        m.band.bandEl.style.height = `${roundedHeight}px`;
      }
      if (m.band.lastTop !== roundedTop) {
        m.band.lastTop = roundedTop;
        m.band.bandEl.style.transform = `translate3d(0, ${roundedTop}px, 0)`;
      }
    }

    // 3. Track Santa Hats on all visible original BrandLogo <img> elements (using cached list)
    if (!state.layers.santaHatLogo || menuOpen) {
      if (hatLayer.children.length > 0) hatLayer.innerHTML = "";
      return;
    }

    const validTargets = [];
    for (const img of cachedLogoImgs) {
      if (!img.isConnected) continue;
      const rect = img.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 12) continue;
      if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) continue;
      validTargets.push({ rect, isHeaderLogo: Boolean(img.closest("header.liquid-header")) });
    }

    while (hatLayer.children.length > validTargets.length) {
      hatLayer.removeChild(hatLayer.lastChild);
    }
    while (hatLayer.children.length < validTargets.length) {
      const hatWrap = targetDoc.createElement("div");
      hatWrap.className = "tet-xmas-logo-hat-wrap";
      mountAnimatedSvg(hatWrap, CHRISTMAS_ASSETS.icons.santaHat, {
        className: "tet-xmas-svg-block"
      });
      hatLayer.appendChild(hatWrap);
    }

    validTargets.forEach(({ rect, isHeaderLogo }, idx) => {
      const hatEl = hatLayer.children[idx];
      hatEl.classList.toggle("tet-xmas-logo-hat-wrap--sm", isHeaderLogo);
      const ratio = isHeaderLogo ? 0.165 : 0.19;
      const hatWidth = Math.max(22, Math.min(86, rect.width * ratio));
      const hatHeight = hatWidth * (145 / 180);
      const rawLeft = rect.left - hatWidth * (isHeaderLogo ? 0.22 : 0.18);
      const rawTop = rect.top - hatHeight * (isHeaderLogo ? 0.48 : 0.42);
      const wVal = Math.round(hatWidth * 10) / 10;
      const lVal = Math.max(2, Math.round(rawLeft * 10) / 10);
      const tVal = Math.max(2, Math.round(rawTop * 10) / 10);

      if (hatEl.dataset.w !== String(wVal)) {
        hatEl.dataset.w = String(wVal);
        hatEl.style.width = `${wVal}px`;
      }
      if (hatEl.dataset.l !== String(lVal)) {
        hatEl.dataset.l = String(lVal);
        hatEl.style.left = `${lVal}px`;
      }
      if (hatEl.dataset.t !== String(tVal)) {
        hatEl.dataset.t = String(tVal);
        hatEl.style.top = `${tVal}px`;
      }
    });
  };

  const scheduleSync = () => {
    if (syncScheduled || disposed || targetDoc.hidden) return;
    syncScheduled = true;
    syncFrame = win.requestAnimationFrame(syncTrackedDecorations);
  };

  const syncLayerVisibility = () => {
    const L = state.layers;
    snowCanvas.style.display = L.snowfall ? "block" : "none";
    topGarlandWrap.style.display = L.hangingLightsAndOrnaments ? "block" : "none";
    hatLayer.style.display = L.santaHatLogo ? "block" : "none";

    // Propagate individual layer visibility cleanly across every section band
    root.querySelectorAll('[data-tet-xmas-layer="cornerPineBranches"]').forEach((el) => {
      el.style.display = L.cornerPineBranches ? "block" : "none";
    });
    root.querySelectorAll('[data-tet-xmas-layer="hangingLightsAndOrnaments"]').forEach((el) => {
      if (el !== topGarlandWrap) {
        el.style.display = L.hangingLightsAndOrnaments ? "block" : "none";
      }
    });
    root.querySelectorAll('[data-tet-xmas-layer="giftAccent"]').forEach((el) => {
      el.style.display = L.giftAccent ? "block" : "none";
    });

    welcomeWrap.style.display = L.welcomeBadge && !state.welcomeDismissed ? "flex" : "none";

    ensureSnowfallState();
    scheduleSync();
  };

  // Track route switches, Suspense loading transitions & mobile nav toggles without feedback loops
  const mutationObserver = new win.MutationObserver((mutations) => {
    let sawChildChange = false;
    let sawExternal = false;
    for (const m of mutations) {
      if (root.contains(m.target)) continue;
      if (m.type === "childList") {
        sawChildChange = true;
        sawExternal = true;
      } else if (m.target === targetDoc.body) {
        sawExternal = true;
      }
    }
    if (sawChildChange) domDirty = true;
    if (sawExternal) scheduleSync();
  });
  mutationObserver.observe(targetDoc.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"]
  });

  const onResize = () => {
    domDirty = true;
    scheduleSync();
  };
  win.addEventListener("scroll", scheduleSync, { passive: true });
  win.addEventListener("resize", onResize, { passive: true });
  const onVisibilityChange = () => {
    root.classList.toggle("tet-xmas-tab-hidden", targetDoc.hidden);
    if (targetDoc.hidden) {
      if (syncFrame) win.cancelAnimationFrame(syncFrame);
      syncFrame = 0;
      syncScheduled = false;
    } else {
      scheduleSync();
    }
  };
  targetDoc.addEventListener("visibilitychange", onVisibilityChange);
  onVisibilityChange();

  const resizeObserver =
    typeof win.ResizeObserver !== "undefined"
      ? new win.ResizeObserver(() => scheduleSync())
      : null;
  resizeObserver?.observe(targetDoc.body);

  syncLayerVisibility();

  // Re-sync shortly after initial render for late-mounted async fonts/images
  const initTimer = win.setTimeout(scheduleSync, 180);

  const controller = {
    updateLayers(partial = {}) {
      if (partial.welcomeBadge === true) {
        state.welcomeDismissed = false;
      }
      state.layers = { ...state.layers, ...partial };
      syncLayerVisibility();
    },
    dismissWelcome() {
      state.welcomeDismissed = true;
      syncLayerVisibility();
    },
    getState() {
      return { layers: { ...state.layers }, welcomeDismissed: state.welcomeDismissed };
    },
    unmount() {
      if (disposed) return;
      disposed = true;
      if (controllers.get(targetDoc) === controller) controllers.delete(targetDoc);
      if (syncFrame) win.cancelAnimationFrame(syncFrame);
      win.clearTimeout(initTimer);
      targetDoc.removeEventListener("visibilitychange", onVisibilityChange);
      win.removeEventListener("scroll", scheduleSync);
      win.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      if (stopSnowfall) {
        stopSnowfall();
        stopSnowfall = null;
      }
      unmountChristmasTheme(targetDoc);
    }
  };
  controllers.set(targetDoc, controller);
  return controller;
}

/**
 * Cleanly removes all Christmas theme DOM nodes & stylesheet with zero residue.
 */
export function unmountChristmasTheme(targetDoc = document) {
  if (!targetDoc) return;
  const existingRoot = targetDoc.getElementById(OVERLAY_ROOT_ID);
  if (existingRoot && existingRoot.parentNode) {
    existingRoot.parentNode.removeChild(existingRoot);
  }
  const existingStyle = targetDoc.getElementById(STYLESHEET_ID);
  if (existingStyle && existingStyle.parentNode) {
    existingStyle.parentNode.removeChild(existingStyle);
  }
}
