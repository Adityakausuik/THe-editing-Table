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
 * 6 Editorial Photographs Matching the Exact Visual Composition of the Reference (Image 1: Walton Family Foundation):
 *
 * 1. Mid-Left: Landscape photo (River bend position in reference)
 * 2. Lower-Left Overlap: Wide landscape photo overlapping lower-left center video (Child writing position)
 * 3. Far Lower-Left: Small square photo (Person in field position)
 * 4. Lower-Right Overlap: Medium photo overlapping lower-right center video (Green house position)
 * 5. Upper-Right: Small landscape photo (Street sign position)
 * 6. Far Top-Right: Tiny accent photo (Top-right accent position)
 *
 * Top-Left is completely open for the headline "You Shoot".
 * All photos feature clean rectangular framing (0° tilt) and subtle depth shadows.
 */
const HERO_SCATTER_FRAMES = [
  {
    id: "hero-mid-left",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow",
    desktop: { w: 168, h: 108, tx: -290, ty: 40 },
    laptop: { w: 140, h: 90, tx: -240, ty: 33 },
    tablet: { w: 105, h: 67, tx: -180, ty: 25 },
    mobile: { w: 70, h: 45, tx: -122, ty: 17 },
    entrance: { x: -55, y: 0, scale: 0.90, rotZ: 0, delay: 1.15 },
    retract: { x: -60, y: 0, rotZ: 0, scale: 0.88, startProgress: 0.0, duration: 0.32 },
    zIdx: 4
  },
  {
    id: "hero-lower-left-overlap",
    src: heroPhoto02,
    alt: "Bride holding decorated wedding shoe with radiant smile",
    desktop: { w: 220, h: 135, tx: -130, ty: 125 },
    laptop: { w: 183, h: 112, tx: -108, ty: 104 },
    tablet: { w: 136, h: 84, tx: -80, ty: 78 },
    mobile: { w: 92, h: 57, tx: -55, ty: 52 },
    entrance: { x: -35, y: 45, scale: 0.90, rotZ: 0, delay: 1.35 },
    retract: { x: -40, y: 50, rotZ: 0, scale: 0.88, startProgress: 0.12, duration: 0.32 },
    zIdx: 8
  },
  {
    id: "hero-far-lower-left",
    src: heroPhoto06,
    alt: "Romantic wedding couple silhouette beside serene water",
    desktop: { w: 80, h: 80, tx: -410, ty: 175 },
    laptop: { w: 66, h: 66, tx: -340, ty: 145 },
    tablet: { w: 50, h: 50, tx: -254, ty: 108 },
    mobile: { w: 34, h: 34, tx: -172, ty: 74 },
    entrance: { x: -45, y: 35, scale: 0.85, rotZ: 0, delay: 1.55 },
    retract: { x: -50, y: 40, rotZ: 0, scale: 0.82, startProgress: 0.24, duration: 0.32 },
    zIdx: 4
  },
  {
    id: "hero-lower-right-overlap",
    src: heroPhoto05,
    alt: "Bridesmaids joyful traditional wedding celebration",
    desktop: { w: 180, h: 165, tx: 195, ty: 120 },
    laptop: { w: 150, h: 137, tx: 162, ty: 100 },
    tablet: { w: 112, h: 102, tx: 121, ty: 74 },
    mobile: { w: 76, h: 69, tx: 82, ty: 50 },
    entrance: { x: 35, y: 45, scale: 0.90, rotZ: 0, delay: 1.75 },
    retract: { x: 40, y: 50, rotZ: 0, scale: 0.88, startProgress: 0.38, duration: 0.32 },
    zIdx: 8
  },
  {
    id: "hero-upper-right",
    src: heroPhoto03,
    alt: "Smiling bridesmaids candid moment",
    desktop: { w: 115, h: 82, tx: 300, ty: -95 },
    laptop: { w: 96, h: 68, tx: 250, ty: -79 },
    tablet: { w: 71, h: 51, tx: 186, ty: -59 },
    mobile: { w: 48, h: 34, tx: 126, ty: -40 },
    entrance: { x: 45, y: -30, scale: 0.88, rotZ: 0, delay: 1.95 },
    retract: { x: 50, y: -35, rotZ: 0, scale: 0.85, startProgress: 0.48, duration: 0.32 },
    zIdx: 4
  },
  {
    id: "hero-far-top-right",
    src: heroPhoto04,
    alt: "Warm editorial portrait in festive golden attire",
    desktop: { w: 52, h: 42, tx: 410, ty: -170 },
    laptop: { w: 43, h: 35, tx: 340, ty: -141 },
    tablet: { w: 32, h: 26, tx: 254, ty: -105 },
    mobile: { w: 22, h: 18, tx: 172, ty: -71 },
    entrance: { x: 35, y: -30, scale: 0.80, rotZ: 0, delay: 2.15 },
    retract: { x: 40, y: -35, rotZ: 0, scale: 0.80, startProgress: 0.58, duration: 0.32 },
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
      // 1. Initial Page Load Animation: Reveal photos ONE BY ONE AFTER the headline
      entranceCardsRef.current.forEach((el, idx) => {
        if (!el) return;
        const frame = HERO_SCATTER_FRAMES[idx];
        const ent = frame.entrance;

        if (isReducedMotion) {
          gsap.set(el, { opacity: 1, scale: 1, x: 0, y: 0, rotationZ: 0 });
          return;
        }

        // Start hidden with initial offset
        gsap.set(el, {
          opacity: 0,
          scale: ent.scale,
          x: ent.x * pathMultiplier,
          y: ent.y * pathMultiplier,
          rotationZ: ent.rotZ
        });

        // Staggered smooth entrance glide into resting position
        gsap.to(el, {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          rotationZ: 0,
          duration: 0.75,
          delay: ent.delay,
          ease: "power2.out"
        });
      });

      // 2. Scroll-Controlled Retraction & Restoration via ScrollTrigger scrub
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
        // As user scrolls down, photos progressively retract along their reverse entrance trajectories
        scrollLayersRef.current.forEach((layer, idx) => {
          if (!layer) return;
          const frame = HERO_SCATTER_FRAMES[idx];
          const ret = frame.retract;

          scrubTimeline.to(
            layer,
            {
              x: ret.x * pathMultiplier,
              y: ret.y * pathMultiplier,
              rotationZ: ret.rotZ,
              scale: ret.scale,
              opacity: 0,
              duration: ret.duration,
              ease: "power1.inOut"
            },
            ret.startProgress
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
          /* Layer 1: Fixed CSS Anchor (locked to 50% 50% + exact offset) */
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
            {/* Layer 2: Scroll-Driven Retract/Restore Container (driven by GSAP ScrollTrigger scrub) */}
            <div
              ref={(el) => (scrollLayersRef.current[idx] = el)}
              className="w-full h-full"
              style={{
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
                willChange: "transform, opacity"
              }}
            >
              {/* Layer 3: Sequential Entrance Card (animated once on page load after text) */}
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
