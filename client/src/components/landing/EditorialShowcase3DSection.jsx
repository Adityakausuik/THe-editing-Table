import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion
} from "framer-motion";
import Container from "../ui/Container.jsx";

import img01 from "../../assets/editorial-3d/01-creators-before.webp";
import img02 from "../../assets/editorial-3d/02-desk-craft.webp";
import img03 from "../../assets/editorial-3d/03-studio-doorway.webp";
import img04 from "../../assets/editorial-3d/04-skyline-vision.webp";
import img05 from "../../assets/editorial-3d/05-collective-rooftop.webp";
import img06 from "../../assets/editorial-3d/06-anniversary-trio.webp";
import img07 from "../../assets/editorial-3d/07-anniversary-team.webp";
import img08 from "../../assets/editorial-3d/08-ceremony-petals.webp";
import img09 from "../../assets/editorial-3d/09-royal-color-grade.webp";
import img10 from "../../assets/editorial-3d/10-royal-monochrome.webp";

/**
 * Curated 10-photo editorial collection preserving each photograph's exact
 * natural pixel aspect ratio so no portrait or wide group image is ever stretched or cropped.
 */
const EDITORIAL_FRAMES = [
  {
    id: "ed-01",
    index: "01",
    src: img01,
    width: 800,
    height: 1000,
    chapter: "Origins",
    title: "Creators In Their Own Way",
    caption: "Before they became part of The Editing Table, each artist brought their own distinctive rhythm and eye.",
    alt: "The Editing Table creators collage with handwritten story note"
  },
  {
    id: "ed-02",
    index: "02",
    src: img02,
    width: 819,
    height: 1024,
    chapter: "Leadership",
    title: "Craft At The Editing Table",
    caption: "Focused post-production supervision where every timeline cut and skin tone balance is reviewed frame by frame.",
    alt: "Founder working at the editing desk with laptop"
  },
  {
    id: "ed-03",
    index: "03",
    src: img03,
    width: 616,
    height: 1024,
    chapter: "Presence",
    title: "Quiet Confidence & Precision",
    caption: "Rooted in discipline, tailoring visual storytelling for filmmakers and global creative houses.",
    alt: "Creative director portrait in glass studio doorway"
  },
  {
    id: "ed-04",
    index: "04",
    src: img04,
    width: 565,
    height: 1024,
    chapter: "Horizon",
    title: "Global Skyline Perspective",
    caption: "Bridging continents and creative time zones while keeping a unified editorial signature.",
    alt: "Creator overlooking modern skyline from glass balcony"
  },
  {
    id: "ed-05",
    index: "05",
    src: img05,
    width: 1024,
    height: 576,
    chapter: "Collective",
    title: "One Collective Standard",
    caption: "Our dedicated roster of editors, colorists, and visual storytellers standing behind every delivery.",
    alt: "The Editing Table full team rooftop portrait"
  },
  {
    id: "ed-06",
    index: "06",
    src: img06,
    width: 682,
    height: 1024,
    chapter: "Culture",
    title: "Shared Milestones",
    caption: "Building long-term trust starts with celebrating the people who shape every project together.",
    alt: "The Editing Table anniversary celebration with three team members"
  },
  {
    id: "ed-07",
    index: "07",
    src: img07,
    width: 1024,
    height: 682,
    chapter: "Community",
    title: "The Artists Behind The Suite",
    caption: "A collaborative creative family turning thousands of raw hours into timeless visual heirlooms.",
    alt: "Team women gathered around anniversary celebration table"
  },
  {
    id: "ed-08",
    index: "08",
    src: img08,
    width: 1024,
    height: 682,
    chapter: "Warmth",
    title: "Preserving True Emotion",
    caption: "Organic luminance and natural festive tones calibrated to honor every heirloom memory.",
    alt: "Indian royal wedding ceremony around rose petal brass bowl"
  },
  {
    id: "ed-09",
    index: "09",
    src: img09,
    width: 682,
    height: 1024,
    chapter: "Chromatic",
    title: "Richness In Natural Color",
    caption: "Filmic color grading that lets sage greens, bridal blush, and warm marigold breathe effortlessly.",
    alt: "Full-color royal wedding bridal portrait with family"
  },
  {
    id: "ed-10",
    index: "10",
    src: img10,
    width: 682,
    height: 1024,
    chapter: "Monochrome",
    title: "Timeless Luminance & Contrast",
    caption: "Refined black-and-white finishing stripped down to pure expression, texture, and light.",
    alt: "Fine-art black and white bridal family portrait"
  }
];

const TOTAL_FRAMES = EDITORIAL_FRAMES.length;
const ORBIT_START = 0.13;
const ORBIT_END = 0.85;
const ORBIT_SPAN = ORBIT_END - ORBIT_START;

// Dense keyframe sampling [0.00 -> 1.00] so MotionValue useTransform evaluates smoothly at every scroll pixel
const PROGRESS_STOPS = Array.from({ length: 41 }, (_, idx) => Number((idx / 40).toFixed(3)));

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Computes base natural pixel dimensions per responsive tier while preserving
 * exact photo aspect ratio (no stretching or cropping).
 */
function getBaseCardSize(width, height, tier) {
  const ratio = width / height;
  const maxH = tier === "mobile" ? 172 : tier === "tablet" ? 215 : 262;
  const maxW = tier === "mobile" ? 215 : tier === "tablet" ? 280 : 350;

  let cardH = maxH;
  let cardW = cardH * ratio;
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
 * Computes initial flat horizontal showcase positions (matching reference frame 00:00–00:01)
 * using gap-aware row packing so mixed portrait/landscape photographs never overlap or clip.
 */
function buildInitialHorizontalRow(sizes, tier) {
  const scale = tier === "mobile" ? 0.30 : tier === "tablet" ? 0.40 : 0.39;
  const gap = tier === "mobile" ? 11 : tier === "tablet" ? 16 : 16;

  if (tier === "desktop") {
    const widths = sizes.map((s) => s.width * scale);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * (sizes.length - 1);
    let cursorX = -totalW / 2;
    return widths.map((w) => {
      const centerX = cursorX + w / 2;
      cursorX += w + gap;
      return { x: centerX, y: -48, scale };
    });
  }

  // Two clean horizontal rows of 5 for tablet & mobile so every image stays legible without overflow
  const rows = [sizes.slice(0, 5), sizes.slice(5, 10)];
  const rowYs = tier === "tablet" ? [-86, 46] : [-58, 34];
  const positions = [];

  rows.forEach((rowItems, rIdx) => {
    const widths = rowItems.map((s) => s.width * scale);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * (rowItems.length - 1);
    let cursorX = -totalW / 2;
    widths.forEach((w) => {
      const centerX = cursorX + w / 2;
      cursorX += w + gap;
      positions.push({ x: centerX, y: rowYs[rIdx], scale });
    });
  });

  return positions;
}

/**
 * Computes the complete scroll-driven 3D orbital curve table for card index `idx`
 * across all 41 scroll stops:
 *   1. 0.00 -> 0.13 : Smooth 3D breakout from flat horizontal row into orbital ring
 *   2. 0.13 -> 0.85 : Parametric 3D cylindrical/helical rotation centering every card in turn
 *   3. 0.85 -> 1.00 : Background cards dissolve into depth as hero showcase settles & releases
 */
function computeCardCurveSamples(idx, initPos, tier, shouldReduceMotion) {
  const cfg =
    tier === "mobile"
      ? { rx: 128, rz: 145, yWave: 32, maxYRot: 30, backScale: 0.40, frontScale: 1.04 }
      : tier === "tablet"
      ? { rx: 255, rz: 165, yWave: 40, maxYRot: 36, backScale: 0.48, frontScale: 1.08 }
      : { rx: 410, rz: 215, yWave: 54, maxYRot: 42, backScale: 0.50, frontScale: 1.18 };

  const xs = [];
  const ys = [];
  const zs = [];
  const scales = [];
  const rotateYs = [];
  const rotateXs = [];
  const rotateZs = [];
  const opacities = [];
  const zIndexes = [];

  for (const p of PROGRESS_STOPS) {
    // Active focus index smoothly advances from 0 to 9 across the central orbital scroll span
    const orbitProgress = clamp01((p - ORBIT_START) / ORBIT_SPAN);
    const focusCard = orbitProgress * (TOTAL_FRAMES - 1);

    // Circular angular coordinate (infinite continuity across wraparound via trig)
    const theta = ((idx - focusCard) * 2 * Math.PI) / TOTAL_FRAMES;
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    const depthNorm = (c + 1) / 2; // 1 = front center, 0 = far rear
    const frontness = Math.pow(depthNorm, 1.85);

    let ox = s * cfg.rx;
    let oz = shouldReduceMotion ? 0 : c * cfg.rz;
    // Vertical helical arc settles flat onto focal center as a card reaches foreground frontness = 1
    let oy = -10 + (1 - frontness) * (cfg.yWave * Math.sin(theta + idx * 1.1) - 10 * c);
    let oScale = lerp(cfg.backScale, cfg.frontScale, Math.pow(depthNorm, 1.45));
    let oRotY = shouldReduceMotion ? 0 : -s * cfg.maxYRot;
    let oRotX = shouldReduceMotion ? 0 : (1 - frontness) * Math.cos(theta + idx * 0.7) * 9;
    let oRotZ = shouldReduceMotion ? 0 : (1 - frontness) * s * 4.5;
    let oOpacity = lerp(0.36, 1.0, Math.pow(depthNorm, 0.85));
    let oZ = Math.round(12 + 48 * depthNorm);

    // Blend Phase 1: Initial horizontal row -> 3D orbital volume
    const enterMix = smoothstep(0.0, ORBIT_START, p);
    let x = lerp(initPos.x, ox, enterMix);
    let y = lerp(initPos.y, oy, enterMix);
    let z = lerp(0, oz, enterMix);
    let scale = lerp(initPos.scale, oScale, enterMix);
    let rotY = lerp(0, oRotY, enterMix);
    let rotX = lerp(0, oRotX, enterMix);
    let rotZ = lerp(0, oRotZ, enterMix);
    let opacity = lerp(1, oOpacity, enterMix);
    let zIndex = enterMix < 0.05 ? 20 : oZ;

    // Blend Phase 3: Closing showcase convergence before sticky release (reference 00:05–00:07)
    if (p > ORBIT_END) {
      const finaleMix = smoothstep(ORBIT_END, 0.93, p);
      const settleMix = smoothstep(0.92, 1.0, p);

      if (idx === TOTAL_FRAMES - 1) {
        // Signature final frame swells briefly at center, then gracefully settles for clean section exit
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
        // Supporting cards recede into 3D space behind the closing centerpiece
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

/**
 * Pure GPU-accelerated MotionValue card component: executes zero React re-renders during scrolling.
 */
function ScrollCard3D({
  photo,
  idx,
  size,
  initPos,
  tier,
  motionProgress,
  shouldReduceMotion,
  onSelect
}) {
  const curves = useMemo(
    () => computeCardCurveSamples(idx, initPos, tier, shouldReduceMotion),
    [idx, initPos, tier, shouldReduceMotion]
  );

  const x = useTransform(motionProgress, PROGRESS_STOPS, curves.xs);
  const y = useTransform(motionProgress, PROGRESS_STOPS, curves.ys);
  const z = useTransform(motionProgress, PROGRESS_STOPS, curves.zs);
  const scale = useTransform(motionProgress, PROGRESS_STOPS, curves.scales);
  const rotateY = useTransform(motionProgress, PROGRESS_STOPS, curves.rotateYs);
  const rotateX = useTransform(motionProgress, PROGRESS_STOPS, curves.rotateXs);
  const rotateZ = useTransform(motionProgress, PROGRESS_STOPS, curves.rotateZs);
  const opacity = useTransform(motionProgress, PROGRESS_STOPS, curves.opacities);
  const zIndex = useTransform(motionProgress, PROGRESS_STOPS, curves.zIndexes);

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`Scroll to ${photo.index}: ${photo.title}`}
      onClick={() => onSelect(idx)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(idx);
        }
      }}
      style={{
        x,
        y,
        z,
        scale,
        rotateY,
        rotateX,
        rotateZ,
        opacity,
        zIndex,
        width: `${size.width}px`,
        height: `${size.height}px`,
        aspectRatio: `${photo.width} / ${photo.height}`,
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        outline: "1px solid transparent",
        willChange: "transform, opacity"
      }}
      className="absolute origin-center rounded-[2px] overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D] shadow-[0_24px_54px_-14px_rgba(24,34,20,0.32),0_10px_24px_rgba(24,34,20,0.12)]"
    >
      <img
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading="eager"
        decoding="async"
        draggable={false}
        className="w-full h-full object-cover object-top"
      />
    </motion.div>
  );
}

export default function EditorialShowcase3DSection() {
  const trackRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [viewportTier, setViewportTier] = useState("desktop");

  // Responsive tier detection (strictly re-renders only on breakpoint change)
  useEffect(() => {
    const updateTier = () => {
      const w = window.innerWidth;
      const next = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
      setViewportTier((prev) => (prev === next ? prev : next));
    };
    updateTier();
    window.addEventListener("resize", updateTier, { passive: true });
    return () => window.removeEventListener("resize", updateTier);
  }, []);

  // Scroll-linked progress over the pinned outer track
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"]
  });

  // Smooth velocity-responsive spring so wheel, trackpad, and touch scrolling glide effortlessly
  const springProgress = useSpring(scrollYProgress, {
    stiffness: 185,
    damping: 30,
    mass: 0.25,
    restDelta: 0.0005
  });

  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  // Parallax drift on background monumental typography
  const bgWordmarkY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [18, -22]);
  const bgWordmarkX = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-14, 14]);

  const cardSizes = useMemo(
    () => EDITORIAL_FRAMES.map((photo) => getBaseCardSize(photo.width, photo.height, viewportTier)),
    [viewportTier]
  );

  const initialPositions = useMemo(
    () => buildInitialHorizontalRow(cardSizes, viewportTier),
    [cardSizes, viewportTier]
  );

  // Clicking any card smoothly scrolls the track to that card's 3D focal peak
  const scrollToFrame = useCallback(
    (idx) => {
      const node = trackRef.current;
      if (!node) return;
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, idx));
      const targetP = ORBIT_START + (clamped / (TOTAL_FRAMES - 1)) * ORBIT_SPAN;
      const trackTop = window.scrollY + node.getBoundingClientRect().top;
      const travel = Math.max(0, node.offsetHeight - window.innerHeight);
      window.scrollTo({
        top: Math.round(trackTop + targetP * travel),
        behavior: shouldReduceMotion ? "auto" : "smooth"
      });
    },
    [shouldReduceMotion]
  );

  return (
    <section
      ref={trackRef}
      id="creators-chronicle"
      aria-label="Behind The Craft — Scroll-Driven 3D Editorial Showcase"
      className="relative z-10 h-[340vh] sm:h-[360vh] lg:h-[380vh] bg-[#F7F4EC] select-none scroll-mt-16"
    >
      {/* Pinned sticky viewport stage that remains centered during the 3D scroll journey */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-center pt-16 pb-6 sm:pt-20 sm:pb-10">
        {/* Subtle architectural paper grain matching the reference editorial aesthetic */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.20] mix-blend-multiply"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <filter id="editorial-gallery-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.84  0 0 0 0 0.78  0 0 0 0.5 0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#editorial-gallery-grain)" />
        </svg>

        {/* 3D Scroll-Driven Orbital Carousel Over Monumental Serif Wordmark */}
        <Container className="relative flex-1 min-h-0 max-w-[1320px] flex items-center justify-center">
          {/* Isolated z-0 backdrop layer prevents preserve-3d Z-buffer clipping with rear orbital cards */}
          <motion.div
            style={{ x: bgWordmarkX, y: bgWordmarkY }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-8 flex flex-col items-center justify-end overflow-hidden z-0"
          >
            <span className="font-heading text-[3.3rem] sm:text-[6rem] md:text-[7.8rem] lg:text-[9.8rem] xl:text-[11.2rem] font-normal uppercase tracking-[-0.03em] leading-[0.86] text-[#1D2B1F]/[0.085] whitespace-nowrap">
              THE CREATORS
            </span>
          </motion.div>

          {/* True CSS 3D Perspective Stage */}
          <div
            className="relative z-10 w-full h-full flex items-center justify-center overflow-visible"
            style={{ perspective: "1450px", transformStyle: "preserve-3d" }}
          >
            {EDITORIAL_FRAMES.map((photo, idx) => (
              <ScrollCard3D
                key={photo.id}
                photo={photo}
                idx={idx}
                size={cardSizes[idx]}
                initPos={initialPositions[idx]}
                tier={viewportTier}
                motionProgress={motionProgress}
                shouldReduceMotion={Boolean(shouldReduceMotion)}
                onSelect={scrollToFrame}
              />
            ))}
          </div>
        </Container>
      </div>
    </section>
  );
}
