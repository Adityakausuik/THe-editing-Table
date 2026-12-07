import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import EditorialPaperGrain from "./EditorialPaperGrain.jsx";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Curated per-section background curve compositions calibrated strictly to ~20–30%
 * subtle atmospheric prominence along outer side edges and corners.
 * Boundary-crossing paths stay strictly vertical across each horizontal entry/exit
 * band and share exact X anchor coordinates + userSpaceOnUse horizontal gradients.
 */
const SECTION_COMPOSITIONS = {
  hero: {
    // Upper-left delicate sage arc + right curve exiting straight vertically at x = 1120
    primaryPath:
      "M1440,265 C1295,335 1170,455 1120,635 L1120,1040 L1440,1040 Z",
    secondaryPath:
      "M0,-140 L375,-140 C330,45 250,180 132,315 C68,388 28,445 0,490 Z",
    highlightPath:
      "M1440,175 C1325,245 1215,365 1175,520 C1150,618 1225,735 1440,805 Z",
    primaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    secondaryGrad: { x1: "0", y1: "450", x2: "440", y2: "450" },
    highlightGrad: { x1: "1440", y1: "450", x2: "1020", y2: "450" }
  },
  "global-reach": {
    // Enters strictly vertically at x = 1120 continuing Hero's right wave seamlessly; exits vertically bottom-left at x = 310
    primaryPath:
      "M1120,-140 L1120,90 C1155,215 1235,335 1355,445 C1395,482 1420,502 1440,515 L1440,-140 Z",
    secondaryPath:
      "M0,340 C118,415 225,525 288,675 L310,1040 L0,1040 Z",
    highlightPath:
      "M0,225 C120,320 210,435 235,575 C255,688 155,775 0,825 Z",
    primaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    secondaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    highlightGrad: { x1: "0", y1: "450", x2: "410", y2: "450" }
  },
  creators: {
    // Receives Global Reach vertically at top-left x = 310; frames outer wings; exits right at x = 1110
    primaryPath:
      "M0,-140 L310,-140 L310,75 C272,205 195,335 88,465 C45,518 18,552 0,575 Z",
    secondaryPath:
      "M1440,325 C1285,398 1170,518 1118,675 L1110,1040 L1440,1040 Z",
    highlightPath:
      "M0,85 C105,145 190,245 215,385 C235,495 135,605 0,685 Z",
    primaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    secondaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    highlightGrad: { x1: "0", y1: "450", x2: "410", y2: "450" }
  },
  colour: {
    // Receives Creators vertically at top-right x = 1110 leaving comparison 100% open; exits bottom-left x = 320
    primaryPath:
      "M1110,-140 L1110,80 C1155,205 1245,325 1365,432 C1400,464 1425,484 1440,498 L1440,-140 Z",
    secondaryPath:
      "M0,340 C122,422 232,535 295,685 L320,1040 L0,1040 Z",
    highlightPath:
      "M1440,425 C1325,495 1245,595 1218,718 C1198,808 1280,865 1440,895 Z",
    primaryGrad: { x1: "1440", y1: "450", x2: "980", y2: "450" },
    secondaryGrad: { x1: "0", y1: "450", x2: "460", y2: "450" },
    highlightGrad: { x1: "1440", y1: "450", x2: "1010", y2: "450" }
  },
  achievements: {
    // Receives Color Science vertically at top-left x = 320; gentle right-edge organic crest
    primaryPath:
      "M0,-140 L320,-140 L320,75 C282,200 198,332 92,465 C48,520 18,554 0,578 Z",
    secondaryPath:
      "M1440,295 C1300,372 1195,482 1142,638 C1105,745 1135,845 1255,905 C1330,942 1390,956 1440,965 Z",
    highlightPath:
      "M1440,435 C1325,505 1235,602 1195,725 C1168,810 1215,875 1335,915 L1440,945 Z",
    primaryGrad: { x1: "0", y1: "450", x2: "450", y2: "450" },
    secondaryGrad: { x1: "1440", y1: "450", x2: "960", y2: "450" },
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
  grainId = "connected-plaster-grain"
}) {
  const layerRootRef = useRef(null);
  const primaryLayerRef = useRef(null);
  const secondaryLayerRef = useRef(null);
  const highlightLayerRef = useRef(null);
  const uid = useId().replace(/:/g, "");

  const comp = SECTION_COMPOSITIONS[variant] || SECTION_COMPOSITIONS.hero;
  const isContact = variant === "contact";

  // Smooth, reversible scroll-linked motion scoped strictly to this background layer
  useEffect(() => {
    if (typeof window === "undefined" || !layerRootRef.current) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    const triggerEl = targetRef?.current || layerRootRef.current.parentElement;
    if (!triggerEl) return undefined;

    const ctx = gsap.context(() => {
      if (primaryLayerRef.current) {
        gsap.fromTo(
          primaryLayerRef.current,
          { yPercent: -1.4 },
          {
            yPercent: 1.4,
            ease: "none",
            scrollTrigger: {
              trigger: triggerEl,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.9,
              invalidateOnRefresh: true
            }
          }
        );
      }

      if (secondaryLayerRef.current) {
        gsap.fromTo(
          secondaryLayerRef.current,
          { yPercent: 1.4 },
          {
            yPercent: -1.4,
            ease: "none",
            scrollTrigger: {
              trigger: triggerEl,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.9,
              invalidateOnRefresh: true
            }
          }
        );
      }

      if (highlightLayerRef.current) {
        gsap.fromTo(
          highlightLayerRef.current,
          { yPercent: 1.8, opacity: 0.85 },
          {
            yPercent: -1.6,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: triggerEl,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.9,
              invalidateOnRefresh: true
            }
          }
        );
      }
    }, layerRootRef);

    return () => ctx.revert();
  }, [targetRef, variant]);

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
      <EditorialPaperGrain id={grainId} variant={isContact ? "dark" : "light"} />

      {/* Highlight Layer (Soft Light Green Wash along outer side edge) */}
      {!isContact && comp.highlightPath && (
        <div
          ref={highlightLayerRef}
          className="absolute inset-x-0 -inset-y-12 will-change-transform opacity-85 sm:opacity-100"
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
        className="absolute inset-x-0 -inset-y-12 will-change-transform opacity-85 sm:opacity-100"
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
                  <stop offset="0%" stopColor="#263D2D" stopOpacity="0.26" />
                  <stop offset="48%" stopColor="#3C6647" stopOpacity="0.17" />
                  <stop offset="84%" stopColor="#6D8C6D" stopOpacity="0.07" />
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
        className="absolute inset-x-0 -inset-y-12 will-change-transform opacity-85 sm:opacity-100"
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
                  <stop offset="0%" stopColor="#4D6B51" stopOpacity="0.24" />
                  <stop offset="52%" stopColor="#7A9677" stopOpacity="0.15" />
                  <stop offset="86%" stopColor="#B8CBB0" stopOpacity="0.06" />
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
