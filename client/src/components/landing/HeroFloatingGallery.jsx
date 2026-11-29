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
 * Six editorial photographs arranged asymmetrically around the central video frame
 * (positioned relative to the video center at left: 50%, top: 57%):
 * - Varied dimensions & aspect ratios (tall portraits + small landscape accents)
 * - Overlapping relationships with the video edges without covering the top heading
 * - Smooth GPU-composited scroll-linked 3D parallax
 */
const HERO_SCATTER_FRAMES = [
  {
    id: "hero-left-overlap",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow under soft sky",
    desktop: { w: 185, h: 256, tx: -325, ty: 15 },
    laptop: { w: 156, h: 216, tx: -270, ty: 15 },
    mobile: { w: 94, h: 132, tx: -115, ty: 12 },
    entrance: { x: -42, y: -16, scale: 0.86, rotate: -2.5, delay: 0.1 },
    path: {
      x: [0, -14, -28, -16, 0],
      y: [0, -18, -36, -20, 0],
      z: [0, 25, 50, 25, 0],
      scale: [1, 1.03, 1.06, 1.01, 0.96],
      rotateY: [0, 4, 8, 4, 0],
      rotateZ: [-1.5, -0.5, 0.5, -0.5, -1.5],
      opacity: [1, 1, 1, 0.82, 0.45]
    },
    zIdx: 7
  },
  {
    id: "hero-lower-left",
    src: heroPhoto02,
    alt: "Candid celebratory moment holding decorated wedding shoe",
    desktop: { w: 168, h: 230, tx: -225, ty: 175 },
    laptop: { w: 142, h: 196, tx: -190, ty: 150 },
    mobile: { w: 88, h: 122, tx: -88, ty: 125 },
    entrance: { x: -34, y: 28, scale: 0.86, rotate: 2, delay: 0.2 },
    path: {
      x: [0, -16, -32, -18, 0],
      y: [0, 10, 22, 12, 0],
      z: [0, 38, 76, 38, 0],
      scale: [1, 1.04, 1.08, 1.02, 0.94],
      rotateY: [0, -5, -10, -5, 0],
      rotateZ: [2, 1, 0, -1, 2],
      opacity: [1, 1, 1, 0.78, 0.4]
    },
    zIdx: 8
  },
  {
    id: "hero-top-left-small",
    src: heroPhoto03,
    alt: "Smiling bridesmaids gathered during intimate ceremony game",
    desktop: { w: 126, h: 86, tx: -415, ty: -92 },
    laptop: { w: 106, h: 74, tx: -340, ty: -80 },
    mobile: { w: 66, h: 46, tx: -124, ty: -72 },
    entrance: { x: -20, y: -26, scale: 0.8, rotate: -1.5, delay: 0.3 },
    path: {
      x: [0, -8, -16, -10, 0],
      y: [0, -10, -20, -12, 0],
      z: [0, -18, -36, -18, 0],
      scale: [1, 0.97, 0.94, 0.97, 1],
      rotateY: [0, 6, 12, 6, 0],
      rotateZ: [-1, 0, 0.5, 0, -1],
      opacity: [0.94, 0.98, 1, 0.74, 0.35]
    },
    zIdx: 4
  },
  {
    id: "hero-right-overlap",
    src: heroPhoto04,
    alt: "Warm editorial portrait in golden silk attire",
    desktop: { w: 178, h: 244, tx: 315, ty: 10 },
    laptop: { w: 150, h: 206, tx: 265, ty: 12 },
    mobile: { w: 92, h: 128, tx: 112, ty: 14 },
    entrance: { x: 40, y: -14, scale: 0.85, rotate: 2, delay: 0.16 },
    path: {
      x: [0, 14, 28, 16, 0],
      y: [0, -16, -32, -18, 0],
      z: [0, 34, 68, 34, 0],
      scale: [1, 1.04, 1.08, 1.02, 0.95],
      rotateY: [0, -4, -8, -4, 0],
      rotateZ: [1.5, 0.5, -0.5, 0.5, 1.5],
      opacity: [1, 1, 1, 0.8, 0.42]
    },
    zIdx: 8
  },
  {
    id: "hero-lower-right",
    src: heroPhoto05,
    alt: "Festive gold floral celebration holding traditional footwear",
    desktop: { w: 162, h: 222, tx: 235, ty: 165 },
    laptop: { w: 138, h: 190, tx: 200, ty: 145 },
    mobile: { w: 84, h: 116, tx: 88, ty: 120 },
    entrance: { x: 32, y: 28, scale: 0.86, rotate: -1.5, delay: 0.24 },
    path: {
      x: [0, 18, 36, 20, 0],
      y: [0, 12, 24, 14, 0],
      z: [0, 32, 64, 32, 0],
      scale: [1, 1.03, 1.06, 1.01, 0.94],
      rotateY: [0, 5, 10, 5, 0],
      rotateZ: [-1, -0.3, 0.3, -0.3, -1],
      opacity: [1, 1, 1, 0.76, 0.38]
    },
    zIdx: 7
  },
  {
    id: "hero-top-right-tiny",
    src: heroPhoto06,
    alt: "Soft fine-art wedding couple silhouette beside serene water",
    desktop: { w: 92, h: 66, tx: 420, ty: -96 },
    laptop: { w: 80, h: 58, tx: 345, ty: -82 },
    mobile: { w: 54, h: 40, tx: 128, ty: -70 },
    entrance: { x: 18, y: -24, scale: 0.78, rotate: 2.5, delay: 0.34 },
    path: {
      x: [0, 6, 12, 7, 0],
      y: [0, -8, -16, -9, 0],
      z: [0, -15, -30, -15, 0],
      scale: [1, 0.98, 0.96, 0.98, 1],
      rotateY: [0, -3, -6, -3, 0],
      rotateZ: [2, 1, 0, 1, 2],
      opacity: [0.92, 0.96, 1, 0.7, 0.32]
    },
    zIdx: 4
  }
];

/**
 * Single GPU-composited scattered Hero photograph driven by MotionValues
 * with zero React re-renders during scroll.
 */
function HeroScatterCard({ frame, viewportTier, motionProgress, shouldReduceMotion }) {
  const isMobile = viewportTier === "mobile";
  const isTablet = viewportTier === "tablet";
  const isLaptop = viewportTier === "laptop";

  const geo = useMemo(() => {
    const tier = isMobile ? frame.mobile : isLaptop ? frame.laptop : frame.desktop;
    const scaleFactor = isTablet ? 0.76 : 1;
    return {
      w: Math.round(tier.w * scaleFactor),
      h: Math.round(tier.h * scaleFactor),
      tx: Math.round(tier.tx * (isTablet ? 0.68 : 1)),
      ty: Math.round(tier.ty * (isTablet ? 0.8 : 1))
    };
  }, [frame, isMobile, isTablet, isLaptop]);

  const pathScale = isMobile ? 0.42 : isTablet ? 0.6 : isLaptop ? 0.85 : 1;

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
        left: "50%",
        top: "57%",
        marginLeft: `${geo.tx - geo.w / 2}px`,
        marginTop: `${geo.ty - geo.h / 2}px`,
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
          duration: 0.85,
          delay: frame.entrance.delay,
          ease: [0.22, 1, 0.36, 1]
        }}
        className="w-full h-full rounded-[3px] overflow-hidden"
        style={{
          boxShadow: "0 16px 40px -8px rgba(12,18,14,0.34), 0 4px 14px rgba(12,18,14,0.16)"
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
