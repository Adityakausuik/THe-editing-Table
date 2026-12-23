import { useId } from "react";
import BrandLogo from "./BrandLogo.jsx";
import EditorialPaperGrain from "./EditorialPaperGrain.jsx";

/**
 * Full-viewport Loading Screen rendered while lazy-loaded route bundles resolve.
 * Preserves the original BrandLogo asset cleanly over a soft cream & light-green
 * limewash textured background with subtle light-green cinematic perimeter curves.
 */
export default function LoadingScreen({ className = "" }) {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, "");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading The Editing Table"
      data-testid="site-loading-screen"
      className={`relative min-h-svh min-h-dvh w-full overflow-hidden flex items-center justify-center bg-[#F7F4EC] px-6 py-12 sm:px-10 select-none ${className}`}
    >
      {/* 1. Soft Warm Cream Center Fading Gently Into Light Sage Perimeter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 74% 64% at 50% 50%, #F9F6EE 0%, #F5F1E6 56%, #E8F1E2 100%)"
        }}
      />

      {/* 2. Subtle Asymmetric Light-Green Cinematic Perimeter Sweeps (Zero Cusps or Intersections) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 overflow-hidden"
      >
        <svg
          className="h-full w-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id={`load-left-${uid}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="320"
              x2="430"
              y2="520"
            >
              <stop offset="0%" stopColor="#8DB682" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#B3CFA8" stopOpacity="0.16" />
              <stop offset="86%" stopColor="#D7E5CE" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#F7F4EC" stopOpacity="0" />
            </linearGradient>

            <linearGradient
              id={`load-right-${uid}`}
              gradientUnits="userSpaceOnUse"
              x1="1440"
              y1="580"
              x2="1010"
              y2="380"
            >
              <stop offset="0%" stopColor="#86B07B" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#B1CDA5" stopOpacity="0.16" />
              <stop offset="86%" stopColor="#D5E4CC" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#F7F4EC" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Left Continuous Diagonal S-Curve (drapes smoothly upper-left toward lower margin) */}
          <path
            d="M0,-80 L430,-80 C365,125 260,305 148,510 C75,645 32,795 16,980 L0,980 Z"
            fill={`url(#load-left-${uid})`}
          />

          {/* Right Continuous Diagonal S-Curve (counter-balances gracefully toward lower-right) */}
          <path
            d="M1440,-80 L1424,-80 C1408,105 1365,255 1292,390 C1180,595 1075,775 1010,980 L1440,980 Z"
            fill={`url(#load-right-${uid})`}
          />
        </svg>
      </div>

      {/* 3. Subtle Feathered Light-Green Corner Mist (Gentle CSS Drift, Pure Organic Glow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 overflow-hidden animate-loading-curves"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              "radial-gradient(50% 45% at 8% 15%, rgba(154, 194, 143, 0.22) 0%, transparent 74%), radial-gradient(46% 42% at 92% 16%, rgba(176, 209, 165, 0.20) 0%, transparent 74%), radial-gradient(46% 42% at 8% 86%, rgba(176, 209, 165, 0.20) 0%, transparent 74%), radial-gradient(52% 46% at 92% 85%, rgba(148, 189, 137, 0.24) 0%, transparent 74%)"
          }}
        />
      </div>

      {/* 4. Signature Subtle Matte Plaster / Limewash Grain Texture */}
      <EditorialPaperGrain id={`loading-screen-grain-${uid}`} variant="light" />

      {/* 5. Original Website Logo Only — Centrally Aligned with Generous Breathing Space */}
      <div className="relative z-10 flex items-center justify-center w-full max-w-2xl px-4 sm:px-8 animate-loading-logo">
        <BrandLogo
          imageClassName="!h-auto !w-[220px] sm:!w-[290px] md:!w-[350px] lg:!w-[410px] xl:!w-[440px] !max-w-[76vw] select-none pointer-events-none !transition-none"
        />
      </div>
    </div>
  );
}
