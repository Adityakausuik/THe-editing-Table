import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  m,
  useMotionValue,
  useTransform,
  useSpring,
  useReducedMotion
} from "framer-motion";
import { Clapperboard } from "lucide-react";
import {
  computePinStartTop,
  getStableViewportHeight,
  scheduleScrollTriggerRefresh
} from "../../lib/scrollCoordinator.js";
import Container, { STICKY_STAGE_PAD_CLASS } from "../ui/Container.jsx";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import {
  EDITORIAL_IMAGE_GRADE_CLASS,
  EDITORIAL_PERSPECTIVE,
  EDITORIAL_PROGRESS_STOPS,
  EDITORIAL_SPRING,
  computeEditorialOrbitSamples,
  getResponsiveCardSize
} from "../../lib/editorial3DMotion.js";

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

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const TOTAL_FRAMES = EDITORIAL_FRAMES.length;
const ORBIT_START = 0.13;
const ORBIT_END = 0.85;
const ORBIT_SPAN = ORBIT_END - ORBIT_START;

/**
 * Computes gap-aware horizontal showcase strip coordinates across viewports:
 * desktop keeps the signature 10-card single row, while tablet & mobile arrange
 * two balanced 5-card horizontal rows so portraits use the full screen width legibly.
 */
function buildSingleRowPositions(sizes, viewportWidth) {
  const usableW =
    viewportWidth < 640
      ? Math.max(296, viewportWidth - 32)
      : viewportWidth < 1024
        ? viewportWidth - 48
        : Math.min(viewportWidth, 1280) - 80;

  if (viewportWidth < 1024 && sizes.length > 5) {
    const isPhone = viewportWidth < 640;
    const gap = isPhone ? 8 : 14;
    const splitIdx = Math.ceil(sizes.length / 2);
    const rows = [sizes.slice(0, splitIdx), sizes.slice(splitIdx)];
    const rowScale = rows.reduce((minScale, rowSizes) => {
      const sumRawW = rowSizes.reduce((acc, s) => acc + s.width, 0);
      const avail = Math.max(220, usableW - gap * Math.max(0, rowSizes.length - 1));
      return Math.min(minScale, avail / Math.max(1, sumRawW));
    }, 1);

    const rowYs = isPhone ? [-66, 66] : [-92, 92];
    const positions = [];

    rows.forEach((rowSizes, rIdx) => {
      const totalW =
        rowSizes.reduce((acc, s) => acc + s.width * rowScale, 0) +
        gap * Math.max(0, rowSizes.length - 1);
      let cursorX = -totalW / 2;
      rowSizes.forEach((s) => {
        const renderedW = s.width * rowScale;
        const centerX = cursorX + renderedW / 2;
        cursorX += renderedW + gap;
        positions.push({
          x: centerX,
          y: rowYs[rIdx],
          scale: rowScale
        });
      });
    });

    return positions;
  }

  const gap = 13;
  const sumRawW = sizes.reduce((acc, s) => acc + s.width, 0);
  const availableForCards = Math.max(200, usableW - gap * Math.max(0, sizes.length - 1));
  const rowScale = availableForCards / Math.max(1, sumRawW);

  let cursorX = -usableW / 2;
  return sizes.map((s) => {
    const renderedW = s.width * rowScale;
    const centerX = cursorX + renderedW / 2;
    cursorX += renderedW + gap;
    return {
      x: centerX,
      y: 0,
      scale: rowScale
    };
  });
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
    () =>
      computeEditorialOrbitSamples({
        idx,
        totalFrames: TOTAL_FRAMES,
        initPos,
        tier,
        shouldReduceMotion,
        orbitStart: ORBIT_START,
        orbitEnd: ORBIT_END,
        focalIdx: TOTAL_FRAMES - 1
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

  return (
    <m.div
      role="button"
      tabIndex={0}
      data-creators-card={photo.id}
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
      className="absolute origin-center cursor-pointer rounded-[18px] overflow-hidden bg-[#FCFBF7] ring-1 ring-[#1D2B1F]/10 shadow-[0_22px_50px_-14px_rgba(24,34,20,0.28),0_10px_22px_rgba(24,34,20,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D]"
    >
      <img
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading="eager"
        decoding="async"
        draggable={false}
        className={`w-full h-full object-cover object-top ${EDITORIAL_IMAGE_GRADE_CLASS}`}
      />
    </m.div>
  );
}

export default function EditorialShowcase3DSection() {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const stRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [viewportMetrics, setViewportMetrics] = useState(() => {
    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const tier = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
    return { width: w, tier };
  });

  // Responsive viewport measurement preserving identical single-row layout across desktop, tablet & mobile
  useEffect(() => {
    const updateMetrics = () => {
      const w = window.innerWidth;
      const tier = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
      setViewportMetrics((prev) =>
        prev.width === w && prev.tier === tier ? prev : { width: w, tier }
      );
    };
    updateMetrics();
    window.addEventListener("resize", updateMetrics, { passive: true });
    return () => window.removeEventListener("resize", updateMetrics);
  }, []);

  const { width: viewportWidth, tier: viewportTier } = viewportMetrics;

  // MotionValue driven directly by section-scoped GSAP ScrollTrigger pin across desktop, tablet & mobile
  const rawProgressMV = useMotionValue(0);
  const springProgress = useSpring(rawProgressMV, EDITORIAL_SPRING);
  const motionProgress = shouldReduceMotion ? rawProgressMV : springProgress;

  useEffect(() => {
    if (typeof window === "undefined" || !trackRef.current || !stageRef.current) return undefined;

    const ctx = gsap.context(() => {
      const scrubState = { progress: 0 };
      let tween = null;

      tween = gsap.fromTo(
        scrubState,
        { progress: 0 },
        {
          progress: 1,
          ease: "none",
          scrollTrigger: {
            id: "creators-orbit-pin",
            trigger: stageRef.current,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            refreshPriority: 30,
            invalidateOnRefresh: true,
            start: () => computePinStartTop(stageRef.current),
            end: () => `+=${Math.round(getStableViewportHeight() * 2.2)}`,
            scrub: shouldReduceMotion ? true : 0.35,
            onRefresh: (self) => {
              rawProgressMV.set(self.progress);
            },
            onUpdate: (self) => {
              if (!tween || !tween.isActive()) {
                rawProgressMV.set(self.progress);
              }
            }
          },
          onUpdate: () => {
            rawProgressMV.set(scrubState.progress);
          }
        }
      );

      stRef.current = tween.scrollTrigger;
      scheduleScrollTriggerRefresh();
      rawProgressMV.set(tween.scrollTrigger ? tween.scrollTrigger.progress : 0);
    }, trackRef);

    return () => {
      stRef.current = null;
      ctx.revert();
    };
  }, [rawProgressMV, shouldReduceMotion]);

  // Soften header slightly behind 3D orbit on larger screens while keeping mobile heading crisp
  const headerOpacity = useTransform(
    motionProgress,
    [0, 0.14],
    shouldReduceMotion ? [1, 1] : viewportTier === "mobile" ? [1, 0.85] : [1, 0.55]
  );

  const cardSizes = useMemo(
    () =>
      EDITORIAL_FRAMES.map((photo) =>
        getResponsiveCardSize(photo.width, photo.height, viewportTier)
      ),
    [viewportTier]
  );

  const initialPositions = useMemo(
    () => buildSingleRowPositions(cardSizes, viewportWidth),
    [cardSizes, viewportWidth]
  );

  // Clicking any card smoothly scrolls to that card's 3D focal point across every device
  const scrollToFrame = useCallback(
    (idx) => {
      const st = stRef.current;
      if (!st) return;
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, idx));
      const targetP = ORBIT_START + (clamped / (TOTAL_FRAMES - 1)) * ORBIT_SPAN;
      const targetY = st.start + targetP * Math.max(0, st.end - st.start);
      window.scrollTo({
        top: Math.round(targetY),
        behavior: shouldReduceMotion ? "auto" : "smooth"
      });
    },
    [shouldReduceMotion]
  );

  return (
    <section
      ref={trackRef}
      id="creators-chronicle"
      aria-label="The Creators — The People Behind Our Creative Edge"
      className="relative z-10 bg-[#F7F4EC] overflow-x-clip select-none scroll-mt-16 sm:scroll-mt-[72px]"
    >
      {/* Background fills content and stays full-viewport pinned within section bounds across every device */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div className="relative sticky top-0 h-[100svh] w-full overflow-hidden">
          <ConnectedSectionBackground
            variant="creators"
            targetRef={trackRef}
            grainId="editorial-gallery-grain"
          />
        </div>
      </div>

      {/* Unified pinned stage guaranteeing complete 10-card 3D orbit progression on desktop, tablet & mobile */}
      <div
        ref={stageRef}
        style={{ minHeight: "var(--pin-stage-min-h, calc(100svh - 64px))" }}
        className={`relative z-10 w-full overflow-x-clip flex flex-col justify-center ${STICKY_STAGE_PAD_CLASS}`}
      >
        <Container className="relative z-10 flex flex-col items-center justify-center">
          {/* Editorial Section Header Matching Reference Typography & Hierarchy */}
          <m.header
            data-testid="creators-header"
            style={{ opacity: headerOpacity }}
            className="relative z-10 max-w-[760px] mx-auto text-center"
          >
            <div className="flex justify-center mb-2">
              <Clapperboard
                style={{
                  width: viewportWidth < 640 ? "20px" : "24px",
                  height: viewportWidth < 640 ? "20px" : "24px",
                  flexShrink: 0
                }}
                className="text-[#152417]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-1.5 sm:mb-2">
              <span aria-hidden="true" className="h-[1px] w-9 sm:w-16 bg-[#263D2D]/25" />
              <span className="font-sans text-[11px] sm:text-[11.5px] lg:text-[12px] font-semibold uppercase tracking-[0.26em] text-[#1D2B1F]">
                THE CREATORS
              </span>
              <span aria-hidden="true" className="h-[1px] w-9 sm:w-16 bg-[#263D2D]/25" />
            </div>

            <h2 className="font-heading text-[2rem] sm:text-[2.65rem] lg:text-[3.35rem] font-normal tracking-[-0.02em] leading-[1.06] text-[#131915]">
              <span className="block">The People Behind</span>
              <span className="block">
                Our <span className="italic text-[#1D5E32]">Creative Edge</span>
              </span>
            </h2>

            {/* Delicate Forest-Green Horizontal Accent Swash */}
            <div className="mt-1.5 sm:mt-2 flex justify-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 320 12"
                fill="none"
                preserveAspectRatio="none"
                className="w-[190px] sm:w-[290px] lg:w-[370px] h-[7px] sm:h-[9px]"
              >
                <path d="M4 9C96 2 224 2 316 9" stroke="#1D5E32" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>

            <div className="mt-2 sm:mt-3 inline-flex items-center justify-center gap-2.5 sm:gap-4">
              <span aria-hidden="true" className="h-[1px] w-7 sm:w-12 bg-[#1D5E32]/40" />
              <p className="font-sans text-[11.5px] sm:text-[13px] lg:text-[14.5px] text-[#283329] leading-snug">
                A team of creators, planners and problem-solvers
                <br />
                bringing ideas to life.
              </p>
              <span aria-hidden="true" className="h-[1px] w-7 sm:w-12 bg-[#1D5E32]/40" />
            </div>
          </m.header>

          {/* True CSS 3D Perspective Stage */}
          <div
            data-testid="creators-card-stage"
            className="relative z-20 mt-6 sm:mt-8 lg:mt-14 w-full h-[272px] sm:h-[360px] lg:h-[260px] flex items-center justify-center overflow-visible"
            style={{ perspective: EDITORIAL_PERSPECTIVE, transformStyle: "preserve-3d" }}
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
