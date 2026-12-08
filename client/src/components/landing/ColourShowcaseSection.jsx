import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ChevronsLeftRight,
  Layers,
  Palette,
  SlidersHorizontal,
  X
} from "lucide-react";
import Container, { STICKY_STAGE_PAD_CLASS } from "../ui/Container.jsx";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";

// Existing studio fallback assets for the 5 independent scenes
import hero01MeadowPhoto from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import hero02JuttiPhoto from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import hero04GoldPhoto from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import royalCeremonyPhoto from "../../assets/colour-showcase/colour-grade-royal-ceremony.jpg";
import champagnePeachPhoto from "../../assets/colour-showcase/colour-grade-champagne-peach.jpg";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Five independent Color Science & Signature Grading photography scenes.
 * Every scene maintains unique main photography and aligned RAW vs GRADED comparison profiles.
 */
const BASE_COLOUR_SCENES = [
  {
    id: "wedding-ceremony",
    title: "Wedding Ceremony",
    caption: "Regal crimson, sage & sandstone architectural calibration",
    description:
      "Multi-palette ceremonial grading separating bridal scarlet, pistachio silk, and warm sandstone under ambient mandap light.",
    mainImage: royalCeremonyPhoto,
    mainFallback: royalCeremonyPhoto,
    cardObjectPos: "object-[50%_42%]",
    sliderObjectPos: "object-[50%_44%]",
    rawFilter: "saturate(0.08) contrast(0.86) brightness(0.98)",
    gradedFilter: "saturate(1.12) contrast(1.05) brightness(1.02)",
    palette: ["#B22222", "#8FA876", "#C59B73", "#E4C582"]
  },
  {
    id: "bride-portrait",
    title: "Bride Portrait",
    caption: "Natural skin luminance & silk zari micro-contrast",
    description:
      "Natural tones, rich skin detail, and our signature warm grade preserving fine bridal jewellery and luminous handwoven silk.",
    mainImage:
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1200&q=85",
    mainFallback: hero04GoldPhoto,
    cardObjectPos: "object-[50%_20%]",
    sliderObjectPos: "object-[50%_28%]",
    rawFilter: "saturate(0.08) contrast(0.86) brightness(0.98)",
    gradedFilter: "saturate(1.12) contrast(1.05) brightness(1.02)",
    palette: ["#C82332", "#C69850", "#DFB195", "#261E1B"]
  },
  {
    id: "couple-portrait",
    title: "Couple Portrait",
    caption: "Atmospheric sky latitude & ivory couture harmony",
    description:
      "Filmic dual-subject exposure balancing delicate ivory lacework against meadow greens and soft coastal twilight depth.",
    mainImage: hero01MeadowPhoto,
    mainFallback: hero01MeadowPhoto,
    cardObjectPos: "object-[50%_26%]",
    sliderObjectPos: "object-[50%_30%]",
    rawFilter: "saturate(0.08) contrast(0.85) brightness(0.97)",
    gradedFilter: "saturate(1.08) contrast(1.04) brightness(1.02)",
    palette: ["#7E8B63", "#EAE7E0", "#A88F59", "#3B4A38"]
  },
  {
    id: "jewellery-details",
    title: "Jewellery & Details",
    caption: "Precious metal specular recovery & fine-art texture",
    description:
      "Precision micro-contrast shaping for brushed yellow gold, heirloom Kundan craft, silk embroidery, and fine textures.",
    mainImage:
      "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=1200&q=85",
    mainFallback: hero02JuttiPhoto,
    cardObjectPos: "object-center",
    sliderObjectPos: "object-center",
    rawFilter: "saturate(0.08) contrast(0.86) brightness(0.98)",
    gradedFilter: "saturate(1.12) contrast(1.06) brightness(1.02)",
    palette: ["#D4AF37", "#E6D9C7", "#7D6A52", "#2D2926"]
  },
  {
    id: "reception-decor",
    title: "Reception & Decor",
    caption: "Champagne silk radiance & evening floral ambiance",
    description:
      "Luminous high-key reception grading unifying champagne drapery, blush silk, floral arches, and twilight candlelight.",
    mainImage: champagnePeachPhoto,
    mainFallback: champagnePeachPhoto,
    cardObjectPos: "object-[50%_20%]",
    sliderObjectPos: "object-[50%_18%]",
    rawFilter: "saturate(0.08) contrast(0.86) brightness(0.97)",
    gradedFilter: "saturate(1.10) contrast(1.04) brightness(1.02)",
    palette: ["#E8BEAC", "#D8D2C6", "#CF7539", "#3D4C3E"]
  }
];

const COLOUR_FEATURE_HIGHLIGHTS = [
  {
    id: "true-to-life",
    Icon: Palette,
    line1: "True-to-Life",
    line2: "Colours"
  },
  {
    id: "custom-grading",
    Icon: SlidersHorizontal,
    line1: "Custom",
    line2: "Colour Grading"
  },
  {
    id: "film-finish",
    Icon: Layers,
    line1: "Film-Like",
    line2: "Finish"
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getReelGeometry(tier) {
  // Proportional tilted layered card deck geometry across mobile, tablet, and desktop
  if (tier === "mobile") {
    return {
      yStep: 11,
      xShift: 3,
      zActive: 48,
      zSpan: 90
    };
  }
  if (tier === "tablet") {
    return {
      yStep: 20,
      xShift: 5,
      zActive: 70,
      zSpan: 130
    };
  }
  return {
    yStep: 28,
    xShift: 7,
    zActive: 86,
    zSpan: 155
  };
}

export default function ColourShowcaseSection() {
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const scrimRefs = useRef([]);
  const activeIndexRef = useRef(0);
  const manualProgressRef = useRef(0);
  const manualSelectRef = useRef(null);
  const isDraggingSliderRef = useRef(false);
  const sliderId = useId();
  const shouldReduceMotion = useReducedMotion();

  const [viewportTier, setViewportTier] = useState("desktop");
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState(50);
  const [lightboxData, setLightboxData] = useState(null);

  const scenes = BASE_COLOUR_SCENES;
  const activeScene = scenes[activeSceneIndex] || scenes[0];
  const isMobileTier = viewportTier === "mobile";

  // Preload all scene photos on mount so transitions and RAW/GRADED comparisons paint immediately
  useEffect(() => {
    if (typeof window === "undefined") return;
    const urls = new Set();
    scenes.forEach((s) => {
      if (s.mainImage) urls.add(s.mainImage);
      if (s.mainFallback) urls.add(s.mainFallback);
    });
    urls.forEach((src) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
    });
  }, [scenes]);

  // Reset RAW vs GRADED divider smoothly when active scene switches
  useEffect(() => {
    setSliderPos(50);
  }, [activeSceneIndex]);

  // Responsive tier detection preserving identical two-column composition across viewports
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

  // Smooth C-infinity layered deck progression driven by sticky scroll trigger
  const applyReelProgress = useCallback(
    (rawProgress, reducedMotion = false) => {
      const p = clamp(rawProgress, 0, 1);
      const totalTransitions = scenes.length - 1;
      const activeFloat = p * totalTransitions;
      const nextIdx = clamp(Math.round(activeFloat), 0, scenes.length - 1);

      if (!isDraggingSliderRef.current && nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveSceneIndex(nextIdx);
      }

      const geom = getReelGeometry(viewportTier);

      cardRefs.current.forEach((cardEl, i) => {
        if (!cardEl) return;
        const scrimEl = scrimRefs.current[i];

        if (reducedMotion) {
          const isCurrent = i === nextIdx;
          const offset = i - nextIdx;
          gsap.set(cardEl, {
            x: 0,
            y: offset * geom.yStep * 0.65,
            z: isCurrent ? geom.zActive : -40,
            scale: isCurrent ? 1 : 0.92,
            rotationX: 0,
            rotationY: 0,
            rotationZ: isCurrent ? -1.4 : -3.6 + offset * 1.4,
            opacity: Math.abs(offset) <= 2 ? (isCurrent ? 1 : 0.72) : 0,
            zIndex: isCurrent ? 60 : 32 - Math.abs(offset) * 8
          });
          if (scrimEl) gsap.set(scrimEl, { opacity: isCurrent ? 0 : 0.16 });
          return;
        }

        const d = i - activeFloat;
        const absD = Math.abs(d);

        // Compact stacked photo deck keeping subtle tilt and rounded frame layers peeking cleanly behind active card
        const y = geom.yStep * (d / (1 + 0.35 * absD));
        const x = geom.xShift * Math.sin(d * 0.9);
        const z = geom.zActive - geom.zSpan * (1 - Math.exp(-0.55 * d * d));
        const scale = 0.85 + 0.15 * Math.exp(-0.42 * d * d);

        const rotationY = 2.2 * Math.tanh(d * 0.7);
        const rotationX = -1.8 * Math.tanh(d * 0.7);
        const rotationZ = -1.4 - 2.3 * Math.tanh(d * 0.85);

        let opacity = Math.exp(-0.34 * d * d);
        if (absD > 2.2) {
          opacity *= clamp(1 - (absD - 2.2) * 0.9, 0, 1);
        }

        const zIndex = Math.round(60 - absD * 12);

        gsap.set(cardEl, {
          x: Number(x.toFixed(2)),
          y: Number(y.toFixed(2)),
          z: Number(z.toFixed(2)),
          scale: Number(scale.toFixed(4)),
          rotationX: Number(rotationX.toFixed(2)),
          rotationY: Number(rotationY.toFixed(2)),
          rotationZ: Number(rotationZ.toFixed(2)),
          opacity: Number(opacity.toFixed(3)),
          zIndex
        });

        if (scrimEl) {
          const scrimOpacity = (1 - Math.exp(-1.1 * d * d)) * 0.18;
          gsap.set(scrimEl, { opacity: Number(scrimOpacity.toFixed(3)) });
        }
      });
    },
    [scenes.length, viewportTier]
  );

  // Smooth exponential GSAP damper synced with vertical scroll
  useEffect(() => {
    if (typeof window === "undefined" || !trackRef.current) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let targetProgress = 0;
    let currentProgress = 0;
    let isTickerAttached = false;
    let lastTickMs = 0;

    const getExactProgress = () => {
      if (window.innerWidth < 1024) {
        return manualProgressRef.current;
      }
      const el = trackRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const travel = Math.max(1, el.offsetHeight - window.innerHeight);
      return clamp(-rect.top / travel, 0, 1);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0.001, (now - lastTickMs) / 1000));
      lastTickMs = now;
      const alpha = 1 - Math.exp(-12.5 * dt);
      const diff = targetProgress - currentProgress;

      if (Math.abs(diff) < 0.0004) {
        currentProgress = targetProgress;
        applyReelProgress(currentProgress, false);
        gsap.ticker.remove(tick);
        isTickerAttached = false;
        return;
      }

      currentProgress += diff * alpha;
      applyReelProgress(currentProgress, false);
    };

    const ensureTicker = () => {
      if (!isTickerAttached && !reduced) {
        lastTickMs = performance.now();
        isTickerAttached = true;
        gsap.ticker.add(tick);
      }
    };

    const syncTarget = (immediate = false) => {
      targetProgress = getExactProgress();
      if (reduced || immediate) {
        currentProgress = targetProgress;
        applyReelProgress(currentProgress, reduced);
        return;
      }
      ensureTicker();
    };

    manualSelectRef.current = (idx) => {
      const clamped = clamp(idx, 0, scenes.length - 1);
      const frac = clamped / Math.max(1, scenes.length - 1);
      manualProgressRef.current = frac;
      activeIndexRef.current = clamped;
      setActiveSceneIndex(clamped);
      syncTarget(false);
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackRef.current,
        start: 0,
        end: "max",
        onRefresh: () => syncTarget(true),
        onUpdate: () => {
          if (window.innerWidth >= 1024) syncTarget(false);
        }
      });
    }, trackRef);

    const onScrollPassive = () => {
      if (window.innerWidth >= 1024) syncTarget(false);
    };
    const onResize = () => syncTarget(true);
    window.addEventListener("scroll", onScrollPassive, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    syncTarget(true);

    return () => {
      manualSelectRef.current = null;
      window.removeEventListener("scroll", onScrollPassive);
      window.removeEventListener("resize", onResize);
      if (isTickerAttached) {
        gsap.ticker.remove(tick);
      }
      ctx.revert();
    };
  }, [applyReelProgress, scenes.length]);

  const focusCardByScroll = useCallback(
    (idx) => {
      const clamped = clamp(idx, 0, scenes.length - 1);
      if (typeof window !== "undefined" && window.innerWidth < 1024 && manualSelectRef.current) {
        manualSelectRef.current(clamped);
        return;
      }
      const el = trackRef.current;
      if (!el) return;
      const fraction = clamped / Math.max(1, scenes.length - 1);
      const trackTop = window.scrollY + el.getBoundingClientRect().top;
      const travel = Math.max(0, el.offsetHeight - window.innerHeight);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: Math.round(trackTop + fraction * travel),
        behavior: reduced ? "auto" : "smooth"
      });
    },
    [scenes.length]
  );

  const endSliderDrag = useCallback(() => {
    if (!isDraggingSliderRef.current) return;
    isDraggingSliderRef.current = false;
    if (typeof window !== "undefined" && window.innerWidth < 1024) return;
    const el = trackRef.current;
    if (el) {
      const travel = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = clamp(-el.getBoundingClientRect().top / travel, 0, 1);
      const settledIdx = clamp(Math.round(p * (scenes.length - 1)), 0, scenes.length - 1);
      if (settledIdx !== activeIndexRef.current) {
        activeIndexRef.current = settledIdx;
        setActiveSceneIndex(settledIdx);
      }
    }
  }, [scenes.length]);

  useEffect(() => {
    window.addEventListener("pointerup", endSliderDrag);
    window.addEventListener("pointercancel", endSliderDrag);
    window.addEventListener("touchend", endSliderDrag);
    return () => {
      window.removeEventListener("pointerup", endSliderDrag);
      window.removeEventListener("pointercancel", endSliderDrag);
      window.removeEventListener("touchend", endSliderDrag);
    };
  }, [endSliderDrag]);

  useEffect(() => {
    if (!lightboxData) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxData(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxData]);

  return (
    <section
      ref={trackRef}
      id="colour-grading-showcase"
      data-section="colour-grading"
      data-active-scene={activeScene.id}
      aria-label="Colour Science & Signature Grading"
      className="relative z-10 h-auto lg:h-[300vh] bg-[#F7F4EC] text-[#1D2B1F] select-none scroll-mt-16 sm:scroll-mt-[72px]"
    >
      {/* Background fills content on mobile/tablet and pins full-viewport within section bounds on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div className="relative h-full w-full lg:sticky lg:top-0 lg:h-[100svh] overflow-hidden">
          <ConnectedSectionBackground
            variant="colour"
            targetRef={trackRef}
            grainId="colour-showcase-grain"
          />
        </div>
      </div>

      {/* Unified Pinned Two-Column Stage Across Desktop, Tablet & Mobile */}
      <div className={`relative z-10 lg:sticky lg:top-[72px] w-full overflow-hidden flex items-center ${STICKY_STAGE_PAD_CLASS}`}>
        <Container className="relative z-10">
          <div className="grid grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] items-center gap-2.5 sm:gap-7 lg:gap-12">
            {/* LEFT SIDE: Dominant Featured Wedding Photo + Tilted Sage & Photography Layer Stack */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0.9, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex items-center justify-center"
            >
              <div
                className="relative w-full h-[196px] sm:h-[320px] md:h-[360px] lg:h-[420px] xl:h-[480px] flex items-center justify-center overflow-visible"
                style={{ perspective: "1350px", transformStyle: "preserve-3d" }}
              >
                {/* Layered Soft Sage-Green Architectural Mat Plates Peeking Top & Bottom Behind Active Photo */}
                <div
                  aria-hidden="true"
                  style={{ transform: "rotate(-5.8deg) translate(-2px, -1px)" }}
                  className="pointer-events-none absolute w-[108px] sm:w-[202px] md:w-[240px] lg:w-[318px] xl:w-[398px] aspect-[4/3.65] rounded-[12px] sm:rounded-[20px] bg-[#94A495]/88 border border-white/55 shadow-[0_18px_38px_-14px_rgba(30,45,32,0.28)] z-[4]"
                />
                <div
                  aria-hidden="true"
                  style={{ transform: "rotate(-3.1deg) translateY(-1px)" }}
                  className="pointer-events-none absolute w-[116px] sm:w-[216px] md:w-[255px] lg:w-[338px] xl:w-[422px] aspect-[4/3.38] rounded-[12px] sm:rounded-[20px] bg-[#BAC7B9]/92 border border-white/80 shadow-[0_18px_40px_-14px_rgba(30,45,32,0.22)] z-[6]"
                />

                {/* Interactive Scroll-Driven Layered Photography Deck */}
                {scenes.map((scene, idx) => {
                  const isActive = idx === activeSceneIndex;
                  return (
                    <div
                      key={scene.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      data-colour-reel-card={scene.id}
                      data-active={isActive ? "true" : "false"}
                      role="button"
                      tabIndex={0}
                      aria-label={scene.title}
                      onClick={() => {
                        if (isActive) {
                          setLightboxData({
                            src: scene.mainImage,
                            fallbackSrc: scene.mainFallback,
                            title: scene.title,
                            subtitle: scene.caption,
                            note: scene.description,
                            palette: scene.palette
                          });
                        } else {
                          focusCardByScroll(idx);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          focusCardByScroll(idx);
                        }
                      }}
                      style={{
                        transformStyle: "preserve-3d",
                        backfaceVisibility: "hidden",
                        willChange: "transform, opacity"
                      }}
                      className="absolute origin-center w-[124px] sm:w-[230px] md:w-[270px] lg:w-[356px] xl:w-[446px] aspect-[4/3] rounded-[12px] sm:rounded-[20px] overflow-hidden border-[2px] sm:border-[3px] border-[#FCFBF7] ring-1 ring-[#263D2D]/10 bg-[#EAE6DC] shadow-[0_22px_50px_-14px_rgba(24,36,24,0.32)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#265336]"
                    >
                      <img
                        src={scene.mainImage}
                        alt={scene.title}
                        loading="eager"
                        decoding="async"
                        draggable={false}
                        onError={(e) => {
                          if (scene.mainFallback && e.currentTarget.src !== scene.mainFallback) {
                            e.currentTarget.src = scene.mainFallback;
                          }
                        }}
                        className={`w-full h-full object-cover ${scene.cardObjectPos || "object-[50%_24%]"} transition-[filter] duration-500 ease-out`}
                      />

                      {/* Subtle recessed depth veil only for inactive stack cards */}
                      <div
                        ref={(el) => {
                          scrimRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[#E7ECE4]/40"
                        style={{ opacity: isActive ? 0 : 0.18 }}
                      />
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* RIGHT SIDE: Editorial Eyebrow, Serif Dual-Tone Headline, 3 Highlights & RAW/GRADED Slider */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0.9, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-20 flex flex-col gap-2 sm:gap-3.5 lg:gap-4 min-w-0"
            >
              {/* Small Eyebrow Pill */}
              <div>
                <div className="inline-flex items-center gap-1 sm:gap-2 rounded-full bg-white/90 border border-[#D7DDD2] px-2 py-[2.5px] sm:px-3.5 sm:py-1 shadow-[0_2px_10px_rgba(30,45,32,0.06)]">
                  <SlidersHorizontal
                    style={{
                      width: isMobileTier ? "9px" : "13px",
                      height: isMobileTier ? "9px" : "13px",
                      flexShrink: 0
                    }}
                    className="text-[#265336]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className="font-sans text-[7px] sm:text-[11px] font-medium tracking-[0.01em] text-[#2B352D] whitespace-nowrap">
                    Our Colour Expertise
                  </span>
                </div>
              </div>

              {/* Main Editorial Serif Headline & Supporting Tagline */}
              <div>
                <h2 className="font-heading text-[16px] sm:text-[1.85rem] lg:text-[2.45rem] xl:text-[2.85rem] font-normal leading-[1.04] tracking-[-0.02em] text-[#151816]">
                  Colour Science &amp;
                  <span className="italic font-normal text-[#1F5E34] block mt-0.5">
                    Signature Grading
                  </span>
                </h2>
                <p className="mt-1 sm:mt-2 font-sans text-[7.8px] sm:text-[13px] lg:text-[14.5px] font-normal text-[#4F5A51] leading-snug">
                  Cinematic colour, consistent storytelling.
                </p>
              </div>

              {/* Three Editorial Feature Highlights Divided by Subtle Vertical Hairlines */}
              <div
                data-testid="colour-feature-highlights"
                className="flex items-center justify-between gap-1 sm:gap-2.5 lg:gap-4 py-0.5 sm:py-1"
              >
                {COLOUR_FEATURE_HIGHLIGHTS.map(({ id, Icon, line1, line2 }, idx) => (
                  <div
                    key={id}
                    className={`flex items-center gap-1 sm:gap-2.5 min-w-0 ${
                      idx > 0 ? "border-l border-[#263D2D]/15 pl-1.5 sm:pl-3 lg:pl-4" : ""
                    }`}
                  >
                    <Icon
                      style={{
                        width: isMobileTier ? "10px" : "20px",
                        height: isMobileTier ? "10px" : "20px",
                        flexShrink: 0
                      }}
                      className="text-[#265336]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="font-sans text-[5.8px] sm:text-[9.8px] md:text-[10.8px] lg:text-[12.5px] font-medium leading-[1.16] text-[#1D241E] whitespace-nowrap">
                      <span className="block">{line1}</span>
                      <span className="block">{line2}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive Draggable RAW vs GRADED Comparison Slider */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeScene.id}
                  data-testid="active-scene-content"
                  data-active-scene-panel={activeScene.id}
                  initial={shouldReduceMotion ? false : { opacity: 0.72 }}
                  animate={{ opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0.72 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="min-w-0"
                >
                  <div
                    className="relative w-full h-[104px] sm:h-[185px] md:h-[206px] lg:h-[234px] xl:h-[268px] rounded-[10px] sm:rounded-[18px] overflow-hidden border-[2px] sm:border-[3px] border-[#FCFBF7] ring-1 ring-[#263D2D]/10 bg-[#EAE6DC] select-none shadow-[0_18px_42px_-12px_rgba(24,36,24,0.22)]"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      isDraggingSliderRef.current = true;
                    }}
                  >
                    {/* LEFT: RAW Image */}
                    <img
                      src={activeScene.mainImage}
                      alt={`${activeScene.title} RAW reference`}
                      draggable={false}
                      onError={(e) => {
                        if (activeScene.mainFallback && e.currentTarget.src !== activeScene.mainFallback) {
                          e.currentTarget.src = activeScene.mainFallback;
                        }
                      }}
                      style={{ filter: activeScene.rawFilter }}
                      className={`h-full w-full object-cover ${activeScene.sliderObjectPos || "object-[50%_26%]"}`}
                    />

                    {/* RIGHT: GRADED Image matched pixel-for-pixel via clip-path */}
                    <div
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                      style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                    >
                      <img
                        src={activeScene.mainImage}
                        alt={`${activeScene.title} GRADED output`}
                        draggable={false}
                        onError={(e) => {
                          if (activeScene.mainFallback && e.currentTarget.src !== activeScene.mainFallback) {
                            e.currentTarget.src = activeScene.mainFallback;
                          }
                        }}
                        style={{ filter: activeScene.gradedFilter }}
                        className={`h-full w-full object-cover ${activeScene.sliderObjectPos || "object-[50%_26%]"}`}
                      />
                    </div>

                    {/* Clean RAW & GRADED Pill Badges Matching Reference Palette */}
                    <span className="pointer-events-none absolute top-1.5 left-1.5 sm:top-3 sm:left-3 rounded-full bg-[#242624]/75 border border-white/15 px-1.5 sm:px-2.5 py-[2px] sm:py-0.5 text-[6.5px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] text-white backdrop-blur-sm z-10">
                      RAW
                    </span>
                    <span className="pointer-events-none absolute top-1.5 right-1.5 sm:top-3 sm:right-3 rounded-full bg-[#215C35] border border-white/20 px-1.5 sm:px-2.5 py-[2px] sm:py-0.5 text-[6.5px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] text-white shadow-sm z-10">
                      GRADED
                    </span>

                    {/* Draggable Crisp White Center Divider & Circular Handle */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] sm:w-[2px] bg-white/95 shadow-[0_0_8px_rgba(0,0,0,0.3)] z-10"
                      style={{ left: `${sliderPos}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-5 w-5 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white text-[#1E3324] shadow-[0_4px_14px_rgba(0,0,0,0.22)] ring-1 ring-[#263D2D]/10">
                        <ChevronsLeftRight
                          style={{
                            width: isMobileTier ? "11px" : "15px",
                            height: isMobileTier ? "11px" : "15px",
                            flexShrink: 0
                          }}
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    {/* Accessible Interactive Range Input Supporting Mouse & Touch Drag */}
                    <input
                      id={`${sliderId}-${activeScene.id}`}
                      data-testid="colour-comparison-slider"
                      type="range"
                      min="0"
                      max="100"
                      value={sliderPos}
                      aria-label={`Compare RAW and GRADED for ${activeScene.title}`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        isDraggingSliderRef.current = true;
                      }}
                      onPointerUp={endSliderDrag}
                      onPointerCancel={endSliderDrag}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        isDraggingSliderRef.current = true;
                      }}
                      onTouchEnd={endSliderDrag}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setSliderPos(Number(e.target.value))}
                      className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 z-20"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </Container>
      </div>

      {/* High-Resolution Photograph Inspection Lightbox Modal */}
      {typeof document !== "undefined" &&
        lightboxData &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setLightboxData(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${lightboxData.title} full color inspection`}
          >
            <div
              className="relative max-w-3xl w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-white/20 bg-[#162118] text-white shadow-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLightboxData(null)}
                aria-label="Close photograph viewer"
                className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative rounded-2xl overflow-hidden bg-black/60 flex items-center justify-center max-h-[58vh]">
                <img
                  src={lightboxData.src}
                  alt={lightboxData.title}
                  onError={(e) => {
                    if (lightboxData.fallbackSrc && e.currentTarget.src !== lightboxData.fallbackSrc) {
                      e.currentTarget.src = lightboxData.fallbackSrc;
                    }
                  }}
                  className="max-h-[58vh] w-auto max-w-full object-contain mx-auto"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-white/10 pt-3">
                <div>
                  <span className="text-[10px] font-semibold tracking-widest uppercase text-[#93B89C]">
                    {lightboxData.subtitle}
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-normal text-white">
                    {lightboxData.title}
                  </h3>
                  <p className="text-xs text-white/80 mt-0.5">{lightboxData.note}</p>
                </div>

                {Array.isArray(lightboxData.palette) && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {lightboxData.palette.map((hex) => (
                      <span
                        key={hex}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/90"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        {hex}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
