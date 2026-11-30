/* global BroadcastChannel, clearInterval, clearTimeout, setInterval */
import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";

import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import HeroSectionVideo from "./HeroSectionVideo.jsx";
const Interactive3DGlobe = lazy(() => import("./Interactive3DGlobe.jsx"));
import { GLOBAL_LOCATIONS, GLOBAL_REACH_CONFIG } from "../../data/globalLocations.js";

import heroWallTexture from "../../assets/hero-wall-texture.webp";
import heroPhoto01 from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import heroPhoto02 from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import heroPhoto03 from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import heroPhoto04 from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import heroPhoto05 from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import heroPhoto06 from "../../assets/hero-collage/hero-06-mist-silhouette.webp";

gsap.registerPlugin(ScrollTrigger);

/**
 * Clean Flag SVG / Image Renderer matching reference design
 */
function CountryFlag({ code, country }) {
  const normalized = (code || "").toLowerCase();

  if (normalized === "ch") {
    return (
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <rect width="32" height="32" fill="#D52B1E" />
        <rect x="13" y="6" width="6" height="20" fill="#FFFFFF" rx="0.5" />
        <rect x="6" y="13" width="20" height="6" fill="#FFFFFF" rx="0.5" />
      </svg>
    );
  }

  if (normalized === "ca") {
    return (
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <rect width="32" height="32" fill="#D80027" />
        <rect x="8" width="16" height="32" fill="#F0F0F0" />
        <path
          d="M16 8l1.5 3.5 2.5-.8-1 3.3 2.5 1-1.8 1.8.8 3.2-3-.8-1.5 4-1.5-4-3 .8.8-3.2-1.8-1.8 2.5-1-1-3.3 2.5.8L16 8z"
          fill="#D80027"
        />
      </svg>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w80/${normalized}.png`}
      srcSet={`https://flagcdn.com/w160/${normalized}.png 2x`}
      alt={`${country} flag`}
      loading="lazy"
      className="h-full w-full object-cover"
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
    />
  );
}

/**
 * 6 Hero Photographs with exact Stage 1 Reference coordinates
 * and Stage 3 Globe Orbit coordinates.
 */
const SCATTER_PHOTOS = [
  {
    id: "photo-meadow",
    src: heroPhoto01,
    alt: "Bride and groom standing together in golden meadow",
    hero: {
      desktop: { w: 168, h: 108, tx: -290, ty: 40 },
      laptop: { w: 140, h: 90, tx: -240, ty: 33 },
      tablet: { w: 105, h: 67, tx: -180, ty: 25 },
      mobile: { w: 70, h: 45, tx: -122, ty: 17 }
    },
    orbit: {
      isOrbital: true,
      baseAngleDeg: 215, // Upper-Left Orbit
      orbitScale: 0.95,
      desktop: { w: 155, h: 105 },
      laptop: { w: 130, h: 88 },
      tablet: { w: 98, h: 66 },
      mobile: { w: 68, h: 46 }
    },
    entrance: { x: -55, y: 0, scale: 0.90, delay: 1.15 },
    curveControl: { dx: -70, dy: -50 }
  },
  {
    id: "photo-jutti",
    src: heroPhoto02,
    alt: "Bride holding decorated wedding shoe with radiant smile",
    hero: {
      desktop: { w: 220, h: 135, tx: -130, ty: 125 },
      laptop: { w: 183, h: 112, tx: -108, ty: 104 },
      tablet: { w: 136, h: 84, tx: -80, ty: 78 },
      mobile: { w: 92, h: 57, tx: -55, ty: 52 }
    },
    orbit: {
      isOrbital: true,
      baseAngleDeg: 145, // Lower-Left Orbit
      orbitScale: 0.95,
      desktop: { w: 165, h: 115 },
      laptop: { w: 138, h: 96 },
      tablet: { w: 104, h: 72 },
      mobile: { w: 72, h: 50 }
    },
    entrance: { x: -35, y: 45, scale: 0.90, delay: 1.35 },
    curveControl: { dx: -90, dy: 60 }
  },
  {
    id: "photo-silhouette",
    src: heroPhoto06,
    alt: "Romantic wedding couple silhouette beside serene water",
    hero: {
      desktop: { w: 80, h: 80, tx: -410, ty: 175 },
      laptop: { w: 66, h: 66, tx: -340, ty: 145 },
      tablet: { w: 50, h: 50, tx: -254, ty: 108 },
      mobile: { w: 34, h: 34, tx: -172, ty: 74 }
    },
    orbit: { isOrbital: false },
    entrance: { x: -45, y: 35, scale: 0.85, delay: 1.55 },
    exitVector: { x: -80, y: 60 }
  },
  {
    id: "photo-celebration-cream",
    src: heroPhoto05,
    alt: "Bridesmaids joyful traditional wedding celebration",
    hero: {
      desktop: { w: 180, h: 165, tx: 195, ty: 120 },
      laptop: { w: 150, h: 137, tx: 162, ty: 100 },
      tablet: { w: 112, h: 102, tx: 121, ty: 74 },
      mobile: { w: 76, h: 69, tx: 82, ty: 50 }
    },
    orbit: {
      isOrbital: true,
      baseAngleDeg: 35, // Lower-Right Orbit
      orbitScale: 0.95,
      desktop: { w: 160, h: 120 },
      laptop: { w: 134, h: 100 },
      tablet: { w: 100, h: 75 },
      mobile: { w: 70, h: 52 }
    },
    entrance: { x: 35, y: 45, scale: 0.90, delay: 1.75 },
    curveControl: { dx: 80, dy: 60 }
  },
  {
    id: "photo-bridesmaids",
    src: heroPhoto03,
    alt: "Smiling bridesmaids candid moment",
    hero: {
      desktop: { w: 115, h: 82, tx: 300, ty: -95 },
      laptop: { w: 96, h: 68, tx: 250, ty: -79 },
      tablet: { w: 71, h: 51, tx: 186, ty: -59 },
      mobile: { w: 48, h: 34, tx: 126, ty: -40 }
    },
    orbit: { isOrbital: false },
    entrance: { x: 45, y: -30, scale: 0.88, delay: 1.95 },
    exitVector: { x: 70, y: -50 }
  },
  {
    id: "photo-gold-silk",
    src: heroPhoto04,
    alt: "Warm editorial portrait in festive golden attire",
    hero: {
      desktop: { w: 52, h: 42, tx: 410, ty: -170 },
      laptop: { w: 43, h: 35, tx: 340, ty: -141 },
      tablet: { w: 32, h: 26, tx: 254, ty: -105 },
      mobile: { w: 22, h: 18, tx: 172, ty: -71 }
    },
    orbit: {
      isOrbital: true,
      baseAngleDeg: 325, // Upper-Right Orbit
      orbitScale: 0.95,
      desktop: { w: 145, h: 100 },
      laptop: { w: 122, h: 84 },
      tablet: { w: 92, h: 63 },
      mobile: { w: 65, h: 44 }
    },
    entrance: { x: 35, y: -30, scale: 0.80, delay: 2.15 },
    curveControl: { dx: 80, dy: -60 }
  }
];

/**
 * Radiating Country Flags configured around the globe (Matching Image 1 Reference)
 */
const RADIATING_FLAG_CONFIGS = [
  { id: "flag-ca", country: "Canada", code: "ca", city: "Toronto", angleDeg: 185, radiusFactor: 1.18 },
  { id: "flag-us", country: "USA", code: "us", city: "New York", angleDeg: 158, radiusFactor: 1.18 },
  { id: "flag-gb", country: "UK", code: "gb", city: "London", angleDeg: 248, radiusFactor: 1.18 },
  { id: "flag-ch", country: "Switzerland", code: "ch", city: "Zurich", angleDeg: 292, radiusFactor: 1.18 },
  { id: "flag-ae", country: "UAE", code: "ae", city: "Dubai", angleDeg: 342, radiusFactor: 1.18 },
  { id: "flag-in", country: "India", code: "in", city: "Chandigarh", angleDeg: 22, radiusFactor: 1.18 }
];

export default function HeroGlobalExperience() {
  const experienceTrackRef = useRef(null);
  const stickyStageRef = useRef(null);

  // Hero headline slots & video
  const heroTopSlotRef = useRef(null);
  const heroBottomSlotRef = useRef(null);
  const heroTextTopRef = useRef(null);
  const heroTextBottomRef = useRef(null);
  const heroVideoRef = useRef(null);

  // Photo refs
  const photoCardRefs = useRef([]);

  // Global elements refs
  const globeContainerRef = useRef(null);
  const globalHeaderRef = useRef(null);
  const flagsContainerRef = useRef(null);
  const bottomHubsRef = useRef(null);

  // Viewport tier
  const [viewportTier, setViewportTier] = useState("desktop");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const pauseTimerRef = useRef(null);

  // CMS data states
  const [cmsConfig, setCmsConfig] = useState(null);
  const [collaborations, setCollaborations] = useState([]);

  // Responsive Tier update
  useEffect(() => {
    const updateTier = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const next = w < 640 ? "mobile" : w < 1024 ? "tablet" : w < 1360 || h < 800 ? "laptop" : "desktop";
      setViewportTier((prev) => (prev === next ? prev : next));
    };
    updateTier();
    window.addEventListener("resize", updateTier, { passive: true });
    return () => window.removeEventListener("resize", updateTier);
  }, []);

  // Fetch CMS data & subscribe
  const loadCmsData = useCallback(async () => {
    try {
      const [reachRes, collabRes] = await Promise.allSettled([
        apiFetch("/api/v1/cms/collaborations/global-reach"),
        apiFetch("/api/v1/cms/collaborations")
      ]);

      if (reachRes.status === "fulfilled" && reachRes.value?.data) {
        setCmsConfig(reachRes.value.data);
      }

      if (collabRes.status === "fulfilled" && Array.isArray(collabRes.value?.data)) {
        const realPublished = collabRes.value.data.filter((item) => {
          const isReal = Boolean(item._id || item.id);
          const isPublished = item.published !== false && item.active !== false;
          return isReal && isPublished;
        });
        setCollaborations(realPublished);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadCmsData();

    const unsub = typeof subscribeToCmsChanges === "function"
      ? subscribeToCmsChanges((entity) => {
          if (["globalReach", "collaborations", "BrandCollaboration"].includes(entity)) {
            loadCmsData();
          }
        })
      : null;

    let channel;
    if (typeof BroadcastChannel === "function") {
      try {
        channel = new BroadcastChannel("editing-table-cms");
        channel.onmessage = (e) => {
          if (["globalReach", "collaborations"].includes(e.data?.key)) {
            loadCmsData();
          }
        };
      } catch {
        // ignore
      }
    }

    return () => {
      if (typeof unsub === "function") unsub();
      if (channel) {
        try {
          channel.close();
        } catch {
          // ignore
        }
      }
    };
  }, [loadCmsData]);

  // Locations derived from CMS or fallback
  const allLocations = useMemo(() => {
    const raw = Array.isArray(cmsConfig?.locations) && cmsConfig.locations.length > 0
      ? cmsConfig.locations
      : GLOBAL_LOCATIONS;
    return raw.filter((l) => l.active !== false);
  }, [cmsConfig?.locations]);

  const cardLocations = useMemo(() => {
    const featured = allLocations.filter((l) => l.featured);
    const chosen = featured.length >= 4 ? featured.slice(0, 4) : allLocations.slice(0, 4);
    return chosen.length > 0 ? chosen : GLOBAL_LOCATIONS.slice(0, 4);
  }, [allLocations]);

  const activeLocation = cardLocations[selectedIndex % cardLocations.length] || cardLocations[0];

  // Auto rotation of locations when not paused
  useEffect(() => {
    if (isPaused || cardLocations.length === 0) return;
    const interval = setInterval(() => {
      setSelectedIndex((prev) => (prev + 1) % cardLocations.length);
    }, GLOBAL_REACH_CONFIG.rotationIntervalMs);
    return () => clearInterval(interval);
  }, [isPaused, cardLocations.length]);

  const handleSelectLocation = (idx) => {
    setSelectedIndex(idx);
    setIsPaused(true);
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      setIsPaused(false);
    }, GLOBAL_REACH_CONFIG.userPauseDurationMs);
  };

  // Dimensions & Radius for Globe & Orbit per viewport tier
  const { globeDim, orbitRx, orbitRy } = useMemo(() => {
    switch (viewportTier) {
      case "mobile":
        return { globeDim: 230, orbitRx: 180, orbitRy: 170 };
      case "tablet":
        return { globeDim: 310, orbitRx: 330, orbitRy: 230 };
      case "laptop":
        return { globeDim: 380, orbitRx: 400, orbitRy: 280 };
      default:
        return { globeDim: 420, orbitRx: 450, orbitRy: 310 };
    }
  }, [viewportTier]);

  // Find partner companies for active location
  const activeLocationCompanies = useMemo(() => {
    if (!activeLocation) return [];
    const tCity = (activeLocation.city || "").toLowerCase().trim();
    const tCountry = (activeLocation.country || "").toLowerCase().trim();
    return collaborations.filter((c) => {
      const cCity = (c.city || "").toLowerCase().trim();
      const cCountry = (c.country || "").toLowerCase().trim();
      return (cCity && tCity && cCity === tCity) || (cCountry && tCountry && cCountry === tCountry);
    });
  }, [activeLocation, collaborations]);

  // Master GSAP ScrollTrigger Coordination
  useEffect(() => {
    if (typeof window === "undefined" || !experienceTrackRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Initial Page Load Animation for Hero
      // Headline appears first on clean canvas
      gsap.fromTo(
        heroTextTopRef.current,
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 0.75, delay: 0.1, ease: "power2.out" }
      );
      gsap.fromTo(
        heroTextBottomRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.75, delay: 0.22, ease: "power2.out" }
      );

      // Center Video enters smoothly after text
      gsap.fromTo(
        heroVideoRef.current,
        { opacity: 0, scale: 0.92 },
        { opacity: 1, scale: 1, duration: 0.8, delay: 0.35, ease: "power2.out" }
      );

      // 6 Photos staggered entrance into initial Hero resting layout
      SCATTER_PHOTOS.forEach((photo, idx) => {
        const el = photoCardRefs.current[idx];
        if (!el) return;
        const ent = photo.entrance;
        gsap.fromTo(
          el,
          { opacity: 0, scale: ent.scale, x: ent.x, y: ent.y },
          { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.75, delay: ent.delay, ease: "power2.out" }
        );
      });

      // 2. Master Coordinated Scroll scrubbing timeline
      const masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: experienceTrackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.0,
          invalidateOnRefresh: true
        }
      });

      // ----------------------------------------------------
      // PHASE A: Transition from Hero to Global Reach (0.12 -> 0.40)
      // ----------------------------------------------------
      masterTl.to(
        [heroTopSlotRef.current, heroBottomSlotRef.current],
        { opacity: 0, y: -45, ease: "power1.inOut" },
        0.14
      );

      masterTl.to(
        heroVideoRef.current,
        { opacity: 0, scale: 0.86, ease: "power1.inOut" },
        0.18
      );

      // Secondary photos (indices 2 & 4) fade out along exit vectors
      const secIdxs = [2, 4];
      secIdxs.forEach((idx) => {
        const el = photoCardRefs.current[idx];
        const photo = SCATTER_PHOTOS[idx];
        if (!el || !photo.exitVector) return;
        masterTl.to(
          el,
          {
            x: photo.exitVector.x,
            y: photo.exitVector.y,
            opacity: 0,
            scale: 0.75,
            ease: "power1.inOut"
          },
          0.16
        );
      });

      // ----------------------------------------------------
      // PHASE B: 3D Globe Reveal & Global Header (0.24 -> 0.48)
      // ----------------------------------------------------
      if (globeContainerRef.current) {
        masterTl.fromTo(
          globeContainerRef.current,
          { opacity: 0, scale: 0.65 },
          { opacity: 1, scale: 1.0, ease: "power2.out" },
          0.26
        );
      }

      if (globalHeaderRef.current) {
        masterTl.fromTo(
          globalHeaderRef.current,
          { opacity: 0, y: -25 },
          { opacity: 1, y: 0, ease: "power2.out" },
          0.30
        );
      }

      if (flagsContainerRef.current) {
        masterTl.fromTo(
          flagsContainerRef.current,
          { opacity: 0, scale: 0.75 },
          { opacity: 1, scale: 1.0, ease: "power2.out" },
          0.34
        );
      }

      if (bottomHubsRef.current) {
        masterTl.fromTo(
          bottomHubsRef.current,
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, ease: "power2.out" },
          0.38
        );
      }

      // ----------------------------------------------------
      // PHASE C: Selected Hero Photos transition into ORBIT (0.20 -> 0.50)
      // and actively ORBIT the globe (0.50 -> 0.80)
      // ----------------------------------------------------
      const orbitalIndices = [0, 1, 3, 5];
      orbitalIndices.forEach((photoIdx) => {
        const el = photoCardRefs.current[photoIdx];
        const photo = SCATTER_PHOTOS[photoIdx];
        if (!el || !photo.orbit.isOrbital) return;

        const baseAngleRad = (photo.orbit.baseAngleDeg * Math.PI) / 180;
        const geoHero = photo.hero[viewportTier] || photo.hero.desktop;
        const targetOrbitX = Math.cos(baseAngleRad) * orbitRx;
        const targetOrbitY = Math.sin(baseAngleRad) * orbitRy;

        const deltaX = targetOrbitX - geoHero.tx;
        const deltaY = targetOrbitY - geoHero.ty;

        // Step 1: Swoop outward into orbit entry position along curved path
        masterTl.to(
          el,
          {
            x: deltaX + (photo.curveControl?.dx || 0),
            y: deltaY + (photo.curveControl?.dy || 0),
            scale: photo.orbit.orbitScale,
            ease: "power2.inOut"
          },
          0.20
        );

        masterTl.to(
          el,
          {
            x: deltaX,
            y: deltaY,
            ease: "power1.out"
          },
          0.38
        );

        // Step 2: Smooth scrubbed ORBIT around the globe from 0.48 to 0.80!
        const orbitSweepRad = 0.85; // ~50 degrees orbit sweep
        const finalOrbitX = Math.cos(baseAngleRad + orbitSweepRad) * orbitRx;
        const finalOrbitY = Math.sin(baseAngleRad + orbitSweepRad) * orbitRy;

        masterTl.to(
          el,
          {
            x: finalOrbitX - geoHero.tx,
            y: finalOrbitY - geoHero.ty,
            ease: "none"
          },
          0.48
        );
      });

      // ----------------------------------------------------
      // PHASE D: Smooth Exit to next section (0.82 -> 1.00)
      // ----------------------------------------------------
      masterTl.to(
        [
          globeContainerRef.current,
          globalHeaderRef.current,
          flagsContainerRef.current,
          bottomHubsRef.current,
          ...photoCardRefs.current
        ].filter(Boolean),
        {
          opacity: 0,
          scale: 0.92,
          y: -40,
          ease: "power1.in"
        },
        0.84
      );
    }, experienceTrackRef);

    return () => ctx.revert();
  }, [viewportTier, orbitRx, orbitRy]);

  return (
    <div
      ref={experienceTrackRef}
      id="hero-global-experience"
      className="relative w-full"
      style={{
        minHeight: "330svh",
        backgroundColor: "#eae9e5",
        color: "#18221a",
        fontFamily: "'Manrope', system-ui, sans-serif"
      }}
    >
      {/* Anchor for nav links to #global-reach */}
      <div id="global-reach" className="absolute top-[38%] left-0 w-full h-[1px] pointer-events-none" />

      {/* Sticky Viewport Stage (100svh pinned) */}
      <div
        ref={stickyStageRef}
        className="sticky top-0 h-[100svh] min-h-[580px] w-full overflow-hidden flex items-center justify-center select-none"
      >
        {/* Background Layer: Authentic Light-Grey Raised Plaster Wall Texture */}
        <div
          className="absolute inset-0 z-0 bg-cover bg-center pointer-events-none"
          style={{
            backgroundImage: `url(${heroWallTexture})`,
            opacity: 0.92
          }}
        />
        <div
          className="absolute inset-0 z-1 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 90% 80% at 50% 40%, rgba(255,255,255,0.45) 0%, rgba(240,239,235,0.2) 60%, rgba(215,214,208,0.38) 100%)"
          }}
        />

        {/* =========================================================================
            LAYER A: HERO SECTION (Headline & Center Video)
           ========================================================================= */}
        {/* Top Headline Slot: "You Shoot" */}
        <div
          ref={heroTopSlotRef}
          className="absolute left-0 right-0 w-full flex justify-center pointer-events-none z-10"
          style={{
            top: "50%",
            transform: `translateY(calc(-50% - ${
              viewportTier === "mobile" ? "105px" : viewportTier === "tablet" ? "145px" : "185px"
            }))`
          }}
        >
          <div
            ref={heroTextTopRef}
            className="w-full text-center"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: viewportTier === "mobile" ? "clamp(2.7rem, 14vw, 4.4rem)" : "clamp(3.8rem, 11.5vw, 11rem)",
              lineHeight: 0.92,
              letterSpacing: "-0.015em",
              color: "#18221a",
              textShadow: "0 2px 14px rgba(0,0,0,0.06)"
            }}
          >
            You Shoot
          </div>
        </div>

        {/* Bottom Headline Slot: "We Edit" */}
        <div
          ref={heroBottomSlotRef}
          className="absolute left-0 right-0 w-full flex justify-center pointer-events-none z-10"
          style={{
            top: "50%",
            transform: `translateY(calc(-50% + ${
              viewportTier === "mobile" ? "100px" : viewportTier === "tablet" ? "140px" : "180px"
            }))`
          }}
        >
          <div
            ref={heroTextBottomRef}
            className="w-full text-center"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: viewportTier === "mobile" ? "clamp(2.7rem, 14vw, 4.4rem)" : "clamp(3.8rem, 11.5vw, 11rem)",
              lineHeight: 0.92,
              letterSpacing: "-0.015em",
              color: "#18221a",
              textShadow: "0 2px 14px rgba(0,0,0,0.06)"
            }}
          >
            We Edit
          </div>
        </div>

        {/* Center Hero Video Frame */}
        <div
          ref={heroVideoRef}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-auto"
          style={{
            width: viewportTier === "mobile" ? "clamp(210px, 58vw, 280px)" : "clamp(280px, 33.4vw, 500px)",
            aspectRatio: "16/9",
            borderRadius: "4px",
            overflow: "hidden",
            boxShadow: "0 22px 52px -10px rgba(18,28,19,0.38), 0 8px 22px rgba(18,28,19,0.2)",
            backgroundColor: "#18241A"
          }}
        >
          <HeroSectionVideo overlayOpacity={0.05} />
        </div>

        {/* =========================================================================
            LAYER B: 3D EARTH GLOBE & GLOBAL REACH ELEMENTS
           ========================================================================= */}
        {/* Global Reach Centered Heading (Image 2 Match) */}
        <div
          ref={globalHeaderRef}
          className="absolute top-[8%] sm:top-[9%] lg:top-[10%] left-0 right-0 z-30 flex items-center justify-center gap-3 sm:gap-6 max-w-4xl mx-auto px-4 pointer-events-none opacity-0"
        >
          <span className="h-[1px] w-8 sm:w-16 md:w-20 bg-[#2C3E27]/40 shrink-0" aria-hidden="true" />
          <h2 className="flex flex-wrap items-baseline justify-center gap-x-2 text-center">
            <span className="font-heading text-xl sm:text-2xl md:text-3xl lg:text-[2.2rem] font-normal tracking-tight text-[#1D2B1F] leading-tight">
              Global Reach &amp;
            </span>
            <span
              className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.9rem] font-normal text-[#1D2B1F] leading-none"
              style={{ fontFamily: "'Alex Brush', 'Lavishly Yours', cursive" }}
            >
              Collaborations
            </span>
          </h2>
          <span className="h-[1px] w-8 sm:w-16 md:w-20 bg-[#2C3E27]/40 shrink-0" aria-hidden="true" />
        </div>

        {/* 3D Realistic Earth Globe (Dead Center) */}
        <div
          ref={globeContainerRef}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-25 flex items-center justify-center opacity-0"
          style={{
            width: `${globeDim}px`,
            height: `${globeDim}px`,
            pointerEvents: "auto"
          }}
        >
          <Suspense
            fallback={
              <div className="h-full w-full flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-[#CBD6C5] border-t-[#263D2D] animate-spin" />
              </div>
            }
          >
            <Interactive3DGlobe
              activeLocation={activeLocation}
              locations={allLocations}
              collaborations={collaborations}
              onSelectLocation={setSelectedIndex}
              onUserInteractionChange={(interacting) => {
                if (interacting) {
                  setIsPaused(true);
                  if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
                } else {
                  if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
                  pauseTimerRef.current = setTimeout(() => {
                    setIsPaused(false);
                  }, GLOBAL_REACH_CONFIG.userPauseDurationMs);
                }
              }}
            />
          </Suspense>

          {/* Active Location & Company Detail Badge */}
          {activeLocation && (
            <div
              className="absolute -bottom-7 left-1/2 -translate-x-1/2 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D5CEC0] rounded-full px-3.5 py-1 shadow-md flex items-center gap-2 pointer-events-auto transition-all duration-300"
            >
              <span className="relative flex h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-[#C8C0AF]">
                <CountryFlag code={activeLocation.countryCode} country={activeLocation.country} />
              </span>
              <span className="font-heading text-xs font-semibold text-[#1E2E22]">
                {activeLocation.city}, {activeLocation.country}
              </span>
              {activeLocationCompanies.length > 0 && (
                <span className="text-[10px] bg-[#E2EDE0] text-[#30502D] font-medium px-2 py-0.5 rounded-full">
                  {activeLocationCompanies.length} {activeLocationCompanies.length === 1 ? "Partner" : "Partners"}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Radiating Country Flags Around Globe (Matching Image 1 Reference) */}
        <div
          ref={flagsContainerRef}
          className="absolute inset-0 z-35 pointer-events-none flex items-center justify-center opacity-0"
        >
          {RADIATING_FLAG_CONFIGS.map((flag) => {
            const rad = (flag.angleDeg * Math.PI) / 180;
            const flagRadius = (globeDim / 2) * flag.radiusFactor;
            const fx = Math.cos(rad) * flagRadius;
            const fy = Math.sin(rad) * flagRadius;
            const isSelected = activeLocation?.countryCode?.toLowerCase() === flag.code.toLowerCase();

            return (
              <div
                key={flag.id}
                onClick={() => {
                  const matchIdx = cardLocations.findIndex(
                    (l) => l.countryCode?.toLowerCase() === flag.code.toLowerCase()
                  );
                  if (matchIdx !== -1) handleSelectLocation(matchIdx);
                }}
                className={`absolute cursor-pointer pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-300 border ${
                  isSelected
                    ? "bg-[#DDE9D9] border-[#44663B] shadow-[0_4px_14px_rgba(40,65,35,0.22)] scale-110 z-40"
                    : "bg-[#F7F4EE]/90 border-[#D8D0BF] hover:bg-white hover:border-[#6C8862] hover:scale-105 shadow-xs z-30"
                }`}
                style={{
                  left: "50%",
                  top: "50%",
                  transform: `translate(calc(-50% + ${fx}px), calc(-50% + ${fy}px))`
                }}
              >
                <span className="relative flex h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-[#C5BCAB]">
                  <CountryFlag code={flag.code} country={flag.country} />
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#1C2C1F] tracking-tight">
                  {flag.country}
                </span>
              </div>
            );
          })}
        </div>

        {/* Bottom Hubs & Locations Strip (Matching Reference Mockup) */}
        <div
          ref={bottomHubsRef}
          className="absolute bottom-3 sm:bottom-4 lg:bottom-6 left-0 right-0 z-35 w-full max-w-4xl mx-auto px-4 pointer-events-auto opacity-0"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 w-full">
            {cardLocations.map((loc, idx) => {
              const isSelected = idx === selectedIndex % cardLocations.length;
              return (
                <button
                  key={loc.id || `${loc.country}-${idx}`}
                  type="button"
                  onClick={() => handleSelectLocation(idx)}
                  className={`flex items-center justify-between rounded-full px-3 py-1.5 sm:py-2 transition-all duration-200 text-left border ${
                    isSelected
                      ? "bg-[#D6E2D1] border-[#4F6C47] shadow-[0_3px_12px_rgba(40,65,35,0.14)] scale-[1.02]"
                      : "bg-[#F7F4EC]/90 border-[#DCD4C2] hover:bg-white hover:border-[#839F77] shadow-2xs"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="relative flex h-4 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-[#C8C0AF]">
                      <CountryFlag code={loc.countryCode} country={loc.country} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-heading text-[11px] sm:text-xs font-semibold text-[#1E2E22] truncate">
                        {loc.country}
                      </p>
                      <p className="text-[9px] uppercase tracking-wider text-[#4E6347] truncate">
                        {loc.city}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`h-3 w-3 shrink-0 transition-transform ${
                      isSelected ? "text-[#1E2E22] translate-x-0.5" : "text-[#788870]"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            LAYER C: CONTINUOUS EDITORIAL PHOTOGRAPHS (Hero Collage -> Globe Orbit)
           ========================================================================= */}
        {SCATTER_PHOTOS.map((photo, idx) => {
          const geoHero = photo.hero[viewportTier] || photo.hero.desktop;

          return (
            <div
              key={photo.id}
              ref={(el) => (photoCardRefs.current[idx] = el)}
              className="absolute left-1/2 top-1/2 pointer-events-none rounded-[4px] overflow-hidden"
              style={{
                width: `${geoHero.w}px`,
                height: `${geoHero.h}px`,
                marginLeft: `${geoHero.tx - geoHero.w / 2}px`,
                marginTop: `${geoHero.ty - geoHero.h / 2}px`,
                zIndex: photo.orbit.isOrbital ? 28 : 18,
                boxShadow: "0 18px 44px -8px rgba(18,28,19,0.36), 0 6px 16px rgba(18,28,19,0.16)",
                willChange: "transform, opacity"
              }}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={682}
                height={1024}
                loading="eager"
                decoding="async"
                draggable={false}
                className="w-full h-full object-cover object-center"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
