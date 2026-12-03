import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { CheckCircle2, SlidersHorizontal } from "lucide-react";
import { mediaUrl } from "../../lib/api.js";
import { useSiteSettings } from "../../lib/useSiteSettings.js";
import Container from "../ui/Container.jsx";
import EditorialPaperGrain from "../ui/EditorialPaperGrain.jsx";
import MonumentalBackdropWordmark from "../ui/MonumentalBackdropWordmark.jsx";
import {
  EDITORIAL_CARD_FRAME_CLASS,
  EDITORIAL_IMAGE_GRADE_CLASS,
  EDITORIAL_PERSPECTIVE,
  EDITORIAL_PROGRESS_STOPS,
  EDITORIAL_SPRING,
  buildInitialHorizontalRow,
  computeEditorialOrbitSamples,
  getResponsiveCardSize
} from "../../lib/editorial3DMotion.js";

import champagnePeachImg from "../../assets/colour-showcase/colour-grade-champagne-peach.jpg";
import royalCeremonyImg from "../../assets/colour-showcase/colour-grade-royal-ceremony.jpg";
import veilStudyImg from "../../assets/global-showcase/photo-1-veil.jpg";
import bridalPartyStudyImg from "../../assets/global-showcase/photo-2-bridal-party.jpg";
import royalColorStudyImg from "../../assets/editorial-3d/09-royal-color-grade.webp";
import monochromeStudyImg from "../../assets/editorial-3d/10-royal-monochrome.webp";

const DEFAULT_BEFORE_AFTER_IMPROVEMENTS = [
  "Custom Kodak 2383 Film Stock Emulation",
  "Highlight & Shadow Roll-off Recovery",
  "High-Fashion Skin Tone Preservation",
  "4K Master Grain & Sharpness Calibration"
];

const DEFAULT_BEFORE_AFTER_IMAGE =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=85";

const WORDMARK_LINES = ["INTERACTIVE", "COMPARISON"];
const COMPARISON_ORBIT_START = 0.13;
const COMPARISON_ORBIT_END = 0.85;
const HERO_CARD_INDEX = 3;

const COMPARISON_ORBIT_FRAMES = [
  {
    id: "cmp-study-01",
    index: "01",
    src: champagnePeachImg,
    width: 682,
    height: 1024,
    toneClass: "brightness-[0.99] contrast-[0.98] saturate-[0.86]",
    alt: "Pre-grade neutral wedding study"
  },
  {
    id: "cmp-study-02",
    index: "02",
    src: veilStudyImg,
    width: 682,
    height: 1024,
    toneClass: "brightness-[0.98] contrast-[0.96] saturate-[0.84]",
    alt: "Raw highlight preservation portrait"
  },
  {
    id: "cmp-study-03",
    index: "03",
    src: bridalPartyStudyImg,
    width: 682,
    height: 1024,
    toneClass: "brightness-[0.99] contrast-[0.98] saturate-[0.86]",
    alt: "Pre-grade neutral bridal portrait study"
  },
  {
    id: "cmp-hero-slider",
    index: "04",
    isHeroComparison: true,
    width: 1600,
    height: 1200,
    alt: "Interactive raw vs graded editorial comparison"
  },
  {
    id: "cmp-study-05",
    index: "05",
    src: royalCeremonyImg,
    width: 1024,
    height: 683,
    toneClass: `${EDITORIAL_IMAGE_GRADE_CLASS} saturate-[1.06] contrast-[1.04]`,
    alt: "Editorial Kodak film emulation ceremony grade"
  },
  {
    id: "cmp-study-06",
    index: "06",
    src: royalColorStudyImg,
    width: 682,
    height: 1024,
    toneClass: `${EDITORIAL_IMAGE_GRADE_CLASS} saturate-[1.05] contrast-[1.03]`,
    alt: "Warm luminous master graded bridal family portrait"
  },
  {
    id: "cmp-study-07",
    index: "07",
    src: monochromeStudyImg,
    width: 682,
    height: 1024,
    toneClass: `${EDITORIAL_IMAGE_GRADE_CLASS} contrast-[1.06]`,
    alt: "Finished fine-art monochrome bridal grade"
  }
];

const TOTAL_CARDS = COMPARISON_ORBIT_FRAMES.length;

const ORBIT_CURVE_CFG = {
  mobile: { rx: 146, rz: 145, yWave: 64, maxYRot: 30, backScale: 0.42, frontScale: 0.92 },
  tablet: { rx: 278, rz: 170, yWave: 48, maxYRot: 36, backScale: 0.48, frontScale: 0.98 },
  desktop: { rx: 410, rz: 205, yWave: 42, maxYRot: 40, backScale: 0.46, frontScale: 1.04 }
};

function buildComparisonInitialPositions(sizes, tier) {
  if (tier === "desktop") {
    return buildInitialHorizontalRow(sizes, "desktop", {
      gap: 16,
      desktopY: -10,
      itemScales: {
        0: 0.38,
        1: 0.38,
        2: 0.38,
        [HERO_CARD_INDEX]: 0.78,
        4: 0.38,
        5: 0.38,
        6: 0.38
      }
    });
  }

  // On tablet & mobile: place the 6 study prints cleanly in an upper gallery strip
  // and position the Interactive Comparison slider centerpiece prominently below.
  const wingIndices = [0, 1, 2, 4, 5, 6];
  const wingScale = tier === "tablet" ? 0.34 : 0.29;
  const wingGap = tier === "tablet" ? 12 : 7;
  const wingY = tier === "tablet" ? -120 : -86;
  const wingWidths = wingIndices.map((i) => sizes[i].width * wingScale);
  const wingTotalW = wingWidths.reduce((s, w) => s + w, 0) + wingGap * (wingIndices.length - 1);

  const positions = new Array(TOTAL_CARDS);
  let cursorX = -wingTotalW / 2;
  wingIndices.forEach((frameIdx, posIdx) => {
    const w = wingWidths[posIdx];
    positions[frameIdx] = {
      x: Number((cursorX + w / 2).toFixed(1)),
      y: wingY,
      scale: wingScale
    };
    cursorX += w + wingGap;
  });

  positions[HERO_CARD_INDEX] = {
    x: 0,
    y: tier === "tablet" ? 36 : 28,
    scale: tier === "tablet" ? 0.86 : 0.9
  };

  return positions;
}

function ComparisonCard3D({
  card,
  idx,
  size,
  initPos,
  tier,
  motionProgress,
  shouldReduceMotion,
  beforeImage,
  afterImage,
  position,
  sliderId,
  onPositionChange,
  onSelectOrbit
}) {
  const curves = useMemo(
    () =>
      computeEditorialOrbitSamples({
        idx,
        totalFrames: TOTAL_CARDS,
        initPos,
        tier,
        shouldReduceMotion,
        orbitStart: COMPARISON_ORBIT_START,
        orbitEnd: COMPARISON_ORBIT_END,
        heroInteractiveIdx: HERO_CARD_INDEX,
        cfgOverrides: ORBIT_CURVE_CFG[tier]
      }),
    [idx, initPos, tier, shouldReduceMotion]
  );

  const x = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.xs);
  const y = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.ys);
  const z = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.zs);
  const scale = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.scales);
  const rotateY = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.rotateYs);
  const rotateX = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.rotateXs);
  const rotateZ = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.rotateZs);
  const opacity = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.opacities);
  const zIndex = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.zIndexes);

  if (card.isHeroComparison) {
    return (
      <motion.div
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
          transformStyle: "preserve-3d",
          backfaceVisibility: "hidden",
          outline: "1px solid transparent",
          willChange: "transform, opacity"
        }}
        data-comparison-hero-card="true"
        className={`absolute origin-center bg-forest select-none ${EDITORIAL_CARD_FRAME_CLASS}`}
      >
        <div className="relative h-full w-full overflow-hidden bg-forest select-none">
          {/* RAW BEFORE image */}
          <img
            src={beforeImage}
            alt="Raw unedited wedding footage preview"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_BEFORE_AFTER_IMAGE;
            }}
            draggable={false}
            className="h-full w-full object-cover filter saturate-[0.35] contrast-[0.85] brightness-[0.95]"
          />

          {/* REFINED AFTER image overlay */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <img
              src={afterImage}
              alt="Master graded editorial wedding preview"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_BEFORE_AFTER_IMAGE;
              }}
              draggable={false}
              className="h-full w-full object-cover filter saturate-[1.15] contrast-[1.05] brightness-[1.02]"
            />
          </div>

          {/* Badges */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 rounded-full border border-sage-light/40 bg-sage-card/90 px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[11px] font-semibold uppercase tracking-wider text-site backdrop-blur-md shadow-soft z-10">
            Graded Master
          </div>
          <div className="pointer-events-none absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 rounded-full border border-white/30 bg-forest/80 px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md z-10">
            Raw Neutral
          </div>

          {/* Divider Line & Control Thumb */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-sage-light shadow-[0_0_12px_rgb(72,125,72)] pointer-events-none z-10"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 border-sage-light bg-sage-card text-site shadow-sage">
              <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>

          {/* Range Slider Control Input (isolated from parent card click/scroll handlers) */}
          <input
            id={sliderId}
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 z-20"
            type="range"
            min="0"
            max="100"
            value={position}
            aria-label="Compare raw vs edited master grade"
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onChange={(event) => onPositionChange(Number(event.target.value))}
          />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`Inspect grade orbit frame ${card.index}: ${card.alt}`}
      onClick={() => onSelectOrbit(idx)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelectOrbit(idx);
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
        aspectRatio: `${card.width} / ${card.height}`,
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        outline: "1px solid transparent",
        willChange: "transform, opacity"
      }}
      className={`absolute origin-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D] ${EDITORIAL_CARD_FRAME_CLASS}`}
    >
      <img
        src={card.src}
        alt={card.alt}
        width={card.width}
        height={card.height}
        loading="eager"
        decoding="async"
        draggable={false}
        className={`w-full h-full object-cover object-top ${card.toneClass || EDITORIAL_IMAGE_GRADE_CLASS}`}
      />
    </motion.div>
  );
}

export default function BeforeAfterSection() {
  const [position, setPosition] = useState(54);
  const [viewportTier, setViewportTier] = useState("desktop");
  const sliderId = useId();
  const trackRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { settings } = useSiteSettings();
  const content = settings.publicContent?.beforeAfter || {};
  const cmsImprovements = content.improvements;
  const improvements =
    Array.isArray(cmsImprovements) && cmsImprovements.length > 0
      ? cmsImprovements
      : DEFAULT_BEFORE_AFTER_IMPROVEMENTS;

  const rawImage = content.image || content.beforeImage || "";
  const beforeImage = rawImage ? mediaUrl(rawImage) : DEFAULT_BEFORE_AFTER_IMAGE;
  const afterImage = content.afterImage ? mediaUrl(content.afterImage) : beforeImage;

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

  // Independent scroll timeline strictly scoped to #interactive-comparison
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"]
  });

  const springProgress = useSpring(scrollYProgress, EDITORIAL_SPRING);
  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  const cardSizes = useMemo(
    () =>
      COMPARISON_ORBIT_FRAMES.map((card) => {
        if (card.isHeroComparison) {
          if (viewportTier === "mobile") return { width: 214, height: 160 };
          if (viewportTier === "tablet") return { width: 282, height: 212 };
          return { width: 368, height: 276 };
        }
        return getResponsiveCardSize(card.width, card.height, viewportTier, {
          mobileMaxH: 138,
          mobileMaxW: 174,
          tabletMaxH: 192,
          tabletMaxW: 248,
          desktopMaxH: 232,
          desktopMaxW: 310
        });
      }),
    [viewportTier]
  );

  const initialPositions = useMemo(
    () => buildComparisonInitialPositions(cardSizes, viewportTier),
    [cardSizes, viewportTier]
  );

  const scrollToOrbitCard = useCallback(
    (idx) => {
      const node = trackRef.current;
      if (!node) return;
      const clamped = Math.max(0, Math.min(TOTAL_CARDS - 1, idx));
      const targetP =
        COMPARISON_ORBIT_START +
        (clamped / (TOTAL_CARDS - 1)) * (COMPARISON_ORBIT_END - COMPARISON_ORBIT_START);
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
      id="interactive-comparison"
      data-theme="gallery"
      aria-label="Interactive Comparison"
      className="relative z-10 h-[255vh] sm:h-[270vh] lg:h-[285vh] bg-[#F7F4EC] text-forest select-none scroll-mt-16 border-t border-sage-border/50"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-between pt-16 sm:pt-20 pb-3 sm:pb-6">
        <EditorialPaperGrain id="comparison-gallery-grain" />

        {/* Monumental Scroll-Driven Backdrop Wordmark matching The Creators */}
        <MonumentalBackdropWordmark
          targetRef={trackRef}
          lines={WORDMARK_LINES}
          positionClassName="bottom-4 sm:bottom-6"
          sizeClassName="text-[2.15rem] sm:text-[4.6rem] md:text-[5.8rem] lg:text-[7.2rem] xl:text-[8.6rem]"
        />

        {/* Editorial Title & Key Color-Grade Deliverables (readable above 3D stage across viewports) */}
        <Container className="relative z-20 pt-2 sm:pt-3 max-w-[1120px] shrink-0">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-heading text-xl sm:text-3xl lg:text-[2.35rem] font-normal leading-[1.16] tracking-tight text-[#263D2D]">
              Raw Footage vs. Editorial Master Grade
            </h2>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-sm font-normal text-[#777D76] leading-snug sm:leading-relaxed">
              Drag the interactive slider to experience the dramatic depth, skin-tone precision, and color refinement delivered by our master suites.
            </p>
          </div>

          <div className="mt-2.5 sm:mt-3.5 grid grid-cols-2 lg:grid-cols-4 gap-x-3 sm:gap-x-5 gap-y-1 max-w-4xl mx-auto">
            {improvements.map((item) => (
              <div
                key={item}
                className="flex items-start sm:items-center gap-1.5 sm:gap-2 py-1 border-b border-sage-border/60 text-[10.5px] sm:text-xs font-medium text-forest min-w-0"
              >
                <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#487D48] shrink-0 mt-0.5 sm:mt-0" />
                <span className="leading-snug">{item}</span>
              </div>
            ))}
          </div>
        </Container>

        {/* True CSS 3D Perspective Stage mirroring The Creators */}
        <Container className="relative z-10 flex-1 min-h-0 max-w-[1320px] flex items-center justify-center">
          <div
            className="relative z-10 w-full h-full flex items-center justify-center overflow-visible"
            style={{ perspective: EDITORIAL_PERSPECTIVE, transformStyle: "preserve-3d" }}
          >
            {COMPARISON_ORBIT_FRAMES.map((card, idx) => (
              <ComparisonCard3D
                key={card.id}
                card={card}
                idx={idx}
                size={cardSizes[idx]}
                initPos={initialPositions[idx]}
                tier={viewportTier}
                motionProgress={motionProgress}
                shouldReduceMotion={Boolean(shouldReduceMotion)}
                beforeImage={beforeImage}
                afterImage={afterImage}
                position={position}
                sliderId={sliderId}
                onPositionChange={setPosition}
                onSelectOrbit={scrollToOrbitCard}
              />
            ))}
          </div>
        </Container>
      </div>
    </section>
  );
}
