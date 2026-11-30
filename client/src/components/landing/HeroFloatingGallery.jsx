import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import heroPhoto01 from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import heroPhoto02 from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import heroPhoto03 from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import heroPhoto04 from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import heroPhoto05 from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import heroPhoto06 from "../../assets/hero-collage/hero-06-mist-silhouette.webp";

/**
 * 6 Editorial Photographs reproduced with 1:1 fidelity to reference video
 * (https://opportunity.waltonfamilyfoundation.org) and reference image (media_1795975280248_39b1882b.jpg):
 *
 * 1. Card 1 (couple meadow): Overlaps left edge of video
 * 2. Card 2 (bridesmaids candid): Tucked at upper-left behind Card 1
 * 3. Card 3 (bride holding shoe): Foreground lower-left overlapping video & Card 1 & letter 'W'
 * 4. Card 4 (gold silk bride): Overlaps right edge of video
 * 5. Card 5 (gold ceremony): Foreground lower-right overlapping video & Card 4 & letter 'E'
 * 6. Card 6 (mist silhouette): Peeking out behind Card 4 on far right
 *
 * Multi-Stage Animation:
 * - Stage 1 & 2: Staggered 3D entrance from varied spatial origins onto resting collage
 * - Stage 3: Resting 3D collage tightly framing typography and centered video
 * - Stage 4 & 5: GSAP ScrollTrigger scrubbed 3D fanning & dispersion on scroll, 100% reversible
 */
const HERO_SCATTER_FRAMES = [
  {
    id: "hero-left-overlap",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow",
    desktop: { w: 160, h: 225, tx: -235, ty: 10 },
    laptop: { w: 133, h: 187, tx: -196, ty: 8 },
    tablet: { w: 102, h: 144, tx: -145, ty: 6 },
    mobile: { w: 66, h: 93, tx: -94, ty: 4 },
    entrance: { x: -45, y: -20, z: -80, scale: 0.88, rotZ: -3, rotY: 8, delay: 0.38 },
    scroll3D: {
      mid: { x: -65, y: -18, z: 60, rotY: 8, rotZ: -2.5, scale: 1.04, opacity: 1 },
      end: { x: -160, y: -45, z: 120, rotY: 15, rotZ: -5, scale: 0.9, opacity: 0 }
    },
    zIdx: 6
  },
  {
    id: "hero-top-left-small",
    src: heroPhoto03,
    alt: "Smiling bridesmaids candid moment",
    desktop: { w: 118, h: 93, tx: -315, ty: -70 },
    laptop: { w: 98, h: 77, tx: -262, ty: -58 },
    tablet: { w: 75, h: 59, tx: -195, ty: -43 },
    mobile: { w: 48, h: 38, tx: -126, ty: -28 },
    entrance: { x: -40, y: -35, z: -120, scale: 0.82, rotZ: -4, rotY: 10, delay: 0.44 },
    scroll3D: {
      mid: { x: -65, y: -40, z: -40, rotY: 12, rotZ: -4, scale: 0.96, opacity: 1 },
      end: { x: -140, y: -85, z: -80, rotY: 20, rotZ: -8, scale: 0.8, opacity: 0 }
    },
    zIdx: 4
  },
  {
    id: "hero-lower-left-foreground",
    src: heroPhoto02,
    alt: "Bride holding decorated wedding shoe with radiant smile",
    desktop: { w: 155, h: 188, tx: -110, ty: 135 },
    laptop: { w: 129, h: 157, tx: -92, ty: 112 },
    tablet: { w: 99, h: 120, tx: -68, ty: 84 },
    mobile: { w: 64, h: 78, tx: -44, ty: 54 },
    entrance: { x: -30, y: 45, z: 60, scale: 0.86, rotZ: 2.5, rotY: -6, delay: 0.52 },
    scroll3D: {
      mid: { x: -55, y: 55, z: 100, rotY: -8, rotZ: 3, scale: 1.08, opacity: 1 },
      end: { x: -130, y: 125, z: 170, rotY: -16, rotZ: 6, scale: 0.92, opacity: 0 }
    },
    zIdx: 8
  },
  {
    id: "hero-right-overlap",
    src: heroPhoto04,
    alt: "Warm editorial portrait in festive golden attire",
    desktop: { w: 152, h: 210, tx: 315, ty: -8 },
    laptop: { w: 126, h: 174, tx: 262, ty: -7 },
    tablet: { w: 97, h: 134, tx: 195, ty: -5 },
    mobile: { w: 62, h: 86, tx: 126, ty: -3 },
    entrance: { x: 45, y: -20, z: -70, scale: 0.88, rotZ: 3, rotY: -8, delay: 0.40 },
    scroll3D: {
      mid: { x: 65, y: -15, z: 60, rotY: -8, rotZ: 2.5, scale: 1.04, opacity: 1 },
      end: { x: 160, y: -38, z: 120, rotY: -15, rotZ: 5, scale: 0.9, opacity: 0 }
    },
    zIdx: 6
  },
  {
    id: "hero-lower-right-foreground",
    src: heroPhoto05,
    alt: "Bridesmaids joyful traditional wedding celebration",
    desktop: { w: 166, h: 172, tx: 240, ty: 135 },
    laptop: { w: 138, h: 143, tx: 200, ty: 112 },
    tablet: { w: 106, h: 110, tx: 148, ty: 84 },
    mobile: { w: 68, h: 71, tx: 96, ty: 54 },
    entrance: { x: 35, y: 45, z: 60, scale: 0.86, rotZ: -2.5, rotY: 6, delay: 0.56 },
    scroll3D: {
      mid: { x: 55, y: 55, z: 100, rotY: 8, rotZ: -3, scale: 1.08, opacity: 1 },
      end: { x: 130, y: 125, z: 170, rotY: 16, rotZ: -6, scale: 0.92, opacity: 0 }
    },
    zIdx: 8
  },
  {
    id: "hero-top-right-accent",
    src: heroPhoto06,
    alt: "Romantic wedding couple silhouette beside serene water",
    desktop: { w: 65, h: 56, tx: 415, ty: 18 },
    laptop: { w: 54, h: 47, tx: 345, ty: 15 },
    tablet: { w: 41, h: 36, tx: 256, ty: 11 },
    mobile: { w: 27, h: 23, tx: 166, ty: 7 },
    entrance: { x: 30, y: -20, z: -100, scale: 0.80, rotZ: 3, rotY: -10, delay: 0.48 },
    scroll3D: {
      mid: { x: 65, y: -28, z: -30, rotY: -10, rotZ: 4, scale: 0.96, opacity: 1 },
      end: { x: 140, y: -60, z: -60, rotY: -18, rotZ: 8, scale: 0.8, opacity: 0 }
    },
    zIdx: 4
  }
];

export default function HeroFloatingGallery({ viewportTier = "desktop", heroTrackRef }) {
  const containerRef = useRef(null);
  const scrollLayersRef = useRef([]);
  const entranceCardsRef = useRef([]);

  const isReducedMotion = useMemo(() => {
    return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const pathMultiplier = useMemo(() => {
    switch (viewportTier) {
      case "mobile":
        return 0.45;
      case "tablet":
        return 0.72;
      case "laptop":
        return 0.88;
      default:
        return 1.0;
    }
  }, [viewportTier]);

  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // 1. Initial Page Load Animation (Staggered 3D Entrance)
      entranceCardsRef.current.forEach((el, idx) => {
        if (!el) return;
        const frame = HERO_SCATTER_FRAMES[idx];
        const ent = frame.entrance;

        if (isReducedMotion) {
          gsap.set(el, { opacity: 1, scale: 1, x: 0, y: 0, rotation: 0 });
          return;
        }

        gsap.fromTo(
          el,
          {
            opacity: 0,
            scale: ent.scale,
            x: ent.x * pathMultiplier,
            y: ent.y * pathMultiplier,
            rotationZ: ent.rotZ
          },
          {
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            rotationZ: 0,
            duration: 0.85,
            delay: ent.delay,
            ease: "power2.out"
          }
        );
      });

      // 2. Scroll-Driven 3D Scrub Timeline via ScrollTrigger
      const triggerTarget = heroTrackRef?.current || containerRef.current.closest(".et-hero") || window;

      const scrubTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: triggerTarget,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.0,
          invalidateOnRefresh: true
        }
      });

      if (!isReducedMotion) {
        // Phase 1 (0 to 50%): 3D fanning outward and perspective expansion
        scrollLayersRef.current.forEach((layer, idx) => {
          if (!layer) return;
          const frame = HERO_SCATTER_FRAMES[idx];
          const mid = frame.scroll3D.mid;

          scrubTimeline.to(
            layer,
            {
              x: mid.x * pathMultiplier,
              y: mid.y * pathMultiplier,
              z: mid.z * pathMultiplier,
              rotationY: mid.rotY,
              rotationZ: mid.rotZ,
              scale: mid.scale,
              opacity: mid.opacity,
              duration: 0.5,
              ease: "none"
            },
            0
          );
        });

        // Phase 2 (50% to 100%): Graceful peripheral dispersion & section transition
        scrollLayersRef.current.forEach((layer, idx) => {
          if (!layer) return;
          const frame = HERO_SCATTER_FRAMES[idx];
          const end = frame.scroll3D.end;

          scrubTimeline.to(
            layer,
            {
              x: end.x * pathMultiplier,
              y: end.y * pathMultiplier,
              z: end.z * pathMultiplier,
              rotationY: end.rotY,
              rotationZ: end.rotZ,
              scale: end.scale,
              opacity: end.opacity,
              duration: 0.5,
              ease: "power1.in"
            },
            0.5
          );
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [viewportTier, heroTrackRef, pathMultiplier, isReducedMotion]);

  return (
    <div
      ref={containerRef}
      className="hero-3d-stage absolute inset-0 pointer-events-none select-none"
      style={{
        perspective: "1200px",
        perspectiveOrigin: "50% 50%",
        transformStyle: "preserve-3d",
        zIndex: 6
      }}
      aria-hidden="true"
    >
      {HERO_SCATTER_FRAMES.map((frame, idx) => {
        const geo =
          viewportTier === "mobile"
            ? frame.mobile
            : viewportTier === "tablet"
            ? frame.tablet
            : viewportTier === "laptop"
            ? frame.laptop
            : frame.desktop;

        return (
          /* Layer 1: Pure CSS Layout Anchor (locked to 50% 50% + exact offset) */
          <div
            key={frame.id}
            className="hero-scatter-card-anchor"
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              marginLeft: `${geo.tx - geo.w / 2}px`,
              marginTop: `${geo.ty - geo.h / 2}px`,
              width: `${geo.w}px`,
              height: `${geo.h}px`,
              zIndex: frame.zIdx,
              transformStyle: "preserve-3d",
              pointerEvents: "none"
            }}
          >
            {/* Layer 2: Scroll-Driven 3D Container (driven by GSAP ScrollTrigger scrub) */}
            <div
              ref={(el) => (scrollLayersRef.current[idx] = el)}
              className="w-full h-full"
              style={{
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
                willChange: "transform, opacity"
              }}
            >
              {/* Layer 3: Initial Entrance Card (animated once on page load) */}
              <div
                ref={(el) => (entranceCardsRef.current[idx] = el)}
                className="w-full h-full rounded-[4px] overflow-hidden"
                style={{
                  boxShadow: "0 18px 44px -8px rgba(18,28,19,0.38), 0 6px 16px rgba(18,28,19,0.18)",
                  willChange: "transform, opacity"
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
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
