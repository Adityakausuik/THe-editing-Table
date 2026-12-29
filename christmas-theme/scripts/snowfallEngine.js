import { SNOWFALL_CONFIG } from "../assets/animations/snowfallConfig.js";

const activeCanvases = new WeakMap();

/**
 * Draws one soft white crystalline snowflake onto an offscreen sprite canvas
 * using a two-pass stroke (subtle winter-sage halo rim + luminous pure-white core)
 * so every crystal size reads crisply over both cream/white and dark sections.
 */
function buildCrystalSprite(doc, variant) {
  const size = 96;
  const half = size / 2;
  const canvas = doc.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const armR = variant === "small" ? 31 : 37;
  const coreWidth = variant === "small" ? 4.4 : variant.startsWith("medium") ? 3.2 : 2.6;

  const traceGeometry = () => {
    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      // Main crystal spoke
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -armR);
      ctx.stroke();

      if (variant === "small") {
        const y = -armR * 0.56;
        const b = armR * 0.26;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(-b * 0.72, y - b * 0.72);
        ctx.moveTo(0, y);
        ctx.lineTo(b * 0.72, y - b * 0.72);
        ctx.stroke();
      } else {
        // Outer V-chevron
        const yOuter = -armR * 0.62;
        const bOuter = armR * 0.28;
        ctx.beginPath();
        ctx.moveTo(0, yOuter);
        ctx.lineTo(-bOuter * 0.72, yOuter - bOuter * 0.72);
        ctx.moveTo(0, yOuter);
        ctx.lineTo(bOuter * 0.72, yOuter - bOuter * 0.72);
        ctx.stroke();

        // Inner delicate V-chevron
        const yInner = -armR * 0.36;
        const bInner = armR * (variant === "mediumB" || variant === "largeB" ? 0.22 : 0.19);
        ctx.beginPath();
        ctx.moveTo(0, yInner);
        ctx.lineTo(-bInner * 0.76, yInner - bInner * 0.68);
        ctx.moveTo(0, yInner);
        ctx.lineTo(bInner * 0.76, yInner - bInner * 0.68);
        ctx.stroke();

        // Feature tip crystal diamonds on large or B-variant flakes
        if (variant === "largeA" || variant === "largeB" || variant === "mediumB") {
          const yTip = -armR * 0.84;
          const bTip = armR * 0.14;
          ctx.beginPath();
          ctx.moveTo(0, yTip);
          ctx.lineTo(-bTip * 0.7, yTip - bTip * 0.65);
          ctx.moveTo(0, yTip);
          ctx.lineTo(bTip * 0.7, yTip - bTip * 0.65);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    // Center hexagonal crystal ring for larger feature flakes
    if (variant === "largeA" || variant === "largeB") {
      const hexR = armR * 0.22;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const hx = Math.cos(a) * hexR;
        const hy = Math.sin(a) * hexR;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
    }
  };

  ctx.save();
  ctx.translate(half, half);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Pass 1: Soft sage-slate contrast halo (ensures clarity on soft cream/white)
  ctx.strokeStyle = SNOWFALL_CONFIG.palette.rimColor;
  ctx.shadowColor = SNOWFALL_CONFIG.palette.shadowColor;
  ctx.shadowBlur = 4;
  ctx.lineWidth = coreWidth + 2.8;
  traceGeometry();

  // Pass 2: Soft white crystalline core on top
  ctx.shadowColor = SNOWFALL_CONFIG.palette.glowColor;
  ctx.shadowBlur = 2.5;
  ctx.strokeStyle = SNOWFALL_CONFIG.palette.coreColor;
  ctx.lineWidth = coreWidth;
  traceGeometry();

  ctx.restore();
  return canvas;
}

/**
 * Lightweight, single-canvas full-page snowfall engine.
 * Features cached offscreen sprites across small, medium, and a few large
 * soft-white crystal snowflakes with natural gravity, sideways breeze sway,
 * smooth vertical scroll continuity, visibility pause, and reduced-motion support.
 */
export function startSnowfallEngine(canvas, options = {}) {
  if (!canvas || typeof window === "undefined") {
    return () => {};
  }

  const doc = canvas.ownerDocument || document;
  if (activeCanvases.has(doc)) return () => {};
  const win = doc.defaultView || window;
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const sprites = {
    small: [buildCrystalSprite(doc, "small")],
    medium: [buildCrystalSprite(doc, "mediumA"), buildCrystalSprite(doc, "mediumB")],
    large: [buildCrystalSprite(doc, "largeA"), buildCrystalSprite(doc, "largeB")]
  };

  const reducedMotionQuery = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = Boolean(reducedMotionQuery?.matches);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes = [];
  let rafId = 0;
  let lastTime = 0;
  let accumulatedTime = 0;
  let slowFrames = 0;
  let frameInterval = (win.navigator.hardwareConcurrency || 8) <= 4 ? 1000 / 30 : 0;
  let globalWindPhase = Math.random() * Math.PI * 2;
  let stopped = false;
  let paused = false;

  const pickPreset = () => {
    const w = win.innerWidth || canvas.clientWidth || 1280;
    if (w < 640) return SNOWFALL_CONFIG.mobile;
    if (w < 1024) return SNOWFALL_CONFIG.tablet;
    return SNOWFALL_CONFIG.desktop;
  };

  const pickTierForIndex = (preset, index, total) => {
    const ratio = (index + 0.5) / Math.max(1, total);
    let acc = 0;
    for (const tier of preset.tiers) {
      acc += tier.weight;
      if (ratio <= acc) return tier;
    }
    return preset.tiers[preset.tiers.length - 1];
  };

  const makeFlake = (tier, randomY = false) => {
    const radius = tier.minRadius + Math.random() * (tier.maxRadius - tier.minRadius);
    const pool = sprites[tier.name] || sprites.medium;
    const sprite = pool[Math.floor(Math.random() * pool.length)];

    return {
      tierName: tier.name,
      tier,
      sprite,
      x: Math.random() * Math.max(width, 320),
      y: randomY ? Math.random() * Math.max(height, 480) : -radius * 2.8 - Math.random() * 48,
      r: radius,
      depth: tier.depth,
      speedY: tier.minSpeedY + Math.random() * (tier.maxSpeedY - tier.minSpeedY),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.55 + Math.random() * 0.75,
      driftAmp: tier.windAmp * (0.55 + Math.random() * 0.7),
      opacity: tier.minOpacity + Math.random() * (tier.maxOpacity - tier.minOpacity),
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * (tier.name === "small" ? 0.35 : 0.48)
    };
  };

  const rebuildFlakes = (preset, targetCount, keepPositions) => {
    const next = [];
    for (let i = 0; i < targetCount; i++) {
      const tier = pickTierForIndex(preset, i, targetCount);
      const existing = keepPositions && flakes[i];
      if (existing && existing.tierName === tier.name) {
        existing.x = Math.min(width + existing.r, Math.max(-existing.r, existing.x));
        existing.y = Math.min(height + existing.r, Math.max(-existing.r, existing.y));
        next.push(existing);
      } else {
        next.push(makeFlake(tier, true));
      }
    }
    flakes = next;
  };

  const resize = () => {
    const oldWidth = width;
    const oldHeight = height;
    width = win.innerWidth || canvas.clientWidth || 1280;
    height = win.innerHeight || canvas.clientHeight || 800;
    dpr = Math.min(SNOWFALL_CONFIG.maxDpr, win.devicePixelRatio || 1);
    if (oldWidth && oldHeight) {
      for (const flake of flakes) {
        flake.x *= width / oldWidth;
        flake.y *= height / oldHeight;
      }
    }
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const preset = pickPreset();
    const targetCount = options.flakeCount ?? preset.flakeCount;
    rebuildFlakes(preset, targetCount, flakes.length > 0);
  };

  const wrapCoord = (val, span, pad) => {
    const total = span + pad * 2;
    let shifted = val + pad;
    shifted = ((shifted % total) + total) % total;
    return shifted - pad;
  };

  const renderFrame = (dtSec) => {
    ctx.clearRect(0, 0, width, height);

    if (dtSec > 0) {
      globalWindPhase += dtSec * 0.25;
    }
    const breezeBias = Math.sin(globalWindPhase) * 4.5;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (dtSec > 0) {
        // Vertical gravity + gentle parallax scroll continuity across sections
        f.y += f.speedY * dtSec;
        f.phase += f.phaseSpeed * dtSec;
        f.x += (breezeBias + Math.sin(f.phase) * f.driftAmp) * dtSec;
        f.rotation += f.rotSpeed * dtSec;

        const padY = f.r * 3;
        if (f.y > height + padY) {
          // Respawn naturally from top while preserving balanced tier mix
          flakes[i] = makeFlake(f.tier, false);
          continue;
        }
        if (f.y < -padY) {
          f.y = wrapCoord(f.y, height, padY);
        }
        const padX = f.r * 2.5;
        if (f.x < -padX || f.x > width + padX) {
          f.x = wrapCoord(f.x, width, padX);
        }
      }

      const drawSize = f.r * 2.4;
      const cosR = Math.cos(f.rotation) * dpr;
      const sinR = Math.sin(f.rotation) * dpr;
      ctx.globalAlpha = f.opacity;
      ctx.setTransform(cosR, sinR, -sinR, cosR, f.x * dpr, f.y * dpr);
      ctx.drawImage(f.sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
  };

  const stopLoop = () => {
    if (rafId) {
      win.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (stopped || paused || prefersReducedMotion || doc.hidden || rafId) return;
    lastTime = 0;
    accumulatedTime = 0;
    rafId = win.requestAnimationFrame(tick);
  };

  const tick = (now) => {
    rafId = 0;
    if (stopped || paused || prefersReducedMotion || doc.hidden) return;

    const elapsed = lastTime ? Math.min(50, now - lastTime) : 16;
    lastTime = now;
    // Limit raster work on slower devices, while keeping velocity time-based.
    slowFrames = elapsed > 25 ? Math.min(60, slowFrames + 1) : Math.max(0, slowFrames - 1);
    if (slowFrames >= 30) frameInterval = 1000 / 30;
    accumulatedTime += elapsed;
    if (!frameInterval || accumulatedTime >= frameInterval) {
      renderFrame(accumulatedTime / 1000);
      accumulatedTime = 0;
    }
    rafId = win.requestAnimationFrame(tick);
  };

  const onVisibilityChange = () => {
    if (doc.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  };

  const onReducedMotionChange = () => {
    prefersReducedMotion = Boolean(reducedMotionQuery?.matches);
    if (prefersReducedMotion) {
      stopLoop();
      renderFrame(0);
    } else {
      startLoop();
    }
  };

  resize();
  activeCanvases.set(doc, canvas);

  const onResize = () => resize();
  win.addEventListener("resize", onResize, { passive: true });
  doc.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotionQuery?.addEventListener?.("change", onReducedMotionChange);

  if (prefersReducedMotion) {
    renderFrame(0);
  } else {
    startLoop();
  }

  const stop = () => {
    stopped = true;
    if (activeCanvases.get(doc) === canvas) activeCanvases.delete(doc);
    stopLoop();
    win.removeEventListener("resize", onResize);
    doc.removeEventListener("visibilitychange", onVisibilityChange);
    reducedMotionQuery?.removeEventListener?.("change", onReducedMotionChange);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  stop.setPaused = (value) => {
    paused = Boolean(value);
    if (paused) stopLoop();
    else startLoop();
  };
  return stop;
}
