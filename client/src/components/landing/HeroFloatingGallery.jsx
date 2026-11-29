import { useMemo } from "react";
import { m, motion, useTransform, useReducedMotion } from "framer-motion";

import heroPhoto01 from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import heroPhoto02 from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import heroPhoto03 from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import heroPhoto04 from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import heroPhoto05 from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import heroPhoto06 from "../../assets/hero-collage/hero-06-mist-silhouette.webp";

const SCROLL_STOPS = [0, 0.28, 0.58, 0.82, 1];

/**
 * Six editorial photographs arranged to match the user's reference image
 * (media_1795975280248_39b1882b.jpg) with high fidelity:
 *
 * 1. Photo 1 (couple meadow): Vertical portrait overlapping video's left edge
 * 2. Photo 2 (bridesmaids candid): Small card tucked at top-left behind Photo 1
 * 3. Photo 3 (bride holding shoe): Vertical portrait overlapping video bottom-left & Photo 1
 * 4. Photo 4 (gold silk bride): Vertical portrait overlapping video's right edge
 * 5. Photo 5 (gold ceremony): Vertical portrait overlapping video bottom-right & Photo 4
 * 6. Photo 6 (mist couple silhouette): Small accent card peeking out from behind Photo 4 top-right
 *
 * Load Reveal:
 * - Starts smoothly after the headline appears (staggered delay ~0.38s to 0.76s)
 * - Gentle scale & individual rotation into their exact resting positions
 *
 * Scroll Scrub:
 * - Downward: Cards progressively fan/unfold outward in 3D perspective with individual rotations
 * - Upward: Reverses smoothly back to the exact initial stacked composition
 */
const HERO_SCATTER_FRAMES = [
  {
    id: "hero-left-overlap",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow",
    desktop: { w: 160, h: 225, tx: -235, ty: 10, initRot: 0 },
    laptop: { w: 133, h: 187, tx: -196, ty: 8, initRot: 0 },
    tablet: { w: 102, h: 144, tx: -145, ty: 6, initRot: 0 },
    mobile: { w: 66, h: 93, tx: -94, ty: 4, initRot: 0 },
    entrance: { x: -34, y: -16, scale: 0.88, rotate: -2, delay: 0.4 },
    scrollPath: {
      x: [0, -28, -56, -34, 0],
      y: [0, -14, -28, -16, 0],
      z: [0, 28, 56, 28, 0],
      scale: [1, 1.04, 1.07, 1.02, 0.94],
      rotateY: [0, 6, 12, 6, 0],
      rotateZ: [0, -1.5, -3, -1.5, 0],
      opacity: [1, 1, 1, 0.85, 0.4]
    },
    zIdx: 6
  },
  {
    id: "hero-top-left-small",
    src: heroPhoto03,
    alt: "Smiling bridesmaids candid moment",
    desktop: { w: 118, h: 93, tx: -315, ty: -70, initRot: 0 },
    laptop: { w: 98, h: 77, tx: -262, ty: -58, initRot: 0 },
    tablet: { w: 75, h: 59, tx: -195, ty: -43, initRot: 0 },
    mobile: { w: 48, h: 38, tx: -126, ty: -28, initRot: 0 },
    entrance: { x: -22, y: -26, scale: 0.82, rotate: -3, delay: 0.48 },
    scrollPath: {
      x: [0, -30, -60, -36, 0],
      y: [0, -22, -44, -26, 0],
      z: [0, -20, -40, -20, 0],
      scale: [1, 0.98, 0.95, 0.98, 1],
      rotateY: [0, 8, 16, 8, 0],
      rotateZ: [0, -2, -4.5, -2, 0],
      opacity: [1, 1, 1, 0.8, 0.35]
    },
    zIdx: 4
  },
  {
    id: "hero-lower-left-foreground",
    src: heroPhoto02,
    alt: "Bride holding decorated wedding shoe with radiant smile",
    desktop: { w: 155, h: 188, tx: -110, ty: 135, initRot: 0 },
    laptop: { w: 129, h: 157, tx: -92, ty: 112, initRot: 0 },
    tablet: { w: 99, h: 120, tx: -68, ty: 84, initRot: 0 },
    mobile: { w: 64, h: 78, tx: -44, ty: 54, initRot: 0 },
    entrance: { x: -25, y: 32, scale: 0.86, rotate: 1.5, delay: 0.58 },
    scrollPath: {
      x: [0, -20, -42, -24, 0],
      y: [0, 20, 40, 22, 0],
      z: [0, 42, 84, 42, 0],
      scale: [1, 1.05, 1.09, 1.03, 0.92],
      rotateY: [0, -6, -12, -6, 0],
      rotateZ: [0, 1.5, 3, 1.5, 0],
      opacity: [1, 1, 1, 0.82, 0.38]
    },
    zIdx: 8
  },
  {
    id: "hero-right-overlap",
    src: heroPhoto04,
    alt: "Warm editorial portrait in festive golden attire",
    desktop: { w: 152, h: 210, tx: 315, ty: -8, initRot: 0 },
    laptop: { w: 126, h: 174, tx: 262, ty: -7, initRot: 0 },
    tablet: { w: 97, h: 134, tx: 195, ty: -5, initRot: 0 },
    mobile: { w: 62, h: 86, tx: 126, ty: -3, initRot: 0 },
    entrance: { x: 30, y: -16, scale: 0.88, rotate: 2, delay: 0.44 },
    scrollPath: {
      x: [0, 26, 52, 30, 0],
      y: [0, -12, -26, -14, 0],
      z: [0, 26, 52, 26, 0],
      scale: [1, 1.04, 1.07, 1.02, 0.94],
      rotateY: [0, -6, -12, -6, 0],
      rotateZ: [0, 1.5, 3, 1.5, 0],
      opacity: [1, 1, 1, 0.84, 0.4]
    },
    zIdx: 6
  },
  {
    id: "hero-lower-right-foreground",
    src: heroPhoto05,
    alt: "Bridesmaids joyful traditional wedding celebration",
    desktop: { w: 166, h: 172, tx: 240, ty: 135, initRot: 0 },
    laptop: { w: 138, h: 143, tx: 200, ty: 112, initRot: 0 },
    tablet: { w: 106, h: 110, tx: 148, ty: 84, initRot: 0 },
    mobile: { w: 68, h: 71, tx: 96, ty: 54, initRot: 0 },
    entrance: { x: 25, y: 30, scale: 0.86, rotate: -1.5, delay: 0.64 },
    scrollPath: {
      x: [0, 20, 42, 24, 0],
      y: [0, 20, 40, 22, 0],
      z: [0, 40, 80, 40, 0],
      scale: [1, 1.04, 1.08, 1.02, 0.92],
      rotateY: [0, 6, 12, 6, 0],
      rotateZ: [0, -1.5, -3, -1.5, 0],
      opacity: [1, 1, 1, 0.82, 0.38]
    },
    zIdx: 8
  },
  {
    id: "hero-top-right-accent",
    src: heroPhoto06,
    alt: "Romantic wedding couple silhouette beside serene water",
    desktop: { w: 65, h: 56, tx: 415, ty: 18, initRot: 0 },
    laptop: { w: 54, h: 47, tx: 345, ty: 15, initRot: 0 },
    tablet: { w: 41, h: 36, tx: 256, ty: 11, initRot: 0 },
    mobile: { w: 27, h: 23, tx: 166, ty: 7, initRot: 0 },
    entrance: { x: 18, y: -18, scale: 0.8, rotate: 2, delay: 0.54 },
    scrollPath: {
      x: [0, 28, 56, 32, 0],
      y: [0, -14, -28, -16, 0],
      z: [0, -18, -36, -18, 0],
      scale: [1, 0.98, 0.95, 0.98, 1],
      rotateY: [0, -8, -16, -8, 0],
      rotateZ: [0, 2, 4.5, 2, 0],
      opacity: [1, 1, 1, 0.78, 0.35]
    },
    zIdx: 4
  }
];

function HeroScatterCard({ frame, viewportTier, motionProgress, shouldReduceMotion }) {
  const geo = useMemo(() => {
    switch (viewportTier) {
      case "mobile":
        return frame.mobile;
      case "tablet":
        return frame.tablet;
      case "laptop":
        return frame.laptop;
      default:
        return frame.desktop;
    }
  }, [frame, viewportTier]);

  const pathScale = viewportTier === "mobile" ? 0.45 : viewportTier === "tablet" ? 0.7 : viewportTier === "laptop" ? 0.88 : 1;

  const xs = useMemo(() => frame.scrollPath.x.map((v) => v * pathScale), [frame.scrollPath.x, pathScale]);
  const ys = useMemo(() => frame.scrollPath.y.map((v) => v * pathScale), [frame.scrollPath.y, pathScale]);
  const zs = useMemo(
    () => (shouldReduceMotion ? [0, 0, 0, 0, 0] : frame.scrollPath.z.map((v) => v * pathScale)),
    [frame.scrollPath.z, pathScale, shouldReduceMotion]
  );
  const scales = useMemo(
    () => (shouldReduceMotion ? [1, 1, 1, 1, 1] : frame.scrollPath.scale),
    [frame.scrollPath.scale, shouldReduceMotion]
  );
  const rotateYs = useMemo(
    () => (shouldReduceMotion ? [0, 0, 0, 0, 0] : frame.scrollPath.rotateY),
    [frame.scrollPath.rotateY, shouldReduceMotion]
  );
  const rotateZs = useMemo(
    () => (shouldReduceMotion ? [0, 0, 0, 0, 0] : frame.scrollPath.rotateZ),
    [frame.scrollPath.rotateZ, shouldReduceMotion]
  );
  const opacities = useMemo(
    () => (shouldReduceMotion ? [1, 1, 1, 1, 1] : frame.scrollPath.opacity),
    [frame.scrollPath.opacity, shouldReduceMotion]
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
        top: "50%",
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
        className="w-full h-full rounded-[4px] overflow-hidden"
        style={{
          boxShadow: "0 18px 42px -8px rgba(18,28,19,0.36), 0 6px 16px rgba(18,28,19,0.18)"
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
      style={{ perspective: "1300px", transformStyle: "preserve-3d", zIndex: 6 }}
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
