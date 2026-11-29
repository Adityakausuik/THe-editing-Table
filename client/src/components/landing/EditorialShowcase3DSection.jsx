import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { m, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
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

const AUTO_ADVANCE_MS = 3800;

/**
 * Curated per-tier 3D orbital curve coordinates ensuring all visible depth layers
 * stay balanced within the stage while preserving natural aspect ratios.
 */
const ORBITAL_CURVE = {
  desktop: {
    x: [0, 248, 442, 575],
    y: [-10, 16, 38, 56],
    scale: [1, 0.80, 0.62, 0.45],
    rotateY: [0, 16, 26, 34],
    rotateZ: [0, 2.2, 3.8, 4.8],
    opacity: [1, 0.94, 0.74, 0],
    zIndex: [50, 40, 30, 20],
    brightness: [1, 0.96, 0.90, 0.85]
  },
  tablet: {
    x: [0, 196, 336, 430],
    y: [-8, 14, 32, 46],
    scale: [1, 0.78, 0.58, 0.42],
    rotateY: [0, 18, 28, 34],
    rotateZ: [0, 2.2, 3.8, 4.8],
    opacity: [1, 0.90, 0.60, 0],
    zIndex: [50, 40, 30, 20],
    brightness: [1, 0.96, 0.90, 0.85]
  },
  mobile: {
    x: [0, 128, 198, 250],
    y: [-6, 14, 28, 40],
    scale: [1, 0.72, 0.50, 0.36],
    rotateY: [0, 22, 30, 36],
    rotateZ: [0, 3, 4.5, 5],
    opacity: [1, 0.78, 0, 0],
    zIndex: [50, 40, 30, 20],
    brightness: [1, 0.93, 0.88, 0.84]
  }
};

/**
 * Computes responsive natural pixel dimensions for an image given viewport tier,
 * maintaining 100% aspect ratio fidelity without cropping or stretching.
 */
function getNaturalCardSize(width, height, isCenter, tier) {
  const ratio = width / height;
  const maxH = tier === "mobile" ? (isCenter ? 236 : 184) : tier === "tablet" ? (isCenter ? 305 : 235) : (isCenter ? 345 : 265);
  const maxW = tier === "mobile" ? (isCenter ? 268 : 186) : tier === "tablet" ? (isCenter ? 370 : 275) : (isCenter ? 450 : 330);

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
 * Computes modular signed orbital distance in [-5, +5) for seamless infinite looping.
 */
function getOrbitalOffset(index, activeIndex, total) {
  let offset = (index - activeIndex + total) % total;
  if (offset > total / 2) offset -= total;
  return offset;
}

export default function EditorialShowcase3DSection() {
  const sectionRef = useRef(null);
  const prevIndexRef = useRef(0);
  const touchStartXRef = useRef(null);

  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [viewportTier, setViewportTier] = useState("desktop");

  const activePhoto = EDITORIAL_FRAMES[activeIndex];
  const total = EDITORIAL_FRAMES.length;

  useEffect(() => {
    prevIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Responsive viewport tier detection (re-renders strictly on breakpoint change)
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

  // Pause auto-progression completely whenever outside viewport
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver !== "function") {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.12 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Automatic continuous looping carousel when visible and active (resets cleanly on manual interaction)
  useEffect(() => {
    if (!isInView || isHovered || isManuallyPaused || shouldReduceMotion) return undefined;

    const timer = window.setTimeout(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTO_ADVANCE_MS);

    return () => window.clearTimeout(timer);
  }, [activeIndex, isInView, isHovered, isManuallyPaused, shouldReduceMotion, total]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Touch swipe navigation on mobile/trackpad
  const onTouchStart = (e) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 42) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  // Scroll-linked subtle depth parallax on background monumental typography (zero React re-renders)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"]
  });
  const bgWordmarkY = useTransform(scrollYProgress, [0, 1], shouldReduceMotion ? [0, 0] : [26, -26]);
  const bgWordmarkX = useTransform(scrollYProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-18, 18]);

  // Visible window of 7 items along the 3D orbital curve (prevents loading/compositing all 10 simultaneously)
  const orbitalSlides = useMemo(() => {
    const curve = ORBITAL_CURVE[viewportTier] || ORBITAL_CURVE.desktop;
    const prevIdx = prevIndexRef.current;

    return EDITORIAL_FRAMES.map((photo, idx) => {
      const offset = getOrbitalOffset(idx, activeIndex, total);
      const prevOffset = getOrbitalOffset(idx, prevIdx, total);
      const isBackWrap = Math.abs(offset - prevOffset) > 2;

      const absOff = Math.abs(offset);
      const stepIdx = Math.min(absOff, 3);
      const sign = offset < 0 ? -1 : offset > 0 ? 1 : 0;
      const inWindow = absOff <= 3;
      const isCenter = offset === 0;
      const size = getNaturalCardSize(photo.width, photo.height, isCenter, viewportTier);

      return {
        photo,
        idx,
        offset,
        absOff,
        inWindow,
        isCenter,
        isBackWrap,
        size,
        target: {
          x: sign * curve.x[stepIdx],
          y: curve.y[stepIdx],
          scale: curve.scale[stepIdx],
          rotateY: shouldReduceMotion ? 0 : -sign * curve.rotateY[stepIdx],
          rotateZ: shouldReduceMotion ? 0 : sign * curve.rotateZ[stepIdx],
          opacity: curve.opacity[stepIdx],
          zIndex: curve.zIndex[stepIdx],
          brightness: curve.brightness[stepIdx]
        }
      };
    });
  }, [activeIndex, total, viewportTier, shouldReduceMotion]);

  return (
    <section
      ref={sectionRef}
      id="creators-chronicle"
      aria-label="Behind The Craft — 3D Editorial Photo Experience"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative z-10 border-b border-[#DED9CD]/80 bg-[#F7F4EC] py-14 sm:py-20 lg:py-24 overflow-hidden select-none scroll-mt-20"
    >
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

      <Container className="relative z-10 max-w-[1320px]">
        {/* ================= 1. EDITORIAL HEADER BAR (Reference 00:09–00:13 Index Rhythm) ================= */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1D2B1F]/12 pb-5 sm:pb-6 mb-6 sm:mb-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-7 bg-[#4E6347]/60" aria-hidden="true" />
              <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#4E6347] font-semibold">
                {activePhoto.index} / {String(total).padStart(2, "0")} &bull; {activePhoto.chapter}
              </span>
            </div>
            <h2 className="flex flex-wrap items-baseline gap-x-2.5 text-2xl sm:text-3xl md:text-4xl lg:text-[2.6rem] font-normal tracking-tight text-[#1D2B1F] leading-tight">
              <span className="font-heading">Beyond The</span>
              <span
                className="font-lavishly text-3xl sm:text-4xl md:text-5xl lg:text-[3.35rem] leading-none text-[#263D2D]"
                style={{ fontFamily: "'Alex Brush', 'Lavishly Yours', cursive" }}
              >
                Editing Table
              </span>
            </h2>
          </div>

          {/* Subtle Editorial Playback & Step Controls */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setIsManuallyPaused((p) => !p)}
              aria-label={isManuallyPaused ? "Resume showcase playback" : "Pause showcase playback"}
              className="h-9 w-9 rounded-full border border-[#1D2B1F]/18 bg-white/70 text-[#1D2B1F] hover:border-[#263D2D] hover:bg-white transition flex items-center justify-center cursor-pointer"
            >
              {isManuallyPaused ? <Play className="h-3.5 w-3.5 ml-0.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photograph"
              className="h-9 w-9 rounded-full border border-[#1D2B1F]/18 bg-white/70 text-[#1D2B1F] hover:border-[#263D2D] hover:bg-white transition flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photograph"
              className="h-9 w-9 rounded-full border border-[#1D2B1F]/18 bg-white/70 text-[#1D2B1F] hover:border-[#263D2D] hover:bg-white transition flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ================= 2. 3D PERSPECTIVE ORBITAL CAROUSEL OVER MONUMENTAL TYPE ================= */}
        <div
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="relative w-full h-[310px] sm:h-[395px] md:h-[435px] lg:h-[465px] flex items-center justify-center overflow-visible"
          style={{ perspective: "1450px" }}
        >
          {/* Monumental Architectural Serif Wordmark anchored behind floating 3D cards (Reference 00:00–00:07) */}
          <m.div
            style={{ x: bgWordmarkX, y: bgWordmarkY }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-2 sm:bottom-0 flex flex-col items-center justify-end overflow-hidden z-0"
          >
            <span className="font-heading text-[3.3rem] sm:text-[5.8rem] md:text-[7.5rem] lg:text-[9.2rem] xl:text-[10.5rem] font-normal uppercase tracking-[-0.03em] leading-[0.86] text-[#1D2B1F]/[0.085] whitespace-nowrap">
              THE CREATORS
            </span>
          </m.div>

          {/* Floating 3D-Perspective Photographic Carousel Window */}
          {orbitalSlides.map(({ photo, idx, absOff, inWindow, isCenter, isBackWrap, size, target }) => {
            if (!inWindow && !isBackWrap) return null;

            return (
              <m.button
                key={photo.id}
                type="button"
                aria-label={`View ${photo.index}: ${photo.title}`}
                aria-current={isCenter ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                initial={false}
                animate={{
                  x: target.x,
                  y: target.y,
                  scale: target.scale,
                  rotateY: target.rotateY,
                  rotateZ: target.rotateZ,
                  opacity: target.opacity,
                  filter: `brightness(${target.brightness})`
                }}
                transition={
                  isBackWrap || shouldReduceMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.85,
                        ease: [0.22, 1, 0.36, 1]
                      }
                }
                style={{
                  zIndex: target.zIndex,
                  width: `${size.width}px`,
                  height: `${size.height}px`,
                  aspectRatio: `${photo.width} / ${photo.height}`,
                  willChange: "transform, opacity",
                  pointerEvents: absOff <= 2 && target.opacity > 0 ? "auto" : "none"
                }}
                className={`absolute origin-center rounded-[2px] overflow-hidden cursor-pointer focus:outline-none ${
                  isCenter
                    ? "shadow-[0_30px_64px_-14px_rgba(24,34,20,0.34),0_12px_26px_rgba(24,34,20,0.14)] ring-1 ring-[#1D2B1F]/10"
                    : "shadow-[0_18px_40px_-12px_rgba(24,34,20,0.24)] hover:ring-1 hover:ring-[#1D2B1F]/25"
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading={isInView && absOff <= 2 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out"
                />
              </m.button>
            );
          })}
        </div>

        {/* ================= 3. CHOREOGRAPHED EDITORIAL STORY & THUMBNAIL RHYTHM (Reference 00:09–00:24 & 00:48–00:54) ================= */}
        <div className="mt-6 sm:mt-8 pt-6 border-t border-[#1D2B1F]/12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Active Slide Animated Editorial Typography */}
          <div className="lg:col-span-5 min-h-[76px]">
            <m.div
              key={activePhoto.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-1.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#4E6347]">{activePhoto.index}</span>
                <span className="h-[1px] w-4 bg-[#4E6347]/40" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#4E6347]">
                  {activePhoto.chapter}
                </span>
              </div>
              <h3 className="font-heading text-xl sm:text-2xl font-normal text-[#1D2B1F] tracking-tight">
                {activePhoto.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#546050] leading-relaxed max-w-md">
                {activePhoto.caption}
              </p>
            </m.div>
          </div>

          {/* 10-Frame Editorial Filmstrip Navigation */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 no-scrollbar lg:justify-end"
              role="tablist"
              aria-label="Editorial photo sequence"
            >
              {EDITORIAL_FRAMES.map((frame, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`${frame.index}: ${frame.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`group relative shrink-0 rounded-[2px] overflow-hidden transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "w-11 h-14 sm:w-12 sm:h-16 ring-2 ring-[#1D2B1F] scale-105 shadow-md"
                        : "w-9 h-12 sm:w-10 sm:h-14 opacity-55 hover:opacity-95 ring-1 ring-[#1D2B1F]/15"
                    }`}
                  >
                    <img
                      src={frame.src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>

            {/* Slim Editorial Auto-Advance Timeline Indicator */}
            <div className="w-full h-[2px] bg-[#1D2B1F]/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#263D2D] transition-all duration-500 ease-out"
                style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
