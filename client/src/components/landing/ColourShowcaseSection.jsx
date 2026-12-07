import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SlidersHorizontal, X } from "lucide-react";
import Container from "../ui/Container.jsx";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";

// Existing studio fallback assets for the 5 independent scenes (zero overlap)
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
    id: "bride-portrait",
    title: "Bride Portrait",
    caption: "Natural skin luminance & silk zari micro-contrast",
    description:
      "Natural tones, rich skin detail, and our signature warm grade preserving fine bridal jewellery and luminous handwoven silk.",
    mainImage: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1200&q=85",
    mainFallback: hero04GoldPhoto,
    cardObjectPos: "object-[50%_20%]",
    sliderObjectPos: "object-[50%_28%]",
    rawFilter: "saturate(0.18) contrast(0.86) brightness(0.96)",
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
    rawFilter: "saturate(0.24) contrast(0.84) brightness(0.95)",
    gradedFilter: "saturate(1.08) contrast(1.04) brightness(1.02)",
    palette: ["#7E8B63", "#EAE7E0", "#A88F59", "#3B4A38"]
  },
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
    rawFilter: "saturate(0.22) contrast(0.85) brightness(0.94)",
    gradedFilter: "saturate(1.10) contrast(1.04) brightness(1.01)",
    palette: ["#B22222", "#8FA876", "#C59B73", "#E4C582"]
  },
  {
    id: "jewellery-details",
    title: "Jewellery & Details",
    caption: "Precious metal specular recovery & fine-art texture",
    description:
      "Precision micro-contrast shaping for brushed yellow gold, heirloom Kundan craft, silk embroidery, and fine textures.",
    mainImage: "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=1200&q=85",
    mainFallback: hero02JuttiPhoto,
    cardObjectPos: "object-center",
    sliderObjectPos: "object-center",
    rawFilter: "saturate(0.20) contrast(0.86) brightness(0.96)",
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
    rawFilter: "saturate(0.22) contrast(0.85) brightness(0.95)",
    gradedFilter: "saturate(1.10) contrast(1.04) brightness(1.02)",
    palette: ["#E8BEAC", "#D8D2C6", "#CF7539", "#3D4C3E"]
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getReelGeometry(tier) {
  // Identical spatial proportions scaled smoothly with card width across breakpoints
  if (tier === "mobile") {
    return {
      yStep: 68,
      xShift: 7,
      zActive: 75,
      zSpan: 155
    };
  }
  if (tier === "tablet") {
    return {
      yStep: 112,
      xShift: 12,
      zActive: 95,
      zSpan: 195
    };
  }
  return {
    yStep: 146,
    xShift: 16,
    zActive: 115,
    zSpan: 245
  };
}

export default function ColourShowcaseSection() {
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const glowRefs = useRef([]);
  const scrimRefs = useRef([]);
  const activeIndexRef = useRef(0);
  const isDraggingSliderRef = useRef(false);
  const sliderId = useId();

  const [viewportTier, setViewportTier] = useState("desktop");
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState(50);
  const [lightboxData, setLightboxData] = useState(null);

  const scenes = BASE_COLOUR_SCENES;
  const activeScene = scenes[activeSceneIndex] || scenes[0];

  // Preload all scene photos on mount so AnimatePresence scene transitions paint without delay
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

  // Reset RAW vs GRADED comparison divider cleanly whenever active scene switches
  useEffect(() => {
    setSliderPos(50);
  }, [activeSceneIndex]);

  // Responsive tier detection matching identical proportional scaling across screens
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

  // C-infinity continuous 3D vertical curve solver driven at 60/120fps on GPU transforms + opacity only
  const applyReelProgress = useCallback(
    (rawProgress, reducedMotion = false) => {
      const p = clamp(rawProgress, 0, 1);
      const totalTransitions = scenes.length - 1;
      const activeFloat = p * totalTransitions;
      const nextIdx = clamp(Math.round(activeFloat), 0, scenes.length - 1);

      // Preserve uninterrupted comparison dragging when user actively scrubs the RAW/GRADED slider
      if (!isDraggingSliderRef.current && nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveSceneIndex(nextIdx);
      }

      const geom = getReelGeometry(viewportTier);

      cardRefs.current.forEach((cardEl, i) => {
        if (!cardEl) return;
        const glowEl = glowRefs.current[i];
        const scrimEl = scrimRefs.current[i];

        if (reducedMotion) {
          const isCurrent = i === nextIdx;
          const offset = i - nextIdx;
          gsap.set(cardEl, {
            x: 0,
            y: offset * (viewportTier === "mobile" ? 44 : 90),
            z: isCurrent ? geom.zActive : -80,
            scale: isCurrent ? 1 : 0.84,
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            opacity: Math.abs(offset) <= 1 ? (isCurrent ? 1 : 0.65) : 0,
            zIndex: isCurrent ? 60 : 30 - Math.abs(offset) * 8
          });
          if (glowEl) gsap.set(glowEl, { opacity: isCurrent ? 1 : 0 });
          if (scrimEl) gsap.set(scrimEl, { opacity: isCurrent ? 0 : 0.25 });
          return;
        }

        const d = i - activeFloat;
        const absD = Math.abs(d);

        // Smooth C-infinity rational curve & Gaussian bells (zero piecewise kinks or jerks)
        const y = geom.yStep * (d / (1 + 0.30 * absD));
        const x = geom.xShift * (d / (1 + 0.35 * absD));
        const z = geom.zActive - geom.zSpan * (1 - Math.exp(-0.42 * d * d));
        const scale = 0.54 + 0.46 * Math.exp(-0.24 * d * d);

        const rotationY = 7.5 + 4.5 * Math.tanh(absD * 0.9);
        const rotationX = -7.0 * Math.tanh(d * 0.85);
        const rotationZ = -1.2 + 2.4 * Math.tanh(d * 0.8);

        let opacity = Math.exp(-0.21 * d * d);
        if (absD > 2.0) {
          opacity *= clamp(1 - (absD - 2.0) * 0.85, 0, 1);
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

        if (glowEl) {
          const glowOpacity = Math.exp(-4.0 * d * d);
          gsap.set(glowEl, { opacity: Number(glowOpacity.toFixed(3)) });
        }

        if (scrimEl) {
          const scrimOpacity = (1 - Math.exp(-1.1 * d * d)) * 0.34;
          gsap.set(scrimEl, { opacity: Number(scrimOpacity.toFixed(3)) });
        }
      });
    },
    [scenes.length, viewportTier]
  );

  // Persistent exponential GSAP ticker damper driven by isolated ScrollTrigger (zero tween restart jitter)
  useEffect(() => {
    if (typeof window === "undefined" || !trackRef.current) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let targetProgress = 0;
    let currentProgress = 0;
    let isTickerAttached = false;
    let lastTickMs = 0;

    const getExactProgress = () => {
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
      // Exponential time-constant filter driven by real elapsed frame time so inertia stays silky without stalling on dropped frames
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

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackRef.current,
        start: 0,
        end: "max",
        onRefresh: () => syncTarget(true),
        onUpdate: () => syncTarget(false)
      });
    }, trackRef);

    const onScrollPassive = () => syncTarget(false);
    window.addEventListener("scroll", onScrollPassive, { passive: true });
    window.addEventListener("resize", onScrollPassive, { passive: true });

    // Initial synchronous hydration at mount scroll offset
    syncTarget(true);

    return () => {
      window.removeEventListener("scroll", onScrollPassive);
      window.removeEventListener("resize", onScrollPassive);
      if (isTickerAttached) {
        gsap.ticker.remove(tick);
      }
      ctx.revert();
    };
  }, [applyReelProgress]);

  // Smooth scroll to focus an inactive background photograph when clicked directly
  const focusCardByScroll = useCallback(
    (idx) => {
      const el = trackRef.current;
      if (!el) return;
      const clamped = clamp(idx, 0, scenes.length - 1);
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

  // Track pointer interactions cleanly so active slider drags never get interrupted
  const endSliderDrag = useCallback(() => {
    if (!isDraggingSliderRef.current) return;
    isDraggingSliderRef.current = false;
    // Sync discrete panel after pointer release in case user scrolled right at end of drag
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
      aria-label="Color Science & Signature Grading"
      className="relative z-10 h-[340vh] bg-[#F7F4EC] text-[#263D2D] select-none scroll-mt-16"
    >
      {/* Unified Pinned Two-Column Stage across Desktop, Tablet, and Mobile */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center pt-16 pb-4 sm:pt-20 sm:pb-6">
        <ConnectedSectionBackground
          variant="colour"
          targetRef={trackRef}
          grainId="colour-showcase-grain"
        />

        <Container className="relative z-10 max-w-[1260px] w-full px-3 sm:px-6">
          <div className="grid grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] items-center gap-3 sm:gap-6 lg:gap-10">
            {/* LEFT SIDE: Vertical 3D Layered Photography Gallery */}
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-[150px] sm:w-[290px] lg:w-[420px] h-[150px] sm:h-[260px] lg:h-[370px] rounded-full bg-[radial-gradient(circle,rgba(226,152,68,0.16)_0%,rgba(226,152,68,0)_72%)] blur-2xl"
              />

              <div
                className="relative w-full h-[260px] sm:h-[380px] lg:h-[490px] min-[1400px]:h-[530px] flex items-center justify-center overflow-visible"
                style={{ perspective: "1350px", transformStyle: "preserve-3d" }}
              >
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
                      className="absolute origin-center w-[142px] sm:w-[250px] md:w-[300px] lg:w-[385px] min-[1400px]:w-[440px] aspect-[4/3] rounded-lg sm:rounded-2xl overflow-hidden bg-[#1D241E] shadow-[0_18px_42px_-10px_rgba(24,34,20,0.42)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9883A]"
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
                        className={`w-full h-full object-cover ${scene.cardObjectPos || "object-[50%_24%]"} transition-[filter] duration-500 ease-out ${
                          isActive ? "blur-0" : "blur-[2px]"
                        }`}
                      />

                      {/* Subtle depth scrim that fades smoothly for recessed inactive layers */}
                      <div
                        ref={(el) => {
                          scrimRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[#141A15]"
                        style={{ opacity: isActive ? 0 : 0.25 }}
                      />

                      {/* Warm cinematic edge glow exclusively illuminating the active photograph */}
                      <div
                        ref={(el) => {
                          glowRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-lg sm:rounded-2xl"
                        style={{
                          opacity: isActive ? 1 : 0,
                          boxShadow:
                            "inset 0 0 0 1.5px rgba(242, 179, 102, 0.92), inset 0 0 18px rgba(229, 146, 56, 0.34), 0 0 24px rgba(229, 146, 56, 0.40)"
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT SIDE: Static Section Title + ONLY Active Scene Content (Zero Numbers / Zero Timeline) */}
            <div className="relative z-20 flex flex-col gap-2 sm:gap-3.5 lg:gap-4 min-w-0">
              <div>
                <p className="text-[7.5px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] sm:tracking-[0.22em] text-[#78866A] mb-0.5 sm:mb-1">
                  CINEMATIC COLOUR, CONSISTENT STORYTELLING.
                </p>
                <h2 className="font-heading text-[15px] sm:text-2xl lg:text-[1.85rem] min-[1400px]:text-[2.3rem] font-normal leading-[1.06] tracking-tight text-[#263D2D] uppercase">
                  COLOR SCIENCE &amp;
                  <span className="italic font-normal text-[#3C6647] block">
                    SIGNATURE GRADING
                  </span>
                </h2>
              </div>

              {/* Exclusively renders ONLY the single currently active scene */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeScene.id}
                  data-testid="active-scene-content"
                  data-active-scene-panel={activeScene.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-2 sm:gap-3 min-w-0"
                >
                  {/* Active Scene Title, Caption & Description */}
                  <div className="space-y-0.5 sm:space-y-1">
                    <h3
                      data-testid="active-scene-title"
                      className="font-heading italic text-sm sm:text-xl lg:text-[1.45rem] min-[1400px]:text-[1.65rem] font-normal tracking-tight text-[#263D2D]"
                    >
                      {activeScene.title}
                    </h3>
                    <p className="text-[8.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#3C6647]">
                      {activeScene.caption}
                    </p>
                    <p
                      data-testid="active-scene-description"
                      className="text-[9.5px] sm:text-xs lg:text-[13px] text-[#343A35] leading-snug sm:leading-relaxed"
                    >
                      {activeScene.description}
                    </p>
                  </div>

                  {/* Interactive Draggable RAW vs GRADED Comparison Slider */}
                  <div
                    className="relative w-full h-[116px] sm:h-[188px] lg:h-[218px] min-[1400px]:h-[255px] rounded-lg sm:rounded-xl overflow-hidden border border-[#263D2D]/15 bg-[#1D241E] select-none shadow-sm"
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

                    {/* Minimal RAW & GRADED indicator tags */}
                    <span className="pointer-events-none absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 rounded-full bg-black/65 border border-white/25 px-1.5 sm:px-2 py-0.5 text-[7.5px] sm:text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm z-10">
                      RAW
                    </span>
                    <span className="pointer-events-none absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 rounded-full bg-[#D9883A]/95 border border-white/40 px-1.5 sm:px-2 py-0.5 text-[7.5px] sm:text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm z-10">
                      GRADED
                    </span>

                    {/* Draggable Vertical Center Divider & Handle */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] sm:w-[2px] bg-[#F2B366] shadow-[0_0_10px_rgba(229,146,56,0.9)] z-10"
                      style={{ left: `${sliderPos}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-5 w-5 sm:h-7 sm:w-7 items-center justify-center rounded-full border-2 border-[#F2B366] bg-white text-[#263D2D] shadow-md">
                        <SlidersHorizontal className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />
                      </div>
                    </div>

                    {/* Accessible Interactive Range Input */}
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
            </div>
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
                  <span className="text-[10px] font-semibold tracking-widest uppercase text-[#F2B366]">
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
