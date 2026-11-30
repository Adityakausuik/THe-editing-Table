/* global BroadcastChannel, ResizeObserver, clearInterval, clearTimeout, setInterval */
import { useEffect, useState, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import Container from "../ui/Container.jsx";
const Interactive3DGlobe = lazy(() => import("./Interactive3DGlobe.jsx"));
import { GLOBAL_LOCATIONS, GLOBAL_REACH_CONFIG } from "../../data/globalLocations.js";
import { WORLD_COUNTRIES, getFlagEmoji } from "../../admin/data/countries.js";

gsap.registerPlugin(ScrollTrigger);

/**
 * Representative geographic coordinates used solely to orient the 3D globe
 * toward any active CMS country when clicked in the 3D orbital ring.
 */
const COUNTRY_COORDINATE_LOOKUP = {
  IN: { city: "Chandigarh", lat: 30.7333, lon: 76.7794 },
  CH: { city: "Zurich", lat: 47.3769, lon: 8.5417 },
  GB: { city: "London", lat: 51.5074, lon: -0.1278 },
  CA: { city: "Toronto", lat: 43.6532, lon: -79.3832 },
  US: { city: "New York", lat: 40.7128, lon: -74.0060 },
  FR: { city: "Paris", lat: 48.8566, lon: 2.3522 },
  IT: { city: "Milan", lat: 45.4642, lon: 9.1900 },
  AE: { city: "Dubai", lat: 25.2048, lon: 55.2708 },
  JP: { city: "Tokyo", lat: 35.6762, lon: 139.6503 },
  AU: { city: "Sydney", lat: -33.8688, lon: 151.2093 },
  MC: { city: "Monaco", lat: 43.7384, lon: 7.4246 },
  DE: { city: "Berlin", lat: 52.5200, lon: 13.4050 },
  SG: { city: "Singapore", lat: 1.3521, lon: 103.8198 },
  ES: { city: "Madrid", lat: 40.4168, lon: -3.7038 },
  NL: { city: "Amsterdam", lat: 52.3676, lon: 4.9041 },
  NZ: { city: "Auckland", lat: -36.8485, lon: 174.7633 },
  BR: { city: "Sao Paulo", lat: -23.5505, lon: -46.6333 }
};

function resolveIsoCode(rawCode, rawCountryName) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (code.length === 2) {
    if (code === "UK") return "GB";
    return code;
  }
  const name = String(rawCountryName || "").trim().toLowerCase();
  if (!name) return "";
  if (["united kingdom", "uk", "england", "great britain"].includes(name)) return "GB";
  if (["united states", "united states of america", "usa", "us"].includes(name)) return "US";
  if (["uae", "united arab emirates"].includes(name)) return "AE";
  const match = WORLD_COUNTRIES.find((c) => c.name.toLowerCase() === name);
  return match ? match.code : "";
}

function clamp01(val) {
  return val < 0 ? 0 : val > 1 ? 1 : val;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  const clamped = clamp01(t);
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Crisp Flag Renderer using SVG (CH, CA) and FlagCDN PNG with emoji fallback
 */
function CountryFlag({ code, country, flagEmoji, flagUrl }) {
  const normalized = (code || "").toLowerCase();

  if (flagUrl) {
    return (
      <img
        src={flagUrl}
        alt={`${country} flag`}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    );
  }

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
    <span className="relative flex h-full w-full items-center justify-center bg-[#EFECE4]">
      {normalized ? (
        <img
          src={`https://flagcdn.com/w80/${normalized}.png`}
          srcSet={`https://flagcdn.com/w160/${normalized}.png 2x`}
          alt={`${country} flag`}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none";
            const fallback = e.currentTarget.nextElementSibling;
            if (fallback) fallback.style.display = "inline";
          }}
        />
      ) : null}
      <span
        className="text-[10px] leading-none"
        style={{ display: normalized ? "none" : "inline" }}
        aria-hidden="true"
      >
        {flagEmoji || getFlagEmoji(normalized) || "🌐"}
      </span>
    </span>
  );
}

export default function GlobalReachSection() {
  const sectionTrackRef = useRef(null);
  const stickyStageRef = useRef(null);
  const orbitStageRef = useRef(null);
  const orbitRingRef = useRef(null);
  const countryItemRefs = useRef([]);
  const pauseTimerRef = useRef(null);

  const [cmsConfig, setCmsConfig] = useState(null);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [collaborations, setCollaborations] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [focusedOrbitCountry, setFocusedOrbitCountry] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  const [stageDims, setStageDims] = useState(() => {
    if (typeof window === "undefined") return { width: 1200, height: 620 };
    return {
      width: window.innerWidth,
      height: Math.max(460, window.innerHeight - 170)
    };
  });

  // Dynamically sync Global Reach configuration & collaborations exclusively from Global Reach endpoints
  const loadCmsData = useCallback(async () => {
    try {
      const [reachRes, collabRes] = await Promise.allSettled([
        apiFetch("/api/v1/cms/collaborations/global-reach"),
        apiFetch("/api/v1/cms/collaborations")
      ]);

      if (reachRes.status === "fulfilled" && reachRes.value?.data) {
        setCmsConfig(reachRes.value.data);
      }
      setCmsLoaded(true);

      if (collabRes.status === "fulfilled" && Array.isArray(collabRes.value?.data)) {
        const realPublishedCompanies = collabRes.value.data.filter((item) => {
          const isRealRecord = Boolean(item._id || item.id);
          const isPublished = item.published !== false && item.active !== false;
          const hasCompanyName = Boolean(item.brandName || item.companyName || item.title);
          const rawLat = item.latitude ?? item.lat;
          const rawLon = item.longitude ?? item.lon;
          const hasCoords =
            rawLat !== null &&
            rawLat !== undefined &&
            rawLat !== "" &&
            rawLon !== null &&
            rawLon !== undefined &&
            rawLon !== "" &&
            Number.isFinite(Number(rawLat)) &&
            Number.isFinite(Number(rawLon));
          const hasGeoInfo = Boolean(
            (item.city && String(item.city).trim()) ||
            (item.country && String(item.country).trim()) ||
            hasCoords
          );
          return isRealRecord && isPublished && hasCompanyName && hasGeoInfo;
        });
        setCollaborations(realPublishedCompanies);
      }
    } catch {
      setCmsLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadCmsData();
    import("./Interactive3DGlobe.jsx").catch(() => {});

    const unsub = typeof subscribeToCmsChanges === "function"
      ? subscribeToCmsChanges((entity) => {
          if (
            ["globalReach", "collaborations", "BrandCollaboration", "sitesettings", "settings"].includes(entity)
          ) {
            loadCmsData();
          }
        })
      : null;

    let channel;
    if (typeof BroadcastChannel === "function") {
      try {
        channel = new BroadcastChannel("editing-table-cms");
        channel.onmessage = (e) => {
          if (e.data?.key === "globalReach" || e.data?.key === "collaborations") {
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

  // Cleanup any interactive pause timers on unmount
  useEffect(() => {
    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    };
  }, []);

  const isEnabled = cmsConfig?.enabled !== false;

  // Measure actual orbital stage area safely across desktop/laptop/tablet/mobile
  useEffect(() => {
    const el = orbitStageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        const h = Math.round(entry.contentRect.height);
        if (w > 0 && h > 0) {
          setStageDims((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isEnabled]);

  // 1. Active Globe Hub Locations (from CMS or fallback while loading)
  const allLocations = useMemo(() => {
    const raw = Array.isArray(cmsConfig?.locations) && cmsConfig.locations.length > 0
      ? cmsConfig.locations
      : GLOBAL_LOCATIONS;
    return raw.filter((l) => l.active !== false);
  }, [cmsConfig?.locations]);

  // Featured 4 locations for bottom strip
  const cardLocations = useMemo(() => {
    const featured = allLocations.filter((l) => l.featured);
    const chosen = featured.length >= 4 ? featured.slice(0, 4) : allLocations.slice(0, 4);
    return chosen.length > 0 ? chosen : GLOBAL_LOCATIONS.slice(0, 4);
  }, [allLocations]);

  // 2. Complete Dynamic List of Configured Working Countries (India FIRST, then all CMS working countries)
  const workingCountries = useMemo(() => {
    const byCode = new Map();

    // Index all CMS configured hub locations first
    const cmsLocs = Array.isArray(cmsConfig?.locations)
      ? cmsConfig.locations
      : (!cmsLoaded ? GLOBAL_LOCATIONS : []);

    cmsLocs
      .filter((loc) => loc && loc.active !== false)
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .forEach((loc, idx) => {
        const code = resolveIsoCode(loc.countryCode, loc.country);
        if (!code) return;
        byCode.set(code, {
          id: `country-${code.toLowerCase()}`,
          code,
          name: String(loc.country || code).trim(),
          city: loc.city || "",
          label: loc.label || `${loc.city ? `${loc.city}, ` : ""}${loc.country}`,
          flag: loc.flag || getFlagEmoji(code),
          flagUrl: loc.flagUrl || "",
          lat: Number.isFinite(Number(loc.lat)) ? Number(loc.lat) : COUNTRY_COORDINATE_LOOKUP[code]?.lat ?? 20,
          lon: Number.isFinite(Number(loc.lon)) ? Number(loc.lon) : COUNTRY_COORDINATE_LOOKUP[code]?.lon ?? 0,
          locationId: loc.id || null,
          sortOrder: loc.order ?? idx + 1
        });
      });

    // Merge all active working countries configured in CMS `countries` array
    const cmsCountries = Array.isArray(cmsConfig?.countries) ? cmsConfig.countries : [];
    cmsCountries
      .filter((c) => c && c.active !== false)
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .forEach((c, idx) => {
        const code = resolveIsoCode(c.code || c.id, c.name);
        if (!code || byCode.has(code)) return;
        const geoPreset = COUNTRY_COORDINATE_LOOKUP[code];
        byCode.set(code, {
          id: `country-${code.toLowerCase()}`,
          code,
          name: String(c.name || code).trim(),
          city: geoPreset?.city || "",
          label: String(c.name || code).trim(),
          flag: c.flag || getFlagEmoji(code),
          flagUrl: c.flagUrl || "",
          lat: geoPreset?.lat ?? 20,
          lon: geoPreset?.lon ?? 0,
          locationId: null,
          sortOrder: 100 + (c.order ?? idx + 1)
        });
      });

    // Also incorporate any unique active countries from published brand collaborations
    collaborations.forEach((collab, idx) => {
      if (!collab?.country) return;
      const code = resolveIsoCode(collab.countryCode, collab.country);
      if (!code || byCode.has(code)) return;
      const geoPreset = COUNTRY_COORDINATE_LOOKUP[code];
      const lat = Number.isFinite(Number(collab.latitude ?? collab.lat))
        ? Number(collab.latitude ?? collab.lat)
        : geoPreset?.lat ?? 20;
      const lon = Number.isFinite(Number(collab.longitude ?? collab.lon))
        ? Number(collab.longitude ?? collab.lon)
        : geoPreset?.lon ?? 0;

      byCode.set(code, {
        id: `country-${code.toLowerCase()}`,
        code,
        name: String(collab.country).trim(),
        city: collab.city || geoPreset?.city || "",
        label: collab.city ? `${collab.city}, ${collab.country}` : collab.country,
        flag: getFlagEmoji(code),
        flagUrl: "",
        lat,
        lon,
        locationId: null,
        sortOrder: 200 + idx
      });
    });

    const merged = Array.from(byCode.values()).sort((a, b) => {
      // Ensure India always leads progressive reveal sequence first
      const aIsIndia = a.code === "IN" || a.name.toLowerCase() === "india";
      const bIsIndia = b.code === "IN" || b.name.toLowerCase() === "india";
      if (aIsIndia && !bIsIndia) return -1;
      if (!aIsIndia && bIsIndia) return 1;
      return a.sortOrder - b.sortOrder;
    });

    return merged;
  }, [cmsConfig?.locations, cmsConfig?.countries, cmsLoaded, collaborations]);

  const cardLocationActive = cardLocations[selectedIndex % cardLocations.length] || cardLocations[0];
  const globeActiveLocation = focusedOrbitCountry || cardLocationActive;

  // Automatic sequential hub rotation (paused when user interacts)
  useEffect(() => {
    if (isPaused || cardLocations.length === 0) return;
    const interval = setInterval(() => {
      setFocusedOrbitCountry(null);
      setSelectedIndex((prev) => (prev + 1) % cardLocations.length);
    }, GLOBAL_REACH_CONFIG.rotationIntervalMs);
    return () => clearInterval(interval);
  }, [isPaused, cardLocations.length]);

  const pauseAutoRotationTemporarily = useCallback(() => {
    setIsPaused(true);
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      setIsPaused(false);
    }, GLOBAL_REACH_CONFIG.userPauseDurationMs);
  }, []);

  const handleCardClick = (index) => {
    setFocusedOrbitCountry(null);
    setSelectedIndex(index);
    pauseAutoRotationTemporarily();
  };

  const handleGlobeSelectLocation = useCallback((idx, locId) => {
    setFocusedOrbitCountry(null);
    if (locId) {
      const cardIdx = cardLocations.findIndex((c) => c.id === locId);
      if (cardIdx !== -1) {
        setSelectedIndex(cardIdx);
      } else {
        const matchLoc = allLocations.find((l) => l.id === locId);
        if (matchLoc) setFocusedOrbitCountry(matchLoc);
      }
    } else if (cardLocations.length > 0) {
      setSelectedIndex(idx % cardLocations.length);
    }
    pauseAutoRotationTemporarily();
  }, [cardLocations, allLocations, pauseAutoRotationTemporarily]);

  const handleOrbitCountryClick = (country) => {
    const matchCardIdx = cardLocations.findIndex(
      (c) => resolveIsoCode(c.countryCode, c.country) === country.code
    );
    if (matchCardIdx !== -1) {
      setFocusedOrbitCountry(null);
      setSelectedIndex(matchCardIdx);
    } else {
      setFocusedOrbitCountry({
        id: country.locationId || country.id,
        country: country.name,
        city: country.city || country.name,
        label: country.label || country.name,
        countryCode: country.code.toLowerCase(),
        lat: country.lat,
        lon: country.lon
      });
    }
    pauseAutoRotationTemporarily();
  };

  const handleGlobeInteraction = useCallback((interacting) => {
    if (interacting) {
      setIsPaused(true);
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    } else {
      pauseAutoRotationTemporarily();
    }
  }, [pauseAutoRotationTemporarily]);

  // Proportional responsive geometry fitted safely inside measured stage dimensions
  const orbitGeometry = useMemo(() => {
    const { width, height } = stageDims;
    const isMobile = width < 640;
    const isTablet = width >= 640 && width < 1024;
    const isLaptop = width >= 1024 && (width < 1360 || height < 560);

    const targetGlobe = isMobile ? 168 : isTablet ? 235 : isLaptop ? 255 : 290;
    const targetRx = isMobile ? 148 : isTablet ? 275 : isLaptop ? 315 : 360;
    const targetRy = isMobile ? 182 : isTablet ? 205 : isLaptop ? 195 : 225;

    const padX = isMobile ? 60 : isTablet ? 86 : 98;
    const padY = isMobile ? 28 : 30;

    const orbitRx = Math.round(Math.max(115, Math.min(targetRx, width / 2 - padX)));
    const orbitRy = Math.round(Math.max(120, Math.min(targetRy, height / 2 - padY)));
    const globeDim = Math.round(Math.max(132, Math.min(targetGlobe, orbitRx * 1.15, orbitRy * 1.15)));

    return { globeDim, orbitRx, orbitRy, isMobile };
  }, [stageDims]);

  // GPU-accelerated 3D orbital frame update (zero React re-renders during scroll)
  const applyOrbitProgress = useCallback(
    (progressVal, reducedMotion = false) => {
      const p = clamp01(progressVal);

      const count = workingCountries.length;
      if (count === 0) return;

      const { orbitRx, orbitRy, isMobile } = orbitGeometry;
      const startAngleRad = Math.PI * 0.42; // Front-lower-right visual focal point for India
      const zDepthMax = isMobile ? 26 : 56;

      // Balanced orbital rotation across section scroll (zero jerky snap on tiny scroll)
      const orbitT = reducedMotion ? 0 : smoothstep(0.08, 0.88, p);
      const orbitSweepRad = orbitT * (Math.PI * 1.18); // ~212 deg continuous 3D circular sweep

      // Graceful fade-in for orbital track guide ring + fade-out cleanly before section ends
      const ringReveal = reducedMotion ? 0.45 : easeOutCubic(clamp01((p - 0.06) / 0.16));
      const exitFade = reducedMotion ? 1 : 1 - smoothstep(0.88, 0.99, p);

      if (orbitRingRef.current) {
        orbitRingRef.current.style.opacity = (ringReveal * exitFade * 0.58).toFixed(3);
      }

      const revealSpan = 0.24; // Stagger window from India (0.06) to final country (0.30)
      const revealDur = 0.11;
      // On narrow mobile screens with 8+ countries, alternate orbital radius subtly so adjacent crest labels never graze
      const useAlternatingOrbit = isMobile && count >= 8;

      for (let i = 0; i < count; i++) {
        const el = countryItemRefs.current[i];
        if (!el) continue;

        let revealFactor = 1;
        if (!reducedMotion) {
          const itemStart = 0.06 + (count > 1 ? (i / (count - 1)) * revealSpan : 0);
          revealFactor = easeOutCubic(clamp01((p - itemStart) / revealDur));
        }

        const finalAlphaBase = revealFactor * exitFade;
        if (finalAlphaBase <= 0.002) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.transform = "translate3d(-50%, -50%, -20px) scale(0.68)";
          continue;
        }

        const ringMod = useAlternatingOrbit ? (i % 2 === 0 ? 1.06 : 0.85) : 1.0;
        const radiusScale = (0.76 + 0.24 * revealFactor) * ringMod;

        const baseAngle = startAngleRad + (i / count) * Math.PI * 2;
        const theta = baseAngle + orbitSweepRad;

        const cosA = Math.cos(theta);
        const sinA = Math.sin(theta);

        const x = cosA * orbitRx * radiusScale;
        const y = sinA * orbitRy * radiusScale;
        const depth = sinA; // -1 (far top arc) -> +1 (near front arc)
        const zPx = depth * zDepthMax;

        const depthScale = 0.88 + (depth + 1) * 0.095;
        const entryScale = 0.72 + 0.28 * revealFactor;
        const exitScale = reducedMotion ? 1 : 1 - smoothstep(0.88, 0.99, p) * 0.10;
        const totalScale = depthScale * entryScale * exitScale;

        const rotYDeg = -cosA * 10;
        const depthOpacityMod = 0.86 + (depth + 1) * 0.07;

        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), ${zPx.toFixed(1)}px) perspective(900px) rotateY(${rotYDeg.toFixed(1)}deg) scale(${totalScale.toFixed(3)})`;
        el.style.opacity = (finalAlphaBase * depthOpacityMod).toFixed(3);
        el.style.zIndex = String(depth > 0.1 ? 32 : 21);
        el.style.pointerEvents = finalAlphaBase > 0.35 ? "auto" : "none";
      }
    },
    [workingCountries.length, orbitGeometry]
  );

  // Isolated GSAP ScrollTrigger Timeline strictly scoped to #global-reach
  useEffect(() => {
    if (typeof window === "undefined" || !sectionTrackRef.current || !isEnabled) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      applyOrbitProgress(0.5, true);
      return;
    }

    const ctx = gsap.context(() => {
      const scrubState = { progress: 0 };

      const tween = gsap.fromTo(
        scrubState,
        { progress: 0 },
        {
          progress: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionTrackRef.current,
            start: "top 48%",
            end: "bottom bottom",
            scrub: 1.15,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              applyOrbitProgress(self.progress, false);
            },
            onUpdate: (self) => {
              if (!tween.isActive()) {
                applyOrbitProgress(self.progress, false);
              }
            }
          },
          onUpdate: () => {
            applyOrbitProgress(scrubState.progress, false);
          }
        }
      );

      // Immediately sync initial state cleanly (especially if countries loaded mid-scroll)
      ScrollTrigger.refresh();
      const initialProg = tween.scrollTrigger ? tween.scrollTrigger.progress : 0;
      applyOrbitProgress(initialProg, false);
    }, sectionTrackRef);

    return () => ctx.revert();
  }, [isEnabled, workingCountries.length, orbitGeometry, applyOrbitProgress]);

  if (!isEnabled) {
    return null;
  }

  return (
    <section
      id="global-reach"
      ref={sectionTrackRef}
      aria-label="Global Reach and International Collaborations"
      className="relative z-10 border-b border-[#D8D2C2]/80 bg-[#F4EFE6] min-h-[205svh] sm:min-h-[215svh] overflow-x-clip transition-colors duration-500 scroll-mt-16"
    >
      {/* Warm Handmade Plaster Wall Texture Background (preserved Global Reach aesthetic) */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.28] mix-blend-multiply select-none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <filter id="global-reach-plaster-texture">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="4" stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.82  0 0 0 0 0.76  0 0 0 0.65 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#global-reach-plaster-texture)" />
      </svg>

      {/* Sticky 100svh Orbital Viewport Stage strictly contained inside #global-reach */}
      <div
        ref={stickyStageRef}
        className="sticky top-0 h-[100svh] min-h-[580px] w-full overflow-hidden flex flex-col justify-between pt-[76px] sm:pt-[84px] pb-4 sm:pb-6 select-none"
      >
        {/* ================= 1. CENTERED EDITORIAL HEADER ================= */}
        <Container className="relative z-30 max-w-4xl mx-auto px-4 shrink-0">
          <div className="flex items-center justify-center gap-3 sm:gap-6 md:gap-8">
            <span className="h-[1px] w-8 sm:w-16 md:w-24 bg-[#2C3E27]/40 shrink-0" aria-hidden="true" />
            <h2 className="flex flex-wrap items-baseline justify-center gap-x-2.5 sm:gap-x-3.5 text-center">
              <span className="font-heading text-2xl sm:text-3xl md:text-4xl lg:text-[2.5rem] font-normal tracking-tight text-[#1D2B1F] leading-tight">
                Global Reach &amp;
              </span>
              <span
                className="font-lavishly text-3xl sm:text-4xl md:text-5xl lg:text-[3.2rem] font-normal text-[#1D2B1F] leading-none tracking-normal"
                style={{ fontFamily: "'Alex Brush', 'Lavishly Yours', cursive" }}
              >
                Collaborations
              </span>
            </h2>
            <span className="h-[1px] w-8 sm:w-16 md:w-24 bg-[#2C3E27]/40 shrink-0" aria-hidden="true" />
          </div>
        </Container>

        {/* ================= 2. CENTERED 3D GLOBE + 3D COUNTRY ORBIT RING ================= */}
        <div
          ref={orbitStageRef}
          className="relative flex-1 min-h-0 w-full flex items-center justify-center"
          style={{ perspective: "1100px", transformStyle: "preserve-3d" }}
        >
          {/* Architectural True Elliptical 3D Orbital Track around the Globe */}
          <svg
            ref={orbitRingRef}
            aria-hidden="true"
            viewBox={`0 0 ${orbitGeometry.orbitRx * 2 + 4} ${orbitGeometry.orbitRy * 2 + 4}`}
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{
              width: `${orbitGeometry.orbitRx * 2 + 4}px`,
              height: `${orbitGeometry.orbitRy * 2 + 4}px`,
              opacity: 0,
              zIndex: 15
            }}
          >
            <ellipse
              cx={orbitGeometry.orbitRx + 2}
              cy={orbitGeometry.orbitRy + 2}
              rx={orbitGeometry.orbitRx}
              ry={orbitGeometry.orbitRy}
              fill="none"
              stroke="rgba(79, 108, 71, 0.34)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
          </svg>

          {/* Centered Realistic 3D Earth Globe */}
          <div
            className="relative z-25 flex items-center justify-center shrink-0"
            style={{
              width: `${orbitGeometry.globeDim}px`,
              height: `${orbitGeometry.globeDim}px`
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
                activeLocation={globeActiveLocation}
                locations={allLocations}
                collaborations={collaborations}
                onSelectLocation={handleGlobeSelectLocation}
                onUserInteractionChange={handleGlobeInteraction}
                fillContainer={true}
              />
            </Suspense>
          </div>

          {/* Dynamic 3D Orbiting Country Badges (Fetched exclusively from Global Reach CMS) */}
          <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: "preserve-3d" }}>
            {workingCountries.map((country, idx) => {
              const activeIso = resolveIsoCode(
                globeActiveLocation?.countryCode,
                globeActiveLocation?.country
              );
              const isSelected = Boolean(activeIso && activeIso === country.code);

              return (
                <button
                  key={country.id}
                  ref={(el) => {
                    countryItemRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => handleOrbitCountryClick(country)}
                  data-country-code={country.code}
                  data-country-name={country.name}
                  className={`global-reach-orbit-country absolute left-1/2 top-1/2 flex items-center gap-1 sm:gap-2 rounded-full border cursor-pointer transition-colors duration-200 whitespace-nowrap ${
                    orbitGeometry.isMobile
                      ? "px-1.5 py-[2.5px] text-[9.5px]"
                      : "px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs"
                  } ${
                    isSelected
                      ? "bg-[#D8E5D3] border-[#44663B] text-[#152417] shadow-[0_6px_18px_rgba(38,61,45,0.22)] ring-1 ring-[#44663B]/25"
                      : "bg-[#FBF9F4]/95 border-[#D6CEC0] text-[#1E2E22] hover:bg-white hover:border-[#6C8862] shadow-[0_4px_14px_rgba(25,35,22,0.09)]"
                  }`}
                  style={{
                    opacity: 0,
                    transform: "translate3d(-50%, -50%, -20px) scale(0.68)",
                    willChange: "transform, opacity",
                    backdropFilter: "blur(6px)"
                  }}
                >
                  <span
                    className={`relative flex shrink-0 overflow-hidden rounded-[2px] border border-[#C6BEAE] ${
                      orbitGeometry.isMobile ? "h-2.5 w-3.5" : "h-3.5 w-5"
                    }`}
                  >
                    <CountryFlag
                      code={country.code}
                      country={country.name}
                      flagEmoji={country.flag}
                      flagUrl={country.flagUrl}
                    />
                  </span>
                  <span className="font-heading font-semibold tracking-tight leading-none">
                    {country.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= 3. BOTTOM HUBS & LOCATIONS PILL STRIP ================= */}
        <Container className="relative z-30 w-full max-w-4xl mx-auto px-4 shrink-0">
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#466640] animate-pulse" />
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#4E6347]">
                HUBS &amp; LOCATIONS
              </span>
            </div>
            <span className="text-[10px] sm:text-[11px] font-medium text-[#5A6D53]">
              {workingCountries.length} Active Countries
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 w-full">
            {cardLocations.map((loc, idx) => {
              const isSelected = !focusedOrbitCountry && idx === selectedIndex % cardLocations.length;

              return (
                <button
                  key={loc.id || `${loc.country}-${loc.city}-${idx}`}
                  type="button"
                  onClick={() => handleCardClick(idx)}
                  aria-pressed={isSelected}
                  className={`group relative flex items-center justify-between rounded-full px-3 sm:px-3.5 py-1.5 sm:py-2 transition-all duration-200 text-left outline-none cursor-pointer border ${
                    isSelected
                      ? "bg-[#D6E2D1] border-[#4F6C47] shadow-[0_3px_12px_rgba(40,65,35,0.14)] scale-[1.01]"
                      : "bg-[#F7F4EC]/90 border-[#DCD4C2] hover:border-[#839F77] hover:bg-white shadow-2xs"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="relative flex h-4 sm:h-4.5 w-5 sm:w-6 shrink-0 items-center justify-center overflow-hidden rounded-[2.5px] border border-[#C8C0AF] bg-[#EFECE4] shadow-2xs">
                      <CountryFlag
                        code={loc.countryCode}
                        country={loc.country}
                        flagEmoji={loc.flag}
                        flagUrl={loc.flagUrl}
                      />
                    </span>

                    <div className="min-w-0">
                      <p className="font-heading text-[11px] sm:text-[12.5px] font-medium text-[#1E2E22] leading-tight truncate">
                        {loc.country}
                      </p>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#4E6347] leading-tight truncate mt-0.5">
                        {loc.city}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pl-1">
                    <ArrowRight
                      className={`h-3 w-3 transition-transform duration-200 ${
                        isSelected
                          ? "text-[#1E2E22] translate-x-0.5"
                          : "text-[#788870] group-hover:text-[#1E2E22] group-hover:translate-x-0.5"
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </Container>
      </div>
    </section>
  );
}
