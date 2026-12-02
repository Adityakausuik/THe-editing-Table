import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import heroPhoto01 from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import heroPhoto02 from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import heroPhoto03 from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import heroPhoto04 from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import heroPhoto05 from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import heroPhoto06 from "../../assets/hero-collage/hero-06-mist-silhouette.webp";

gsap.registerPlugin(ScrollTrigger);

/**
 * 6 Editorial Photographs exclusively for the Hero Section floating composition:
 * 1. Mid-Left: Landscape photo beside video
 * 2. Lower-Left Overlap: Wide landscape photo overlapping lower-left center video
 * 3. Far Lower-Left: Small square accent photo
 * 4. Lower-Right Overlap: Medium photo overlapping lower-right center video
 * 5. Upper-Right: Small landscape photo
 * 6. Far Top-Right: Tiny accent photo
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
    entrance: { x: -55, y: 0, z: -40, scale: 0.90, rotZ: 0, delay: 0.35 },
    retract: { x: -75, y: -12, z: -65, rotY: 12, rotZ: -2.5, scale: 0.86, startProgress: 0.02, duration: 0.28 },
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
    entrance: { x: -35, y: 45, z: 30, scale: 0.90, rotZ: 0, delay: 0.45 },
    retract: { x: -50, y: 55, z: 58, rotY: -10, rotZ: 2.0, scale: 0.88, startProgress: 0.11, duration: 0.28 },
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
    entrance: { x: -45, y: 35, z: -50, scale: 0.85, rotZ: 0, delay: 0.55 },
    retract: { x: -60, y: 42, z: -85, rotY: 14, rotZ: -3.0, scale: 0.80, startProgress: 0.20, duration: 0.28 },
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
    entrance: { x: 35, y: 45, z: 30, scale: 0.90, rotZ: 0, delay: 0.65 },
    retract: { x: 50, y: 55, z: 58, rotY: 10, rotZ: -2.0, scale: 0.88, startProgress: 0.29, duration: 0.28 },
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
    entrance: { x: 45, y: -30, z: -45, scale: 0.88, rotZ: 0, delay: 0.75 },
    retract: { x: 60, y: -42, z: -75, rotY: -12, rotZ: 2.5, scale: 0.84, startProgress: 0.38, duration: 0.28 },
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
    entrance: { x: 35, y: -30, z: -55, scale: 0.80, rotZ: 0, delay: 0.85 },
    retract: { x: 48, y: -42, z: -90, rotY: -14, rotZ: 3.0, scale: 0.78, startProgress: 0.47, duration: 0.28 },
    zIdx: 4
  }
];

export function getHeroScrubDistance() {
  if (typeof window === "undefined") return 650;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isMobile = w <= 640;
  const stickyHeight = Math.max(h, isMobile ? 560 : 600);
  return Math.round(stickyHeight * (isMobile ? 0.65 : 0.72));
}

export function computeHeroLayout(rawW, rawH) {
  const vw = Math.max(320, Number(rawW) || 1440);
  const vh = Math.max(540, Number(rawH) || 900);
  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;
  const tier = isMobile ? "mobile" : isTablet ? "tablet" : vw < 1360 || vh < 800 ? "laptop" : "desktop";

  const navH = isMobile ? 64 : 72;
  const usableH = Math.max(460, vh - navH);

  if (isMobile) {
    const edgePad = vw <= 360 ? 12 : 14;
    const availW = vw - edgePad * 2;
    const mw = Math.min(availW / 362, 1.28);
    const mh = Math.min(Math.max(usableH / 640, 0.82), 1.24);

    const videoW = Math.round(Math.min(availW * 0.78, 286 * mw));
    const videoH = Math.round((videoW * 9) / 16);

    const mobileFrames = [
      { w: Math.round(104 * mw), h: Math.round(68 * mw), tx: Math.round(-124 * mw), ty: Math.round(24 * mh) },
      { w: Math.round(140 * mw), h: Math.round(88 * mw), tx: Math.round(-50 * mw), ty: Math.round(92 * mh) },
      { w: Math.round(58 * mw), h: Math.round(58 * mw), tx: Math.round(-150 * mw), ty: Math.round(144 * mh) },
      { w: Math.round(120 * mw), h: Math.round(108 * mw), tx: Math.round(88 * mw), ty: Math.round(92 * mh) },
      { w: Math.round(84 * mw), h: Math.round(60 * mw), tx: Math.round(116 * mw), ty: Math.round(-94 * mh) },
      { w: Math.round(44 * mw), h: Math.round(36 * mw), tx: Math.round(152 * mw), ty: Math.round(-152 * mh) }
    ].map((f) => {
      const halfW = f.w / 2;
      const minTx = -(vw / 2 - edgePad - halfW);
      const maxTx = vw / 2 - edgePad - halfW;
      return { ...f, tx: Math.round(Math.max(minTx, Math.min(maxTx, f.tx))) };
    });

    const minTop = Math.min(-videoH / 2, ...mobileFrames.map((f) => f.ty - f.h / 2));
    const maxBot = Math.max(videoH / 2, ...mobileFrames.map((f) => f.ty + f.h / 2));

    const titleFontPx = Math.round(Math.max(34, Math.min(54, vw * 0.11)));
    const titleBlockH = Math.round(titleFontPx * 2.12);
    const titleGap = Math.round(Math.max(20, Math.min(34, 24 * mh)));

    const totalH = (maxBot - minTop) + titleGap + titleBlockH;
    const desiredTop = navH + Math.max(20, (usableH - totalH) / 2);
    const stageCenterY = desiredTop - minTop;
    const centerShiftY = Math.round(stageCenterY - vh / 2);
    const titleOffsetFromCenter = Math.round(maxBot + titleGap + titleBlockH / 2);

    return {
      tier,
      isMobile: true,
      pathMultiplier: 0.56,
      videoW,
      videoH,
      centerShiftY,
      titleFontPx,
      titleOffsetFromCenter,
      frames: mobileFrames
    };
  }

  const baseVideoW = 480;
  const edgePad = isTablet ? 34 : vw < 1360 ? 64 : 112;
  const stageMaxW = Math.min(vw, 1600);
  const availW = stageMaxW - edgePad * 2;
  const titleFontPx = Math.round(
    isTablet
      ? Math.max(40, Math.min(68, vw * 0.077))
      : Math.max(48, Math.min(124, vw * 0.076))
  );
  const titleBlockH = Math.round(titleFontPx * 1.05);
  const titleGap = Math.round(isTablet ? 26 : Math.max(20, Math.min(34, vh * 0.03)));
  const minVertPad = isTablet ? 44 : 34;

  const availCollageH = Math.max(240, usableH - minVertPad * 2 - titleGap - titleBlockH);
  const maxScaleW = availW / 886;
  const maxScaleH = availCollageH / 406;

  const scaleX = isTablet
    ? Math.min(maxScaleW, 0.94)
    : Math.min(maxScaleW, maxScaleH, 1.48);
  const scaleY = isTablet
    ? Math.min(maxScaleH, 1.38)
    : scaleX;
  const cardScale = isTablet
    ? Math.min(maxScaleW * 1.05, (scaleX + scaleY) * 0.5)
    : scaleX;

  const videoW = Math.round(baseVideoW * (isTablet ? Math.max(scaleX, cardScale * 0.96) : scaleX));
  const videoH = Math.round((videoW * 9) / 16);

  const scaledFrames = HERO_SCATTER_FRAMES.map((frame) => {
    const f = frame.desktop;
    const w = Math.round(f.w * cardScale);
    const h = Math.round(f.h * cardScale);
    const tx = Math.round(f.tx * scaleX);
    const ty = Math.round(f.ty * scaleY);
    const halfW = w / 2;
    const minTx = -(stageMaxW / 2 - edgePad - halfW);
    const maxTx = stageMaxW / 2 - edgePad - halfW;
    return { w, h, tx: Math.round(Math.max(minTx, Math.min(maxTx, tx))), ty };
  });

  const minTop = Math.min(-videoH / 2, ...scaledFrames.map((f) => f.ty - f.h / 2));
  const maxBot = Math.max(videoH / 2, ...scaledFrames.map((f) => f.ty + f.h / 2));

  const totalH = (maxBot - minTop) + titleGap + titleBlockH;
  const desiredTop = navH + Math.max(20, (usableH - totalH) / 2);
  const stageCenterY = desiredTop - minTop;
  const centerShiftY = Math.round(stageCenterY - vh / 2);
  const titleOffsetFromCenter = Math.round(maxBot + titleGap + titleBlockH / 2);

  return {
    tier,
    isMobile: false,
    pathMultiplier: isTablet ? 0.76 : scaleX < 1.05 ? 0.92 : 1.05,
    videoW,
    videoH,
    centerShiftY,
    titleFontPx,
    titleOffsetFromCenter,
    frames: scaledFrames
  };
}

export default function HeroFloatingGallery({ viewportTier = "desktop", heroTrackRef, heroLayout = null }) {
  const containerRef = useRef(null);
  const scrollLayersRef = useRef([]);
  const entranceCardsRef = useRef([]);
  const hasPlayedEntranceRef = useRef(false);

  const isReducedMotion = useMemo(() => {
    return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const pathMultiplier = useMemo(() => {
    if (heroLayout?.pathMultiplier) return heroLayout.pathMultiplier;
    switch (viewportTier) {
      case "mobile":
        return 0.56;
      case "tablet":
        return 0.76;
      case "laptop":
        return 0.92;
      default:
        return 1.05;
    }
  }, [viewportTier, heroLayout?.pathMultiplier]);

  // 1. One-time progressive entrance animation on initial mount (strictly isolated from scroll & resize)
  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current || hasPlayedEntranceRef.current) return;
    hasPlayedEntranceRef.current = true;

    const ctx = gsap.context(() => {
      entranceCardsRef.current.forEach((el, idx) => {
        if (!el) return;
        const frame = HERO_SCATTER_FRAMES[idx];
        const ent = frame.entrance;

        if (isReducedMotion || window.scrollY > 120) {
          gsap.set(el, { opacity: 1, scale: 1, x: 0, y: 0, z: 0, rotationZ: 0 });
          return;
        }

        gsap.fromTo(
          el,
          {
            opacity: 0,
            scale: ent.scale,
            x: ent.x * pathMultiplier,
            y: ent.y * pathMultiplier,
            z: ent.z * pathMultiplier,
            rotationZ: ent.rotZ
          },
          {
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            z: 0,
            rotationZ: 0,
            duration: 0.58,
            delay: ent.delay,
            ease: "power2.out",
            clearProps: "transform"
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
    // Intentionally run once on mount so viewportTier/resize changes never replay intro
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Independent Scroll-Controlled 3D Dispersion & Reverse Restoration (strictly scoped to heroTrackRef)
  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    const triggerTarget = heroTrackRef?.current || containerRef.current.closest("#hero-section");
    if (!triggerTarget) return;

    const ctx = gsap.context(() => {
      if (isReducedMotion) {
        scrollLayersRef.current.forEach((layer) => {
          if (layer) gsap.set(layer, { clearProps: "all" });
        });
        return;
      }

      const scrubTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: triggerTarget,
          start: "top top",
          end: () => `+=${getHeroScrubDistance()}`,
          scrub: 0.85,
          invalidateOnRefresh: true
        }
      });

      // Normalize total timeline duration to 1.0 by adding an anchor tween
      scrubTimeline.to({}, { duration: 1 }, 0);

      HERO_SCATTER_FRAMES.forEach((frame, idx) => {
        const layer = scrollLayersRef.current[idx];
        if (!layer) return;
        const ret = frame.retract;

        scrubTimeline.fromTo(
          layer,
          {
            x: 0,
            y: 0,
            z: 0,
            rotationY: 0,
            rotationZ: 0,
            scale: 1,
            opacity: 1
          },
          {
            x: ret.x * pathMultiplier,
            y: ret.y * pathMultiplier,
            z: ret.z * pathMultiplier,
            rotationY: ret.rotY,
            rotationZ: ret.rotZ,
            scale: ret.scale,
            opacity: 0,
            duration: ret.duration,
            ease: "power1.inOut"
          },
          ret.startProgress
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [heroTrackRef, pathMultiplier, isReducedMotion]);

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
          heroLayout?.frames?.[idx] ||
          (viewportTier === "mobile"
            ? frame.mobile
            : viewportTier === "tablet"
            ? frame.tablet
            : viewportTier === "laptop"
            ? frame.laptop
            : frame.desktop);
        const shiftY = heroLayout?.centerShiftY || 0;

        return (
          /* Layer 1: Fixed CSS Anchor */
          <div
            key={frame.id}
            className="hero-scatter-card-anchor"
            style={{
              position: "absolute",
              left: "50%",
              top: `calc(50% + ${shiftY}px)`,
              marginLeft: `${geo.tx - geo.w / 2}px`,
              marginTop: `${geo.ty - geo.h / 2}px`,
              width: `${geo.w}px`,
              height: `${geo.h}px`,
              zIndex: frame.zIdx,
              transformStyle: "preserve-3d",
              pointerEvents: "none"
            }}
          >
            {/* Layer 2: Scroll-Driven 3D Retract/Restore Layer */}
            <div
              ref={(el) => (scrollLayersRef.current[idx] = el)}
              className="w-full h-full"
              style={{
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
                willChange: "transform, opacity"
              }}
            >
              {/* Layer 3: One-Time Sequential Entrance Card */}
              <div
                ref={(el) => (entranceCardsRef.current[idx] = el)}
                className="w-full h-full rounded-[4px] overflow-hidden"
                style={{
                  backgroundColor: "#E4E1D8",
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
                  decoding="sync"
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
