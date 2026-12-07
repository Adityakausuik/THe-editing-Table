import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion
} from "framer-motion";
import Container from "../ui/Container.jsx";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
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
      className={`absolute origin-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D] ${EDITORIAL_CARD_FRAME_CLASS}`}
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
  const springProgress = useSpring(scrollYProgress, EDITORIAL_SPRING);
  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  // Parallax drift on background monumental typography
  const bgWordmarkY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [18, -22]);
  const bgWordmarkX = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-14, 14]);

  const cardSizes = useMemo(
    () => EDITORIAL_FRAMES.map((photo) => getResponsiveCardSize(photo.width, photo.height, viewportTier)),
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
        <ConnectedSectionBackground
          variant="creators"
          targetRef={trackRef}
          grainId="editorial-gallery-grain"
        />

        {/* 3D Scroll-Driven Orbital Carousel Over Monumental Serif Wordmark */}
        <Container className="relative z-10 flex-1 min-h-0 max-w-[1320px] flex items-center justify-center">
          {/* Isolated z-0 backdrop layer prevents preserve-3d Z-buffer clipping with rear orbital cards */}
          <motion.div
            style={{ x: bgWordmarkX, y: bgWordmarkY }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-8 flex flex-col items-center justify-end overflow-hidden z-0"
          >
            <span className="font-heading text-[2.55rem] sm:text-[6rem] md:text-[7.8rem] lg:text-[9.8rem] xl:text-[11.2rem] font-normal uppercase tracking-[-0.03em] leading-[0.86] text-[#1D2B1F]/[0.085] whitespace-nowrap">
              THE CREATORS
            </span>
          </motion.div>

          {/* True CSS 3D Perspective Stage */}
          <div
            className="relative z-10 w-full h-full flex items-center justify-center overflow-visible"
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
