import { useMemo } from "react";
import { m, motion, useTransform, useReducedMotion } from "framer-motion";

import heroPhoto01 from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import heroPhoto02 from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import heroPhoto03 from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import heroPhoto04 from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import heroPhoto05 from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import heroPhoto06 from "../../assets/hero-collage/hero-06-mist-silhouette.webp";

const SCROLL_STOPS = [0, 0.25, 0.5, 0.75, 1];

/**
 * Six editorial photographs arranged around the central video frame,
 * matching the "WHERE OPPORTUNITY TAKES ROOT" scattered collage reference:
 *
 * Layout reference positions (relative to viewport center):
 * - Photo 1 (couple meadow): Upper-left, medium — partially overlaps video left edge
 * - Photo 2 (jutti smile): Lower-left, large — below and left of video
 * - Photo 3 (bridesmaids): Far upper-left, small — distant corner accent
 * - Photo 4 (gold celebration): Upper-right, medium — overlaps video right edge
 * - Photo 5 (shoes cream): Lower-right, large — below and right of video
 * - Photo 6 (mist silhouette): Far bottom-left corner, small — tiny accent
 *
 * Each photo has independent scroll-driven 3D transforms creating depth
 * and parallax motion as the user scrolls through the sticky section.
 */
const HERO_SCATTER_FRAMES = [
  {
    id: "hero-ul-primary",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow under soft sky",
    // Upper-left — overlapping the video's left edge
    desktop: { w: 220, h: 310, left: "16%", top: "14%" },
    mobile: { w: 110, h: 155, left: "4%", top: "16%" },
    entrance: { x: -40, y: -30, scale: 0.85, rotate: -4, delay: 0.15 },
    path: {
      x: [0, -18, -35, -20, 0],
      y: [0, -25, -50, -30, 0],
      z: [0, 30, 60, 30, 0],
      scale: [1, 1.04, 1.08, 1.02, 0.95],
      rotateY: [0, 5, 10, 5, 0],
      rotateZ: [-2, -1, 0, 1, -2],
      opacity: [1, 1, 1, 0.8, 0.4]
    },
    zIdx: 8
  },
  {
    id: "hero-ll-foreground",
    src: heroPhoto02,
    alt: "Candid celebratory moment holding decorated wedding shoe",
    // Lower-left — large frame below the video
    desktop: { w: 200, h: 280, left: "8%", top: "54%" },
    mobile: { w: 105, h: 148, left: "2%", top: "58%" },
    entrance: { x: -35, y: 40, scale: 0.88, rotate: 3, delay: 0.25 },
    path: {
      x: [0, -22, -42, -25, 0],
      y: [0, 15, 30, 18, 0],
      z: [0, 50, 100, 50, 0],
      scale: [1, 1.06, 1.12, 1.04, 0.92],
      rotateY: [0, -6, -12, -6, 0],
      rotateZ: [2, 1, 0, -1, 2],
      opacity: [1, 1, 1, 0.75, 0.35]
    },
    zIdx: 10
  },
  {
    id: "hero-ul-satellite",
    src: heroPhoto03,
    alt: "Smiling bridesmaids gathered during intimate ceremony game",
    // Far upper-left corner — small accent photo
    desktop: { w: 130, h: 182, left: "4%", top: "28%" },
    mobile: { w: 72, h: 100, left: "0%", top: "34%" },
    entrance: { x: -20, y: -40, scale: 0.8, rotate: -2, delay: 0.35 },
    path: {
      x: [0, -12, -24, -14, 0],
      y: [0, -18, -35, -20, 0],
      z: [0, -30, -60, -30, 0],
      scale: [1, 0.96, 0.92, 0.96, 1],
      rotateY: [0, 8, 16, 8, 0],
      rotateZ: [-1, 0, 1, 0, -1],
      opacity: [0.9, 0.95, 1, 0.7, 0.3]
    },
    zIdx: 6
  },
  {
    id: "hero-ur-primary",
    src: heroPhoto04,
    alt: "Warm editorial portrait in golden silk attire",
    // Upper-right — overlapping the video's right edge
    desktop: { w: 190, h: 266, left: "68%", top: "10%" },
    mobile: { w: 100, h: 140, left: "62%", top: "14%" },
    entrance: { x: 40, y: -25, scale: 0.85, rotate: 3, delay: 0.2 },
    path: {
      x: [0, 20, 38, 22, 0],
      y: [0, -20, -40, -24, 0],
      z: [0, 40, 80, 40, 0],
      scale: [1, 1.05, 1.1, 1.03, 0.94],
      rotateY: [0, -5, -10, -5, 0],
      rotateZ: [2, 1, 0, -1, 2],
      opacity: [1, 1, 1, 0.78, 0.38]
    },
    zIdx: 9
  },
  {
    id: "hero-lr-foreground",
    src: heroPhoto05,
    alt: "Festive gold floral celebration holding traditional footwear",
    // Lower-right — large frame below and right of video
    desktop: { w: 210, h: 294, left: "72%", top: "48%" },
    mobile: { w: 108, h: 152, left: "60%", top: "54%" },
    entrance: { x: 35, y: 35, scale: 0.88, rotate: -2, delay: 0.3 },
    path: {
      x: [0, 24, 45, 26, 0],
      y: [0, 18, 35, 20, 0],
      z: [0, 45, 90, 45, 0],
      scale: [1, 1.04, 1.08, 1.02, 0.93],
      rotateY: [0, 6, 12, 6, 0],
      rotateZ: [-1.5, -0.5, 0.5, -0.5, -1.5],
      opacity: [1, 1, 1, 0.76, 0.36]
    },
    zIdx: 10
  },
  {
    id: "hero-bl-accent",
    src: heroPhoto06,
    alt: "Soft fine-art wedding couple silhouette beside serene water",
    // Bottom-left corner — tiny accent (like the cotton field shot in reference)
    desktop: { w: 115, h: 162, left: "22%", top: "70%" },
    mobile: { w: 65, h: 92, left: "14%", top: "72%" },
    entrance: { x: -15, y: 30, scale: 0.82, rotate: 2, delay: 0.4 },
    path: {
      x: [0, -10, -20, -12, 0],
      y: [0, 10, 22, 12, 0],
      z: [0, -25, -50, -25, 0],
      scale: [1, 0.97, 0.94, 0.97, 1],
      rotateY: [0, -4, -8, -4, 0],
      rotateZ: [1.5, 0.5, -0.5, 0.5, 1.5],
      opacity: [0.88, 0.94, 1, 0.65, 0.25]
    },
    zIdx: 7
  }
];

/**
 * Single GPU-composited scattered Hero photograph driven by MotionValues
 * with zero React re-renders during scroll.
 */
function HeroScatterCard({ frame, viewportTier, motionProgress, shouldReduceMotion }) {
  const isMobile = viewportTier === "mobile";
  const isTablet = viewportTier === "tablet";

  const geo = useMemo(() => {
    const tier = isMobile ? frame.mobile : frame.desktop;
    const scaleFactor = isTablet ? 0.72 : 1;
    return {
      w: Math.round(tier.w * scaleFactor),
      h: Math.round(tier.h * scaleFactor),
      left: tier.left,
      top: tier.top
    };
  }, [frame, isMobile, isTablet]);

  const pathScale = isMobile ? 0.45 : isTablet ? 0.65 : 1;

  const xs = useMemo(() => frame.path.x.map((v) => v * pathScale), [frame.path.x, pathScale]);
  const ys = useMemo(() => frame.path.y.map((v) => v * pathScale), [frame.path.y, pathScale]);
  const zs = useMemo(
    () => (shouldReduceMotion ? [0, 0, 0, 0, 0] : frame.path.z.map((v) => v * pathScale)),
    [frame.path.z, pathScale, shouldReduceMotion]
  );
  const scales = useMemo(
    () => (shouldReduceMotion ? [1, 1, 1, 1, 1] : frame.path.scale),
    [frame.path.scale, shouldReduceMotion]
  );
  const rotateYs = useMemo(
    () => (shouldReduceMotion ? [0, 0, 0, 0, 0] : frame.path.rotateY),
    [frame.path.rotateY, shouldReduceMotion]
  );
  const rotateZs = useMemo(
    () => (shouldReduceMotion ? [0, 0, 0, 0, 0] : frame.path.rotateZ),
    [frame.path.rotateZ, shouldReduceMotion]
  );
  const opacities = useMemo(
    () => (shouldReduceMotion ? [1, 1, 1, 1, 1] : frame.path.opacity),
    [frame.path.opacity, shouldReduceMotion]
  );

  const x = useTransform(motionProgress, SCROLL_STOPS, xs);
  const y = useTransform(motionProgress, SCROLL_STOPS, ys);
  const z = useTransform(motionProgress, SCROLL_STOPS, zs);
  const scale = useTransform(motionProgress, SCROLL_STOPS, scales);
  const rotateY = useTransform(motionProgress, SCROLL_STOPS, rotateYs);
  const rotateZ = useTransform(motionProgress, SCROLL_STOPS, rotateZs);
  const opacity = useTransform(motionProgress, SCROLL_STOPS, opacities);

  return (
    <motion.div
      style={{
        x,
        y,
        z,
        scale,
        rotateY,
        rotateZ,
        opacity,
        position: "absolute",
        left: geo.left,
        top: geo.top,
        width: `${geo.w}px`,
        height: `${geo.h}px`,
        zIndex: frame.zIdx,
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        willChange: "transform, opacity"
      }}
      className="pointer-events-none select-none"
    >
      <m.div
        initial={
          shouldReduceMotion
            ? false
            : {
                opacity: 0,
                scale: frame.entrance.scale,
                x: frame.entrance.x,
                y: frame.entrance.y,
                rotate: frame.entrance.rotate
              }
        }
        animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
        transition={{
          duration: 0.9,
          delay: frame.entrance.delay,
          ease: [0.22, 1, 0.36, 1]
        }}
        className="w-full h-full rounded-[3px] overflow-hidden"
        style={{
          boxShadow: "0 18px 45px -8px rgba(12,18,14,0.38), 0 6px 18px rgba(12,18,14,0.18)"
        }}
      >
        <img
          src={frame.src}
          alt={frame.alt}
          width={682}
          height={1024}
          loading="eager"
          decoding="async"
          draggable={false}
          className="w-full h-full object-cover object-center"
        />
      </m.div>
    </motion.div>
  );
}

export default function HeroFloatingGallery({ viewportTier, motionProgress }) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ perspective: "1200px", transformStyle: "preserve-3d", zIndex: 6 }}
      aria-hidden="true"
    >
      {HERO_SCATTER_FRAMES.map((frame) => (
        <HeroScatterCard
          key={frame.id}
          frame={frame}
          viewportTier={viewportTier}
          motionProgress={motionProgress}
          shouldReduceMotion={shouldReduceMotion}
        />
      ))}
    </div>
  );
}
