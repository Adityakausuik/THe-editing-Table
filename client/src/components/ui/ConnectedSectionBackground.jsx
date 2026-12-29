import { useEffect, useId, useRef, useState } from "react";
import EditorialPaperGrain from "./EditorialPaperGrain.jsx";

/**
 * Curated per-section background curve compositions calibrated strictly to ~20–30%
 * subtle atmospheric prominence along outer side edges and corners.
 * Boundary-crossing paths stay strictly vertical across each horizontal entry/exit
 * band and share exact X anchor coordinates + userSpaceOnUse horizontal gradients.
 */
const SECTION_COMPOSITIONS = {
  hero: {
    // Upper-left delicate sage arc + right curve arriving C1-vertically at x = 1120 (y = 660..1080)
    primaryPath:
      "M1440,250 C1285,320 1120,450 1120,660 L1120,1080 L1440,1080 Z",
    secondaryPath:
      "M0,-180 L375,-180 C330,45 250,180 132,315 C68,388 28,445 0,490 Z",
    highlightPath:
      "M1440,210 C1325,275 1220,385 1185,530 C1162,625 1230,720 1440,780 Z",
    primaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    secondaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    highlightGrad: { x1: "1440", y1: "450", x2: "1020", y2: "450" }
  },
  "global-reach": {
    // Enters C1-vertically from Hero at x = 1120; exits C1-vertically bottom-left at x = 310
    primaryPath:
      "M1120,-180 L1120,120 C1120,275 1235,415 1440,560 L1440,-180 Z",
    secondaryPath:
      "M0,340 C145,420 310,520 310,690 L310,1080 L0,1080 Z",
    highlightPath:
      "M0,255 C120,340 205,450 230,575 C248,668 155,745 0,790 Z",
    primaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    secondaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    highlightGrad: { x1: "0", y1: "450", x2: "410", y2: "450" }
  },
  "why-choose-us": {
    // One continuous flowing left wave connecting Global Reach (x = 310) down into Creators (x = 310) without overlap
    primaryPath:
      "M0,-180 L310,-180 L310,120 C310,275 185,365 185,450 C185,535 310,615 310,730 L310,1080 L0,1080 Z",
    secondaryPath:
      "M1440,220 C1310,295 1215,405 1200,525 C1188,625 1270,715 1440,770 Z",
    primaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    secondaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" }
  },
  creators: {
    // Receives Global Reach C1-vertically at top-left x = 310; exits C1-vertically bottom-right at x = 1110
    primaryPath:
      "M0,-180 L310,-180 L310,120 C310,280 190,445 0,600 Z",
    secondaryPath:
      "M1440,325 C1270,400 1110,515 1110,680 L1110,1080 L1440,1080 Z",
    highlightPath:
      "M0,180 C105,235 190,325 210,440 C226,535 135,630 0,700 Z",
    primaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    secondaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    highlightGrad: { x1: "0", y1: "450", x2: "410", y2: "450" }
  },
  colour: {
    // Receives Creators C1-vertically at top-right x = 1110; exits C1-vertically bottom-left at x = 320
    primaryPath:
      "M1110,-180 L1110,120 C1110,275 1235,415 1440,545 L1440,-180 Z",
    secondaryPath:
      "M0,340 C150,425 320,525 320,690 L320,1080 L0,1080 Z",
    highlightPath:
      "M1440,425 C1325,495 1245,585 1220,690 C1202,765 1280,805 1440,825 Z",
    primaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    secondaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    highlightGrad: { x1: "1440", y1: "450", x2: "1010", y2: "450" }
  },
  achievements: {
    // Receives Color Science C1-vertically at top-left x = 320; gentle right crest fading cleanly before Contact seam
    primaryPath:
      "M0,-180 L320,-180 L320,120 C320,280 195,445 0,595 Z",
    secondaryPath:
      "M1440,290 C1305,365 1200,470 1152,605 C1122,692 1170,765 1295,802 C1365,822 1410,826 1440,828 Z",
    highlightPath:
      "M1440,415 C1330,475 1245,555 1210,655 C1188,722 1235,775 1350,804 L1440,820 Z",
    primaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    secondaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    highlightGrad: { x1: "1440", y1: "450", x2: "1000", y2: "450" }
  },
  contact: {
    // Subtle dark-forest & muted-sage outer corner limewash arcs softly framing Contact video + CTA
    primaryPath:
      "M0,-140 L355,-140 C318,45 245,195 142,332 C76,420 28,480 0,525 Z",
    secondaryPath:
      "M1440,365 C1315,472 1215,602 1135,745 C1078,848 1038,935 1005,1040 L1440,1040 Z",
    primaryGrad: { x1: "0", y1: "450", x2: "470", y2: "450" },
    secondaryGrad: { x1: "1440", y1: "450", x2: "960", y2: "450" }
  }
};

export default function ConnectedSectionBackground({
  variant = "hero",
  targetRef = null,
  grainId = "connected-plaster-grain",
  showGrain = true,
  parallax = true
}) {
  const layerRootRef = useRef(null);
  const primaryLayerRef = useRef(null);
  const secondaryLayerRef = useRef(null);
  const highlightLayerRef = useRef(null);
  const uid = useId().replace(/:/g, "");

  const comp = SECTION_COMPOSITIONS[variant] || SECTION_COMPOSITIONS.hero;
  const isContact = variant === "contact";

  // Single consolidated reversible ScrollTrigger driving all parallax layers via translate3d
  useEffect(() => {
    if (!parallax || typeof window === "undefined" || !layerRootRef.current) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    const triggerEl = targetRef?.current || layerRootRef.current.parentElement;
    if (!triggerEl) return undefined;

    const applyParallax = (progress) => {
      const t = progress < 0 ? 0 : progress > 1 ? 1 : progress;
      const priY = -1.4 + 2.8 * t;
      const secY = 1.4 - 2.8 * t;
      if (primaryLayerRef.current) {
        primaryLayerRef.current.style.transform = `translate3d(0, ${priY.toFixed(3)}%, 0)`;
      }
      if (secondaryLayerRef.current) {
        secondaryLayerRef.current.style.transform = `translate3d(0, ${secY.toFixed(3)}%, 0)`;
      }
      if (highlightLayerRef.current) {
        const hlY = 1.8 - 3.4 * t;
        highlightLayerRef.current.style.transform = `translate3d(0, ${hlY.toFixed(3)}%, 0)`;
        highlightLayerRef.current.style.opacity = (0.85 + 0.15 * t).toFixed(3);
      }
    };

    let cancelled = false;
    let st;
    // Background parallax is non-critical; don't put GSAP on the hero's
    // initial rendering path.
    const start = () => {
      import("gsap").then(async ({ default: gsap }) => {
        const { ScrollTrigger } = await import("gsap/ScrollTrigger");
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        st = ScrollTrigger.create({
          trigger: triggerEl,
          start: "top bottom",
          end: "bottom top",
          invalidateOnRefresh: true,
          onRefresh: (self) => applyParallax(self.progress),
          onUpdate: (self) => applyParallax(self.progress)
        });
        applyParallax(st.progress);
      }).catch(() => {});
    };
    const onScroll = () => start();
    window.addEventListener("scroll", onScroll, { passive: true, once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("scroll", onScroll);
      st?.kill();
    };
  }, [parallax, targetRef, variant]);

  return (
    <div
      ref={layerRootRef}
      data-connected-bg={variant}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${
        isContact ? "z-[2]" : "z-0"
      }`}
    >
      {/* Shared Subtle Limewash / Rough Plaster Wall Texture */}
      {showGrain && <EditorialPaperGrain id={grainId} variant={isContact ? "dark" : "light"} />}

      {/* Highlight Layer (Soft Light Green Wash along outer side edge) */}
      {!isContact && comp.highlightPath && (
        <div
          ref={highlightLayerRef}
          className="absolute inset-x-0 -inset-y-12 opacity-85 sm:opacity-100"
        >
          <svg
            className="h-full w-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id={`hl-${uid}`}
                gradientUnits="userSpaceOnUse"
                x1={comp.highlightGrad.x1}
                y1={comp.highlightGrad.y1}
                x2={comp.highlightGrad.x2}
                y2={comp.highlightGrad.y2}
              >
                <stop offset="0%" stopColor="#9AB88C" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#BFD3B2" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#F7F4EC" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={comp.highlightPath} fill={`url(#hl-${uid})`} />
          </svg>
        </div>
      )}

      {/* Primary Edge Curve Layer (Subtle Deep Forest Green, ~22-26% outer perimeter prominence) */}
      <div
        ref={primaryLayerRef}
        className="absolute inset-x-0 -inset-y-12 opacity-85 sm:opacity-100"
      >
        <svg
          className="h-full w-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id={`pri-${uid}`}
              gradientUnits="userSpaceOnUse"
              x1={comp.primaryGrad.x1}
              y1={comp.primaryGrad.y1}
              x2={comp.primaryGrad.x2}
              y2={comp.primaryGrad.y2}
            >
              {isContact ? (
                <>
                  <stop offset="0%" stopColor="#467552" stopOpacity="0.26" />
                  <stop offset="60%" stopColor="#263D2D" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#101E10" stopOpacity="0" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#2C4933" stopOpacity="0.25" />
                  <stop offset="48%" stopColor="#45684E" stopOpacity="0.16" />
                  <stop offset="84%" stopColor="#7A9679" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#F7F4EC" stopOpacity="0" />
                </>
              )}
            </linearGradient>
          </defs>
          <path d={comp.primaryPath} fill={`url(#pri-${uid})`} />
        </svg>
      </div>

      {/* Secondary Edge Curve Layer (Muted Sage Green balancing opposite side margin) */}
      <div
        ref={secondaryLayerRef}
        className="absolute inset-x-0 -inset-y-12 opacity-85 sm:opacity-100"
      >
        <svg
          className="h-full w-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id={`sec-${uid}`}
              gradientUnits="userSpaceOnUse"
              x1={comp.secondaryGrad.x1}
              y1={comp.secondaryGrad.y1}
              x2={comp.secondaryGrad.x2}
              y2={comp.secondaryGrad.y2}
            >
              {isContact ? (
                <>
                  <stop offset="0%" stopColor="#8FA887" stopOpacity="0.22" />
                  <stop offset="62%" stopColor="#4E6B52" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#101E10" stopOpacity="0" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#2C4933" stopOpacity="0.25" />
                  <stop offset="48%" stopColor="#45684E" stopOpacity="0.16" />
                  <stop offset="84%" stopColor="#7A9679" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#F7F4EC" stopOpacity="0" />
                </>
              )}
            </linearGradient>
          </defs>
          <path d={comp.secondaryPath} fill={`url(#sec-${uid})`} />
        </svg>
      </div>

      {/* Soft Feathered Top Transition Merging Achievements Warm Cream Seamlessly Into Dark Contact Video */}
      {isContact && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28 sm:h-36 z-[3]"
          style={{
            background:
              "linear-gradient(to bottom, #F7F4EC 0%, rgba(247, 244, 236, 0.52) 32%, rgba(247, 244, 236, 0.14) 64%, rgba(16, 30, 16, 0) 100%)"
          }}
        />
      )}
    </div>
  );
}

const SUBPAGE_LOOP_VARIANTS = ["why-choose-us", "creators", "colour"];

function getPageTileVariant(idx, bandCount) {
  if (idx === 0) return "hero";
  if (idx === 1) return "global-reach";
  if (bandCount >= 5 && idx === bandCount - 1 && (idx - 2) % 3 === 0) {
    return "achievements";
  }
  return SUBPAGE_LOOP_VARIANTS[(idx - 2) % SUBPAGE_LOOP_VARIANTS.length];
}

/**
 * Reuses ConnectedSectionBackground tiles + shared EditorialPaperGrain across
 * full-height public subpages without stretching SVG aspect ratios or duplicating
 * heavy turbulence filters.
 */
export function ConnectedPageBackground({ containerRef }) {
  const [layoutMetrics, setLayoutMetrics] = useState({
    bandCount: 2,
    bandHeight: 840
  });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const measure = () => {
      const bandHeight = Math.min(1080, Math.max(680, document.documentElement.clientHeight || window.innerHeight || 800));
      const pageHeight = containerRef?.current?.scrollHeight || bandHeight;
      const bandCount = Math.max(1, Math.min(24, Math.ceil(pageHeight / bandHeight)));
      setLayoutMetrics((prev) =>
        prev.bandCount === bandCount && prev.bandHeight === bandHeight
          ? prev
          : { bandCount, bandHeight }
      );
    };

    measure();

    const observer =
      typeof window.ResizeObserver !== "undefined" && containerRef?.current
        ? new window.ResizeObserver(() => measure())
        : null;

    if (observer && containerRef?.current) {
      observer.observe(containerRef.current);
    }
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [containerRef]);

  return (
    <div
      aria-hidden="true"
      data-testid="connected-page-background"
      style={{ clipPath: "inset(0)" }}
      className="pointer-events-none absolute inset-0 z-0 overflow-x-clip bg-[#F7F4EC] select-none"
    >
      {/* Stacked C1-continuous 1440x900 SVG curve bands matching landing page scale & opacity */}
      <div className="absolute inset-x-0 top-0 bottom-0 overflow-hidden">
        {Array.from({ length: layoutMetrics.bandCount }).map((_, idx) => {
          const variant = getPageTileVariant(idx, layoutMetrics.bandCount);
          return (
            <div
              key={`page-bg-band-${idx}-${variant}`}
              style={{ height: `${layoutMetrics.bandHeight}px` }}
              className="relative w-full overflow-hidden"
            >
              <ConnectedSectionBackground
                variant={variant}
                showGrain={false}
                parallax={false}
                grainId={`page-plaster-grain-${idx}`}
              />
            </div>
          );
        })}
      </div>

      {/* Single sticky plaster/limewash grain texture anchored cleanly across viewport height */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <EditorialPaperGrain id="connected-page-plaster-grain" variant="light" />
      </div>
    </div>
  );
}
