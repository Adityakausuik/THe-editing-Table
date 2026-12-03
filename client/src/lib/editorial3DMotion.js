export const EDITORIAL_PROGRESS_STOPS = Array.from({ length: 41 }, (_, idx) =>
  Number((idx / 40).toFixed(3))
);

export const EDITORIAL_SPRING = {
  stiffness: 185,
  damping: 30,
  mass: 0.25,
  restDelta: 0.0005
};

export const EDITORIAL_PERSPECTIVE = "1450px";

export const EDITORIAL_CARD_FRAME_CLASS =
  "rounded-[2px] overflow-hidden bg-[#EAE5D8] ring-1 ring-[#1D2B1F]/[0.06] shadow-[0_24px_54px_-14px_rgba(24,34,20,0.32),0_10px_24px_rgba(24,34,20,0.12)]";

export const EDITORIAL_IMAGE_GRADE_CLASS =
  "brightness-[1.01] contrast-[1.02] saturate-[0.97]";

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0, edge1, x) {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Computes natural-ratio card dimensions within responsive viewport bounds.
 */
export function getResponsiveCardSize(width, height, tier, overrides = {}) {
  const maxHByTier = {
    mobile: overrides.mobileMaxH ?? 172,
    tablet: overrides.tabletMaxH ?? 215,
    desktop: overrides.desktopMaxH ?? 262
  };
  const maxWByTier = {
    mobile: overrides.mobileMaxW ?? 215,
    tablet: overrides.tabletMaxW ?? 280,
    desktop: overrides.desktopMaxW ?? 350
  };

  const ratio = width / Math.max(1, height);
  let cardH = maxHByTier[tier] ?? maxHByTier.desktop;
  let cardW = cardH * ratio;
  const maxW = maxWByTier[tier] ?? maxWByTier.desktop;
  if (cardW > maxW) {
    cardW = maxW;
    cardH = cardW / ratio;
  }
  return {
    width: Math.round(cardW),
    height: Math.round(cardH)
  };
}

/**
 * Computes gap-aware horizontal showcase strip coordinates for progress = 0.00.
 * Desktop uses one balanced row; tablet/mobile use two balanced horizontal rows
 * unless custom scale multipliers are supplied.
 */
export function buildInitialHorizontalRow(sizes, tier, options = {}) {
  const defaultScale = tier === "mobile" ? 0.30 : tier === "tablet" ? 0.40 : 0.39;
  const gap = options.gap ?? (tier === "mobile" ? 11 : tier === "tablet" ? 16 : 16);
  const scaleList = sizes.map((_, idx) => options.itemScales?.[idx] ?? defaultScale);

  if (tier === "desktop" || sizes.length <= 5) {
    const widths = sizes.map((s, i) => s.width * scaleList[i]);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, sizes.length - 1);
    let cursorX = -totalW / 2;
    const baseY = options.desktopY ?? -48;
    return widths.map((w, i) => {
      const centerX = cursorX + w / 2;
      cursorX += w + gap;
      return { x: centerX, y: baseY, scale: scaleList[i] };
    });
  }

  const splitIdx = options.mobileSplit ?? Math.ceil(sizes.length / 2);
  const rows = [
    { start: 0, items: sizes.slice(0, splitIdx) },
    { start: splitIdx, items: sizes.slice(splitIdx) }
  ];
  const rowYs = options.rowYs ?? (tier === "tablet" ? [-86, 46] : [-58, 34]);
  const positions = [];

  rows.forEach((row, rIdx) => {
    const widths = row.items.map((s, localIdx) => s.width * scaleList[row.start + localIdx]);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, row.items.length - 1);
    let cursorX = -totalW / 2;
    widths.forEach((w, localIdx) => {
      const centerX = cursorX + w / 2;
      cursorX += w + gap;
      positions.push({ x: centerX, y: rowYs[rIdx], scale: scaleList[row.start + localIdx] });
    });
  });

  return positions;
}

/**
 * Parametric 3D cylindrical/helical orbital curve shared by The Creators (master)
 * and Interactive Comparison (independent timeline, optional foreground comparison hero).
 */
export function computeEditorialOrbitSamples({
  idx,
  totalFrames,
  initPos,
  tier,
  shouldReduceMotion,
  orbitStart = 0.13,
  orbitEnd = 0.85,
  focalIdx = totalFrames - 1,
  heroInteractiveIdx = null,
  cfgOverrides = null
}) {
  const orbitSpan = Math.max(0.01, orbitEnd - orbitStart);
  const defaultCfg =
    tier === "mobile"
      ? { rx: 128, rz: 145, yWave: 32, maxYRot: 30, backScale: 0.40, frontScale: 1.04 }
      : tier === "tablet"
      ? { rx: 255, rz: 165, yWave: 40, maxYRot: 36, backScale: 0.48, frontScale: 1.08 }
      : { rx: 410, rz: 215, yWave: 54, maxYRot: 42, backScale: 0.50, frontScale: 1.18 };

  const cfg = cfgOverrides ? { ...defaultCfg, ...cfgOverrides } : defaultCfg;
  const isHeroInteractive = heroInteractiveIdx !== null && idx === heroInteractiveIdx;

  const xs = [];
  const ys = [];
  const zs = [];
  const scales = [];
  const rotateYs = [];
  const rotateXs = [];
  const rotateZs = [];
  const opacities = [];
  const zIndexes = [];

  for (const p of EDITORIAL_PROGRESS_STOPS) {
    if (isHeroInteractive) {
      // Interactive Comparison centerpiece stays squarely flat for crisp drag/touch use
      // while swelling, lifting in Z depth, and subtly breathing with scroll progress.
      const enterMix = smoothstep(0.0, orbitStart, p);
      const peakMix = smoothstep(orbitStart, 0.52, p);
      const finaleMix = smoothstep(orbitEnd, 0.94, p);
      const settleMix = smoothstep(0.92, 1.0, p);

      const floatX = shouldReduceMotion
        ? 0
        : Math.sin(p * Math.PI * 2) * (tier === "mobile" ? 4 : 12) * (1 - finaleMix);
      const x = lerp(initPos.x, floatX, enterMix);
      const targetY = tier === "mobile" ? 10 : -4;
      const floatY = shouldReduceMotion ? 0 : Math.cos(p * Math.PI * 2) * 5 * (1 - finaleMix);
      const y = lerp(initPos.y, targetY + floatY, enterMix);
      const z = shouldReduceMotion
        ? 0
        : lerp(70, lerp(135, lerp(195, 130, settleMix), finaleMix), Math.max(enterMix, peakMix));

      const restScale = initPos.scale;
      const midScale = tier === "mobile" ? 0.94 : tier === "tablet" ? 1.02 : 1.08;
      const finaleScale = lerp(midScale * 1.05, midScale * 0.94, settleMix);
      let scale = lerp(restScale, midScale, enterMix);
      if (p > orbitEnd) {
        scale = lerp(scale, finaleScale, finaleMix);
      }

      xs.push(Number(x.toFixed(1)));
      ys.push(Number(y.toFixed(1)));
      zs.push(Number(z.toFixed(1)));
      scales.push(Number(scale.toFixed(3)));
      rotateYs.push(0);
      rotateXs.push(0);
      rotateZs.push(0);
      opacities.push(1);
      zIndexes.push(65);
      continue;
    }

    const orbitProgress = clamp01((p - orbitStart) / orbitSpan);
    const focusCard = orbitProgress * (totalFrames - 1);
    const theta = ((idx - focusCard) * 2 * Math.PI) / totalFrames;
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    const depthNorm = (c + 1) / 2;
    const frontness = Math.pow(depthNorm, 1.85);

    const hasHeroCenterpiece = heroInteractiveIdx !== null;
    let ox = s * cfg.rx;
    let oz = shouldReduceMotion
      ? 0
      : hasHeroCenterpiece
      ? lerp(-cfg.rz, cfg.rz * 0.18, depthNorm)
      : c * cfg.rz;
    let oy =
      (hasHeroCenterpiece ? (tier === "mobile" ? 6 : -8) : -10) +
      (1 - frontness) * (cfg.yWave * Math.sin(theta + idx * 1.1) - 10 * c);
    let oScale = lerp(
      cfg.backScale,
      hasHeroCenterpiece ? cfg.frontScale * 0.86 : cfg.frontScale,
      Math.pow(depthNorm, 1.45)
    );
    let oRotY = shouldReduceMotion ? 0 : -s * cfg.maxYRot;
    let oRotX = shouldReduceMotion ? 0 : (1 - frontness) * Math.cos(theta + idx * 0.7) * 9;
    let oRotZ = shouldReduceMotion ? 0 : (1 - frontness) * s * 4.5;
    let oOpacity = lerp(0.36, hasHeroCenterpiece ? 0.94 : 1.0, Math.pow(depthNorm, 0.85));
    let oZ = hasHeroCenterpiece
      ? Math.round(8 + 44 * depthNorm)
      : Math.round(12 + 48 * depthNorm);

    const enterMix = smoothstep(0.0, orbitStart, p);
    let x = lerp(initPos.x, ox, enterMix);
    let y = lerp(initPos.y, oy, enterMix);
    let z = lerp(0, oz, enterMix);
    let scale = lerp(initPos.scale, oScale, enterMix);
    let rotY = lerp(0, oRotY, enterMix);
    let rotX = lerp(0, oRotX, enterMix);
    let rotZ = lerp(0, oRotZ, enterMix);
    let opacity = lerp(1, oOpacity, enterMix);
    let zIndex = enterMix < 0.05 ? 20 : oZ;

    if (p > orbitEnd) {
      const finaleMix = smoothstep(orbitEnd, 0.93, p);
      const settleMix = smoothstep(0.92, 1.0, p);

      if (!hasHeroCenterpiece && idx === focalIdx) {
        x = lerp(x, 0, finaleMix);
        y = lerp(y, -10, finaleMix);
        z = lerp(z, 190 * (1 - 0.55 * settleMix), finaleMix);
        rotY = lerp(rotY, 0, finaleMix);
        rotX = lerp(rotX, 0, finaleMix);
        rotZ = lerp(rotZ, 0, finaleMix);
        scale = lerp(scale, lerp(cfg.frontScale * 1.05, cfg.frontScale * 0.72, settleMix), finaleMix);
        opacity = 1;
        zIndex = 65;
      } else {
        z = z - (shouldReduceMotion ? 0 : 210 * finaleMix);
        scale = scale * (1 - 0.36 * finaleMix);
        opacity = opacity * (1 - finaleMix);
        zIndex = Math.max(5, Math.round(zIndex * (1 - 0.5 * finaleMix)));
      }
    }

    xs.push(Number(x.toFixed(1)));
    ys.push(Number(y.toFixed(1)));
    zs.push(Number(z.toFixed(1)));
    scales.push(Number(scale.toFixed(3)));
    rotateYs.push(Number(rotY.toFixed(2)));
    rotateXs.push(Number(rotX.toFixed(2)));
    rotateZs.push(Number(rotZ.toFixed(2)));
    opacities.push(Number(opacity.toFixed(3)));
    zIndexes.push(Math.round(zIndex));
  }

  return { xs, ys, zs, scales, rotateYs, rotateXs, rotateZs, opacities, zIndexes };
}
