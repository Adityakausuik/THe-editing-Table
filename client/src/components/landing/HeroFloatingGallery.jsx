import { useMemo } from "react";
import { m, motion, useTransform, useReducedMotion } from "framer-motion";

import heroPhoto01 from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import heroPhoto02 from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import heroPhoto03 from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import heroPhoto04 from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import heroPhoto05 from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import heroPhoto06 from "../../assets/hero-collage/hero-06-mist-silhouette.webp";

const SCROLL_STOPS = [0, 0.28, 0.58, 0.84, 1];

/**
 * Six staggered portrait frames arranged around the central Hero Video & typography.
 * Each frame defines asymmetric dimensions, 3D depth stops, and independent velocities
 * across SCROLL_STOPS matching the reference editorial motion composition.
 */
const HERO_SCATTER_FRAMES = [
  {
    id: "hero-ul-primary",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow under soft sky",
    width: 174,
    height: 261,
    entrance: { x: -24, y: -28, scale: 0.9, delay: 0.12 },
    path: {
      x: [-465, -515, -410, -340, -310],
      y: [-165, -35, 135, -110, -240],
      z: [35, -55, -115, -195, -240],
      scale: [1, 0.88, 0.76, 0.6, 0.48],
      rotateY: [12, 20, 24, 28, 32],
      rotateX: [3, -2, -6, -8, -10],
      rotateZ: [-3.5, 1.5, 5, 7, 8],
      opacity: [1, 0.9, 0.78, 0.22, 0],
      zIndex: [18, 15, 12, 10, 8]
    },
    mobilePath: {
      x: [-114, -138, -96, -110, -125],
      y: [-198, -162, -215, -260, -295],
      z: [25, -35, -80, -130, -160],
      scale: [1, 0.9, 0.82, 0.68, 0.54],
      rotateY: [10, 16, 20, 24, 26],
      rotateX: [2, -2, -4, -6, -8],
      rotateZ: [-3.5, 1, 4, 6, 7],
      opacity: [0.96, 0.88, 0.75, 0.24, 0],
      zIndex: [16, 13, 11, 9, 8]
    }
  },
  {
    id: "hero-ll-foreground",
    src: heroPhoto02,
    alt: "Candid celebratory moment holding decorated wedding shoe",
    width: 162,
    height: 243,
    entrance: { x: -28, y: 32, scale: 0.88, delay: 0.24 },
    path: {
      x: [-425, -460, -495, -565, -620],
      y: [185, -20, -195, -340, -430],
      z: [85, 145, 40, -90, -160],
      scale: [1, 1.12, 0.96, 0.72, 0.58],
      rotateY: [10, 4, 16, 26, 30],
      rotateX: [-3, 1, 5, 8, 10],
      rotateZ: [2.8, -1.5, -5, -8, -10],
      opacity: [1, 1, 0.95, 0.28, 0],
      zIndex: [24, 28, 22, 14, 10]
    },
    mobilePath: {
      x: [-108, -74, -120, -150, -170],
      y: [186, 138, 198, 250, 285],
      z: [65, 110, 30, -60, -110],
      scale: [1, 1.1, 0.94, 0.72, 0.58],
      rotateY: [8, 3, 14, 22, 26],
      rotateX: [-2, 1, 4, 6, 8],
      rotateZ: [2.8, -1.5, -4.5, -7, -9],
      opacity: [1, 1, 0.92, 0.28, 0],
      zIndex: [22, 26, 20, 13, 10]
    }
  },
  {
    id: "hero-ul-satellite",
    src: heroPhoto03,
    alt: "Smiling bridesmaids gathered during intimate ceremony game",
    width: 114,
    height: 171,
    entrance: { x: -14, y: -36, scale: 0.84, delay: 0.36 },
    path: {
      x: [-265, -160, 60, 185, 240],
      y: [-225, -250, -245, -305, -370],
      z: [-80, 25, 80, -40, -120],
      scale: [0.9, 1.04, 1.08, 0.78, 0.62],
      rotateY: [16, 6, -6, -18, -22],
      rotateX: [4, 2, -2, -5, -7],
      rotateZ: [4, 1.2, -2, -5, -7],
      opacity: [0.9, 0.98, 0.96, 0.25, 0],
      zIndex: [12, 22, 24, 12, 10]
    },
    mobilePath: {
      x: [-14, 28, 92, 125, 145],
      y: [-228, -210, -186, -240, -280],
      z: [-55, 25, 65, -35, -95],
      scale: [0.88, 1.02, 1.04, 0.76, 0.6],
      rotateY: [12, 5, -5, -15, -20],
      rotateX: [3, 1, -2, -4, -6],
      rotateZ: [3.8, 1, -2, -4.5, -6],
      opacity: [0.88, 0.96, 0.94, 0.24, 0],
      zIndex: [12, 20, 22, 12, 9]
    }
  },
  {
    id: "hero-ur-primary",
    src: heroPhoto04,
    alt: "Warm editorial portrait in golden silk attire",
    width: 152,
    height: 228,
    entrance: { x: 24, y: -24, scale: 0.9, delay: 0.18 },
    path: {
      x: [450, 455, 495, 565, 620],
      y: [-175, 15, 175, -90, -230],
      z: [30, 140, 20, -110, -170],
      scale: [1, 1.12, 0.92, 0.7, 0.56],
      rotateY: [-12, -5, -18, -26, -30],
      rotateX: [3, 0, -5, -8, -10],
      rotateZ: [3.2, 0.5, -4, -7.5, -9],
      opacity: [1, 1, 0.92, 0.26, 0],
      zIndex: [18, 28, 20, 12, 10]
    },
    mobilePath: {
      x: [112, 82, 122, 148, 165],
      y: [-182, -144, -204, -255, -290],
      z: [25, 95, 15, -75, -125],
      scale: [0.98, 1.08, 0.9, 0.7, 0.56],
      rotateY: [-10, -4, -15, -22, -26],
      rotateX: [2, 0, -4, -6, -8],
      rotateZ: [3, 0.5, -3.5, -6.5, -8],
      opacity: [0.96, 1, 0.9, 0.25, 0],
      zIndex: [16, 25, 18, 11, 9]
    }
  },
  {
    id: "hero-lr-foreground",
    src: heroPhoto05,
    alt: "Festive gold floral celebration holding traditional footwear",
    width: 168,
    height: 252,
    entrance: { x: 28, y: 26, scale: 0.88, delay: 0.3 },
    path: {
      x: [435, 525, 425, 490, 540],
      y: [178, -45, -210, -330, -420],
      z: [78, -60, 55, -80, -150],
      scale: [1, 0.86, 1.02, 0.74, 0.58],
      rotateY: [-11, -22, -14, -24, -28],
      rotateX: [-3, 2, 5, 7, 9],
      rotateZ: [-2.4, -5.5, 2, 5.5, 7],
      opacity: [1, 0.88, 0.96, 0.24, 0],
      zIndex: [24, 14, 24, 12, 8]
    },
    mobilePath: {
      x: [114, 136, 98, 116, 132],
      y: [174, 146, 206, 256, 290],
      z: [60, -45, 45, -60, -110],
      scale: [1, 0.88, 0.98, 0.72, 0.56],
      rotateY: [-9, -18, -12, -20, -24],
      rotateX: [-2, 1, 4, 6, 7],
      rotateZ: [-2.4, -5, 2, 5, 6],
      opacity: [1, 0.88, 0.94, 0.24, 0],
      zIndex: [22, 13, 22, 11, 8]
    }
  },
  {
    id: "hero-lr-satellite",
    src: heroPhoto06,
    alt: "Soft fine-art wedding couple silhouette beside serene water",
    width: 112,
    height: 168,
    entrance: { x: 14, y: 34, scale: 0.84, delay: 0.42 },
    path: {
      x: [265, 95, -140, -230, -280],
      y: [228, 248, 235, 160, -40],
      z: [-75, 45, 90, -60, -140],
      scale: [0.9, 1.04, 1.08, 0.76, 0.58],
      rotateY: [-16, -5, 6, 18, 24],
      rotateX: [-4, -1, 3, 5, 7],
      rotateZ: [-4.2, -1.5, 2.2, 5, 7],
      opacity: [0.9, 0.98, 0.96, 0.24, 0],
      zIndex: [12, 22, 25, 12, 8]
    },
    mobilePath: {
      x: [8, -32, -88, -118, -138],
      y: [218, 198, 178, 238, 278],
      z: [-50, 35, 70, -45, -100],
      scale: [0.88, 1.02, 1.04, 0.76, 0.58],
      rotateY: [-12, -4, 5, 15, 20],
      rotateX: [-3, -1, 2, 4, 6],
      rotateZ: [-3.8, -1, 2, 4.5, 6],
      opacity: [0.88, 0.96, 0.94, 0.24, 0],
      zIndex: [12, 20, 23, 12, 8]
    }
  }
];

function getTierScaleFactors(viewportTier) {
  switch (viewportTier) {
    case "mobile":
      return { sizeScale: 0.55, useMobilePath: true, scaleX: 1, scaleY: 1, scaleZ: 1 };
    case "tablet":
      return { sizeScale: 0.74, useMobilePath: false, scaleX: 0.58, scaleY: 0.9, scaleZ: 0.85 };
    case "laptop":
      return { sizeScale: 0.82, useMobilePath: false, scaleX: 0.86, scaleY: 0.78, scaleZ: 0.88 };
    default:
      return { sizeScale: 1, useMobilePath: false, scaleX: 1, scaleY: 1, scaleZ: 1 };
  }
}

/**
 * Single GPU-composited scattered Hero photograph driven strictly by MotionValues
 * with zero React re-renders during scroll.
 */
function HeroScatterCard({ frame, viewportTier, motionProgress, shouldReduceMotion }) {
  const tierConfig = useMemo(() => getTierScaleFactors(viewportTier), [viewportTier]);

  const cardGeometry = useMemo(() => {
    const raw = tierConfig.useMobilePath ? frame.mobilePath : frame.path;
    return {
      width: Math.round(frame.width * tierConfig.sizeScale),
      height: Math.round(frame.height * tierConfig.sizeScale),
      xs: raw.x.map((v) => Math.round(v * tierConfig.scaleX)),
      ys: raw.y.map((v) => Math.round(v * tierConfig.scaleY)),
      zs: shouldReduceMotion ? raw.z.map(() => 0) : raw.z.map((v) => Math.round(v * tierConfig.scaleZ)),
      scales: shouldReduceMotion ? raw.scale.map(() => raw.scale[0]) : raw.scale,
      rotateYs: shouldReduceMotion ? raw.rotateY.map(() => 0) : raw.rotateY,
      rotateXs: shouldReduceMotion ? raw.rotateX.map(() => 0) : raw.rotateX,
      rotateZs: shouldReduceMotion ? raw.rotateZ.map(() => raw.rotateZ[0]) : raw.rotateZ,
      opacities: shouldReduceMotion ? [1, 1, 1, 1, 1] : raw.opacity,
      zIndexes: raw.zIndex
    };
  }, [frame, tierConfig, shouldReduceMotion]);

  const x = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.xs);
  const y = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.ys);
  const z = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.zs);
  const scale = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.scales);
  const rotateY = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.rotateYs);
  const rotateX = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.rotateXs);
  const rotateZ = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.rotateZs);
  const opacity = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.opacities);
  const zIndex = useTransform(motionProgress, SCROLL_STOPS, cardGeometry.zIndexes);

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
        width: `${cardGeometry.width}px`,
        height: `${cardGeometry.height}px`,
        aspectRatio: "682 / 1024",
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        outline: "1px solid transparent",
        willChange: "transform, opacity"
      }}
      className="absolute origin-center pointer-events-none select-none"
    >
      <m.div
        initial={
          shouldReduceMotion
            ? false
            : {
                opacity: 0,
                scale: frame.entrance.scale,
                x: frame.entrance.x,
                y: frame.entrance.y
              }
        }
        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        transition={{
          duration: 0.85,
          delay: frame.entrance.delay,
          ease: [0.22, 1, 0.36, 1]
        }}
        className="w-full h-full rounded-[3px] overflow-hidden shadow-[0_22px_50px_-10px_rgba(12,18,14,0.48),0_8px_20px_rgba(12,18,14,0.22)]"
      >
        <img
          src={frame.src}
          alt={frame.alt}
          width={682}
          height={1024}
          loading="eager"
          decoding="async"
          draggable={false}
          className="w-full h-full object-cover object-top"
        />
      </m.div>
    </motion.div>
  );
}

export default function HeroFloatingGallery({ viewportTier, motionProgress }) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  return (
    <div
      className="absolute inset-0 z-[5] pointer-events-none flex items-center justify-center"
      style={{ perspective: "1400px", transformStyle: "preserve-3d" }}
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
