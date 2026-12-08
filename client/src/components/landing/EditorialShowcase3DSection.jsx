import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion
} from "framer-motion";
import { Clapperboard } from "lucide-react";
import Container from "../ui/Container.jsx";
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

const TOTAL_FRAMES = EDITORIAL_FRAMES.length;
const ORBIT_START = 0.13;
const ORBIT_END = 0.85;
const ORBIT_SPAN = ORBIT_END - ORBIT_START;

/**
 * Computes one unified proportional horizontal row across desktop, tablet, and mobile
 * so all 10 cards render in the exact same single-row composition without stacking.
 */
function buildSingleRowPositions(sizes, viewportWidth) {
  const usableW =
    viewportWidth < 640
      ? Math.max(296, viewportWidth - 20)
      : viewportWidth < 1024
        ? Math.min(viewportWidth - 40, 720)
        : Math.min(viewportWidth - 96, 1220);

  const gap = viewportWidth < 640 ? 4 : viewportWidth < 1024 ? 8 : 13;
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
    <motion.div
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
    </motion.div>
  );
}

export default function EditorialShowcase3DSection() {
  const trackRef = useRef(null);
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

  // Scroll-linked progress over the pinned outer track
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"]
  });

  // Smooth velocity-responsive spring so wheel, trackpad, and touch scrolling glide effortlessly
  const springProgress = useSpring(scrollYProgress, EDITORIAL_SPRING);
  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  // Gently soften the header behind foreground 3D zoom once the orbital scroll progression starts
  const headerOpacity = useTransform(
    motionProgress,
    [0, 0.14],
    shouldReduceMotion ? [1, 1] : [1, 0.22]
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
      aria-label="The Creators — The People Behind Our Creative Edge"
      className="relative z-10 h-[340vh] sm:h-[360vh] lg:h-[380vh] bg-[#F7F4EC] select-none scroll-mt-16"
    >
      {/* Pinned sticky viewport stage preserving identical horizontal composition on desktop, tablet & mobile */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-center pt-16 pb-6 sm:pt-20 sm:pb-10">
        <ConnectedSectionBackground
          variant="creators"
          targetRef={trackRef}
          grainId="editorial-gallery-grain"
        />

        {/* Deep Forest-Green & Muted Gold-Trimmed Top-Left and Bottom-Right Corner Ribbons */}
        <svg
          aria-hidden="true"
          viewBox="0 0 280 160"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-14 sm:top-16 left-0 z-[5] w-[112px] h-[64px] sm:w-[210px] sm:h-[120px] lg:w-[285px] lg:h-[162px]"
        >
          <path d="M0,0 L248,0 C172,26 88,68 0,148 Z" fill="#1C4C2F" fillOpacity="0.92" />
          <path d="M262,0 C180,32 92,76 0,156" stroke="#C9A86A" strokeWidth="1.5" strokeOpacity="0.85" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 320 150"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 right-0 z-[5] w-[125px] h-[58px] sm:w-[240px] sm:h-[112px] lg:w-[330px] lg:h-[154px]"
        >
          <path d="M320,150 L26,150 C104,116 196,74 320,14 Z" fill="#1C4C2F" fillOpacity="0.92" />
          <path d="M12,150 C96,112 192,68 320,6" stroke="#C9A86A" strokeWidth="1.5" strokeOpacity="0.85" />
        </svg>

        <Container className="relative z-10 w-full max-w-[1320px] flex flex-col items-center justify-center px-2 sm:px-6 lg:px-8">
          {/* Editorial Section Header Matching Reference Typography & Hierarchy */}
          <motion.header
            data-testid="creators-header"
            style={{ opacity: headerOpacity }}
            className="relative z-10 max-w-[760px] mx-auto text-center"
          >
            <div className="flex justify-center mb-1.5 sm:mb-2">
              <Clapperboard
                style={{
                  width: viewportWidth < 640 ? "15px" : "24px",
                  height: viewportWidth < 640 ? "15px" : "24px",
                  flexShrink: 0
                }}
                className="text-[#152417]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            <div className="inline-flex items-center justify-center gap-2 sm:gap-4 mb-1 sm:mb-2">
              <span aria-hidden="true" className="h-[1px] w-7 sm:w-16 bg-[#263D2D]/25" />
              <span className="font-sans text-[7.5px] sm:text-[11px] lg:text-[12px] font-semibold uppercase tracking-[0.26em] text-[#1D2B1F]">
                THE CREATORS
              </span>
              <span aria-hidden="true" className="h-[1px] w-7 sm:w-16 bg-[#263D2D]/25" />
            </div>

            <h2 className="font-heading text-[1.4rem] sm:text-[2.55rem] lg:text-[3.35rem] font-normal tracking-[-0.02em] leading-[1.06] text-[#131915]">
              <span className="block">The People Behind</span>
              <span className="block">
                Our <span className="italic text-[#1D5E32]">Creative Edge</span>
              </span>
            </h2>

            {/* Delicate Forest-Green Horizontal Accent Swash */}
            <div className="mt-1 sm:mt-2 flex justify-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 320 12"
                fill="none"
                preserveAspectRatio="none"
                className="w-[140px] sm:w-[290px] lg:w-[370px] h-[5px] sm:h-[9px]"
              >
                <path d="M4 9C96 2 224 2 316 9" stroke="#1D5E32" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>

            <div className="mt-1.5 sm:mt-3 inline-flex items-center justify-center gap-2 sm:gap-4">
              <span aria-hidden="true" className="h-[1px] w-6 sm:w-12 bg-[#1D5E32]/40" />
              <p className="font-sans text-[7.5px] sm:text-[13px] lg:text-[14.5px] text-[#283329] leading-snug">
                A team of creators, planners and problem-solvers
                <br />
                bringing ideas to life.
              </p>
              <span aria-hidden="true" className="h-[1px] w-6 sm:w-12 bg-[#1D5E32]/40" />
            </div>
          </motion.header>

          {/* True CSS 3D Perspective Stage Keeping All 10 Cards in One Unified Horizontal Row */}
          <div
            data-testid="creators-card-stage"
            className="relative z-20 mt-4 sm:mt-8 lg:mt-10 w-full h-[96px] sm:h-[210px] lg:h-[260px] flex items-center justify-center overflow-visible"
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
