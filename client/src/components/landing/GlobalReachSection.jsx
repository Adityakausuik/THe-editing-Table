/* global BroadcastChannel, ResizeObserver */
import { useEffect, useState, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import MonumentalBackdropWordmark from "../ui/MonumentalBackdropWordmark.jsx";
import CountryClientsShowcase from "./CountryClientsShowcase.jsx";
const Interactive3DGlobe = lazy(() => import("./Interactive3DGlobe.jsx"));

const GLOBAL_REACH_WORDMARK_LINES = ["GLOBAL REACH &", "COLLABORATIONS"];

function parseFiniteRating(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const num = Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(5, Math.round(num * 10) / 10);
}

function buildCountryClientsMap(collaborations = [], approvedReviews = []) {
  const byCountry = new Map();
  const seenIds = new Set();

  const appendClient = (rawCode, rawCountry, client) => {
    const code = resolveIsoCode(rawCode, rawCountry);
    if (!code) return;
    if (!client.name && !client.testimonial && !client.photo) return;
    if (client.id && seenIds.has(`${code}:${client.id}`)) return;
    if (client.id) seenIds.add(`${code}:${client.id}`);
    const list = byCountry.get(code) || [];
    list.push(client);
    byCountry.set(code, list);
  };

  collaborations.forEach((item) => {
    if (!item || item.published === false || item.active === false || item.isFallback) return;
    const id = item._id || item.id;
    if (!id) return;
    const rawName = String(item.clientName || item.brandName || item.title || "").trim();
    const rawBrand = String(item.brandName || "").trim();
    const primaryPhoto = String(item.clientPhoto || item.brandLogo || item.logo || "").trim();
    const portfolioThumb = String(item.portfolioThumbnail || item.coverImage || item.heroImage || "").trim();
    const collabDate = String(
      item.collaborationDate || (item.projectDate && item.projectDate !== "2026" ? item.projectDate : "")
    ).trim();

    appendClient(item.countryCode, item.country, {
      id: `collab-${id}`,
      name: rawName,
      company: item.clientName && rawBrand && rawBrand !== rawName ? rawBrand : "",
      photo: primaryPhoto || portfolioThumb,
      portfolioThumbnail: portfolioThumb,
      videoUrl: String(item.videoUrl || "").trim(),
      collaborationDate: collabDate,
      testimonial: String(item.testimonial || item.feedback || item.shortDescription || item.description || "").trim(),
      rating: parseFiniteRating(item.rating),
      displayOrder: Number(item.displayOrder ?? item.order ?? 999)
    });
  });

  approvedReviews.forEach((review) => {
    if (!review || (review.status && review.status !== "approved")) return;
    const id = review._id || review.id;
    if (!id) return;
    const rawName = String(review.name || review.company || "").trim();
    const rawCompany = String(review.company || "").trim();
    appendClient(review.countryCode, review.country, {
      id: `review-${id}`,
      name: rawName,
      company: review.name && rawCompany && rawCompany !== rawName ? rawCompany : "",
      photo: String(review.profileImage || review.projectImage || "").trim(),
      portfolioThumbnail: String(review.projectImage || "").trim(),
      collaborationDate: review.createdAt ? String(review.createdAt).slice(0, 10) : "",
      testimonial: String(review.message || review.title || "").trim(),
      rating: parseFiniteRating(review.rating),
      displayOrder: 1000
    });
  });

  byCountry.forEach((list, code) => {
    byCountry.set(
      code,
      list.slice().sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999))
    );
  });

  return byCountry;
}
import { GLOBAL_LOCATIONS } from "../../data/globalLocations.js";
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
        loading="eager"
        className="h-full w-full object-contain"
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
    <span className="relative flex h-full w-full items-center justify-center">
      {normalized ? (
        <img
          src={`https://flagcdn.com/w80/${normalized}.png`}
          srcSet={`https://flagcdn.com/w160/${normalized}.png 2x`}
          alt={`${country} flag`}
          loading="eager"
          className="h-full w-full object-contain"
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
  const countryItemRefs = useRef([]);
  const activeScrollCodeRef = useRef(null);
  const scrollVisibleRef = useRef(false);
  const lastOrbitProgressRef = useRef(0);
  const manualAnchorProgressRef = useRef(null);

  const [cmsConfig, setCmsConfig] = useState(null);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [collaborations, setCollaborations] = useState([]);
  const [approvedReviews, setApprovedReviews] = useState([]);
  const [scrollActiveCountry, setScrollActiveCountry] = useState(null);
  const [orbitStageVisible, setOrbitStageVisible] = useState(false);
  const [focusedOrbitCountry, setFocusedOrbitCountry] = useState(null);

  const [stageDims, setStageDims] = useState(() => {
    if (typeof window === "undefined") return { width: 1200, height: 620 };
    return {
      width: window.innerWidth,
      height: Math.max(500, window.innerHeight - 130)
    };
  });

  // Dynamically sync Global Reach configuration, collaborations & country reviews from CMS endpoints
  const loadCmsData = useCallback(async () => {
    try {
      const [reachRes, collabRes, reviewRes] = await Promise.allSettled([
        apiFetch("/api/v1/cms/collaborations/global-reach"),
        apiFetch("/api/v1/cms/collaborations"),
        apiFetch("/api/v1/reviews?limit=100")
      ]);

      if (reachRes.status === "fulfilled" && reachRes.value?.data) {
        setCmsConfig(reachRes.value.data);
      }
      setCmsLoaded(true);

      if (collabRes.status === "fulfilled" && Array.isArray(collabRes.value?.data)) {
        const realPublishedCompanies = collabRes.value.data.filter((item) => {
          const isRealRecord = Boolean(item._id || item.id);
          const isPublished = item.published !== false && item.active !== false;
          const hasClientOrBrand = Boolean(
            item.clientName || item.brandName || item.companyName || item.title
          );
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
          return isRealRecord && isPublished && hasClientOrBrand && hasGeoInfo;
        });
        setCollaborations(realPublishedCompanies);
      }

      if (reviewRes.status === "fulfilled" && reviewRes.value?.data) {
        const incomingReviews = Array.isArray(reviewRes.value.data)
          ? reviewRes.value.data
          : Array.isArray(reviewRes.value.data?.items)
            ? reviewRes.value.data.items
            : [];
        setApprovedReviews(incomingReviews);
      }
    } catch {
      setCmsLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadCmsData();
    import("./Interactive3DGlobe.jsx").catch(() => {});

    const unsub = typeof subscribeToCmsChanges === "function"
      ? subscribeToCmsChanges((eventPayload) => {
          const entity = typeof eventPayload === "string" ? eventPayload : eventPayload?.key;
          if (
            ["globalReach", "collaborations", "BrandCollaboration", "reviews", "sitesettings", "settings"].includes(entity)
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
          if (e.data?.key === "globalReach" || e.data?.key === "collaborations" || e.data?.key === "reviews") {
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

  // Country -> Client records map built strictly from real persisted Collaborations & Approved Reviews
  const countryClientsMap = useMemo(
    () => buildCountryClientsMap(collaborations, approvedReviews),
    [collaborations, approvedReviews]
  );

  const hasAnyCountryClients = countryClientsMap.size > 0;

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

    // Track explicitly disabled countries/locations so collaboration fallback never re-enables disabled countries
    const disabledIsoCodes = new Set();
    (Array.isArray(cmsConfig?.countries) ? cmsConfig.countries : []).forEach((c) => {
      if (c && c.active === false) {
        const iso = resolveIsoCode(c.code || c.id, c.name);
        if (iso) disabledIsoCodes.add(iso);
      }
    });
    (Array.isArray(cmsConfig?.locations) ? cmsConfig.locations : []).forEach((loc) => {
      if (loc && loc.active === false) {
        const iso = resolveIsoCode(loc.countryCode, loc.country);
        if (iso) disabledIsoCodes.add(iso);
      }
    });

    // Also incorporate any unique active countries from published brand collaborations
    collaborations.forEach((collab, idx) => {
      if (!collab?.country && !collab?.countryCode) return;
      const code = resolveIsoCode(collab.countryCode, collab.country);
      if (!code || byCode.has(code) || disabledIsoCodes.has(code)) return;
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

  const activeCountry = useMemo(() => {
    if (focusedOrbitCountry) {
      const code = resolveIsoCode(focusedOrbitCountry.countryCode, focusedOrbitCountry.country);
      const match = workingCountries.find((c) => c.code === code);
      return (
        match || {
          id: focusedOrbitCountry.id,
          code,
          name: focusedOrbitCountry.country,
          flag: focusedOrbitCountry.flag || getFlagEmoji(code),
          flagUrl: focusedOrbitCountry.flagUrl || ""
        }
      );
    }
    return scrollActiveCountry || workingCountries[0] || null;
  }, [focusedOrbitCountry, scrollActiveCountry, workingCountries]);

  const activeCountryClients = useMemo(() => {
    if (!activeCountry?.code) return [];
    return countryClientsMap.get(activeCountry.code) || [];
  }, [countryClientsMap, activeCountry?.code]);

  const globeActiveLocation = useMemo(() => {
    if (focusedOrbitCountry) return focusedOrbitCountry;
    const targetCountry = scrollActiveCountry || workingCountries[0];
    if (targetCountry) {
      const matchedHub = allLocations.find(
        (loc) => resolveIsoCode(loc.countryCode, loc.country) === targetCountry.code
      );
      if (matchedHub) return matchedHub;
      return {
        id: targetCountry.locationId || targetCountry.id,
        country: targetCountry.name,
        city: targetCountry.city || targetCountry.name,
        label: targetCountry.label || targetCountry.name,
        countryCode: targetCountry.code.toLowerCase(),
        lat: targetCountry.lat,
        lon: targetCountry.lon
      };
    }
    return allLocations[0] || GLOBAL_LOCATIONS[0];
  }, [focusedOrbitCountry, scrollActiveCountry, workingCountries, allLocations]);

  const handleGlobeSelectLocation = useCallback((idx, locId) => {
    const matchLoc = locId
      ? allLocations.find((l) => l.id === locId)
      : allLocations[idx % Math.max(1, allLocations.length)];
    if (matchLoc) {
      setFocusedOrbitCountry(matchLoc);
      manualAnchorProgressRef.current = lastOrbitProgressRef.current;
    }
  }, [allLocations]);

  const handleOrbitCountryClick = (country) => {
    const matchedHub = allLocations.find(
      (loc) => resolveIsoCode(loc.countryCode, loc.country) === country.code
    );
    setFocusedOrbitCountry(
      matchedHub || {
        id: country.locationId || country.id,
        country: country.name,
        city: country.city || country.name,
        label: country.label || country.name,
        countryCode: country.code.toLowerCase(),
        flag: country.flag,
        flagUrl: country.flagUrl,
        lat: country.lat,
        lon: country.lon
      }
    );
    manualAnchorProgressRef.current = lastOrbitProgressRef.current;
  };

  // Proportional responsive geometry fitted safely inside measured stage dimensions
  const orbitGeometry = useMemo(() => {
    const { width, height } = stageDims;
    const viewportW = typeof window !== "undefined" ? window.innerWidth : width;
    const isMobile = viewportW < 640;
    const isTablet = viewportW >= 640 && viewportW < 1024;
    const isLaptop = viewportW >= 1024 && (width < 1180 || height < 560);

    const targetGlobe = isMobile ? 96 : isTablet ? 196 : isLaptop ? 255 : 290;
    const targetRx = isMobile ? 86 : isTablet ? 215 : isLaptop ? 315 : 360;
    const targetRy = isMobile ? 168 : isTablet ? 175 : isLaptop ? 195 : 225;

    const padX = isMobile ? 38 : isTablet ? 56 : 84;
    const padY = isMobile ? 24 : 28;

    const maxRx = Math.max(46, Math.floor(width / 2 - padX));
    const minRx = isMobile ? Math.min(54, maxRx) : Math.min(115, maxRx);
    const maxRy = Math.max(84, Math.floor(height / 2 - padY));
    const minRy = isMobile ? Math.min(112, maxRy) : Math.min(120, maxRy);

    const orbitRx = Math.round(Math.max(minRx, Math.min(targetRx, maxRx)));
    const orbitRy = Math.round(Math.max(minRy, Math.min(targetRy, maxRy)));
    const minGlobe = isMobile ? 82 : 132;
    const globeDim = Math.round(
      Math.max(minGlobe, Math.min(targetGlobe, orbitRx * 1.24, orbitRy * 1.15))
    );

    return { globeDim, orbitRx, orbitRy, isMobile, isTablet };
  }, [stageDims]);

  // GPU-accelerated 3D orbital frame update (syncs React active country only when center country changes)
  const applyOrbitProgress = useCallback(
    (progressVal, reducedMotion = false) => {
      const p = clamp01(progressVal);
      lastOrbitProgressRef.current = p;

      const count = workingCountries.length;
      if (count === 0) return;

      const { orbitRx, orbitRy, isMobile } = orbitGeometry;
      const startAngleRad = Math.PI * 0.46; // Front-center focal point for India once section locks cleanly in view

      // Balanced orbital rotation synced cleanly once section settles onscreen (prevents bottom-fold clipping on initial reveal)
      const orbitT = reducedMotion ? 0 : smoothstep(0.26, 0.9, p);
      const orbitSweepRad = orbitT * (Math.PI * 1.18); // ~212 deg continuous 3D circular sweep

      // Smooth fade-out cleanly before section ends
      const exitFade = reducedMotion ? 1 : 1 - smoothstep(0.88, 0.99, p);

      const revealSpan = 0.24; // Stagger window from India (0.06) to final country (0.30)
      const revealDur = 0.11;
      // On narrow mobile screens with 8+ countries, keep visible labels vertically clear at every scroll angle
      const useMobileClearance = isMobile && count >= 8;

      let frontMostCountry = null;
      let frontMostDepth = -2;
      const visibleNodes = [];

      for (let i = 0; i < count; i++) {
        const el = countryItemRefs.current[i];
        const baseAngle = startAngleRad + (i / count) * Math.PI * 2;
        const theta = baseAngle + orbitSweepRad;

        const cosA = Math.cos(theta);
        const sinA = Math.sin(theta);
        const depth = sinA; // -1 (far top arc) -> +1 (near front arc)

        if (depth > frontMostDepth) {
          frontMostDepth = depth;
          frontMostCountry = workingCountries[i];
        }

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
          el.style.transform = "translate3d(-50%, -50%, 0px) scale(0.68)";
          continue;
        }

        const revealRadius = 0.76 + 0.24 * revealFactor;
        const x = cosA * orbitRx * revealRadius;
        const y = sinA * orbitRy * revealRadius;

        const depthScale = 0.88 + (depth + 1) * 0.095;
        const entryScale = 0.72 + 0.28 * revealFactor;
        const exitScale = reducedMotion ? 1 : 1 - smoothstep(0.88, 0.99, p) * 0.10;
        const totalScale = depthScale * entryScale * exitScale;

        const rotYDeg = -cosA * 10;
        const depthOpacityMod = 0.86 + (depth + 1) * 0.07;

        const labelText = String(workingCountries[i]?.name || "");
        const isLong = labelText.length > 15;
        const estW = (isLong ? 66 : Math.max(36, labelText.length * 4.3 + 18)) * totalScale;
        const estH = (isLong ? 20 : 13) * totalScale;

        visibleNodes.push({
          el,
          x,
          y,
          depth,
          finalAlphaBase,
          totalScale,
          rotYDeg,
          depthOpacityMod,
          estW,
          estH
        });
      }

      if (useMobileClearance && visibleNodes.length > 1) {
        for (let pass = 0; pass < 4; pass++) {
          for (let a = 0; a < visibleNodes.length; a++) {
            for (let b = a + 1; b < visibleNodes.length; b++) {
              const A = visibleNodes[a];
              const B = visibleNodes[b];
              const reqX = (A.estW + B.estW) * 0.5 + 5;
              const reqY = (A.estH + B.estH) * 0.5 + 6;
              const dx = Math.abs(A.x - B.x);
              const dy = Math.abs(A.y - B.y);
              if (dx < reqX && dy < reqY) {
                const gap = reqY - dy;
                if (Math.abs(A.y) >= Math.abs(B.y)) {
                  const dir = A.y >= 0 ? 1 : -1;
                  A.y += dir * gap * 0.72;
                  B.y -= dir * gap * 0.28;
                } else {
                  const dir = B.y >= 0 ? 1 : -1;
                  B.y += dir * gap * 0.72;
                  A.y -= dir * gap * 0.28;
                }
              }
            }
          }
        }
      }

      for (let k = 0; k < visibleNodes.length; k++) {
        const node = visibleNodes[k];
        node.el.style.transform = `translate3d(calc(-50% + ${node.x.toFixed(1)}px), calc(-50% + ${node.y.toFixed(1)}px), 0px) perspective(900px) rotateY(${node.rotYDeg.toFixed(1)}deg) scale(${node.totalScale.toFixed(3)})`;
        node.el.style.opacity = (node.finalAlphaBase * node.depthOpacityMod).toFixed(3);
        node.el.style.zIndex = String(node.depth > 0.1 ? 32 : 21);
        node.el.style.pointerEvents = node.finalAlphaBase > 0.35 ? "auto" : "none";
      }

      if (manualAnchorProgressRef.current !== null && Math.abs(p - manualAnchorProgressRef.current) >= 0.04) {
        manualAnchorProgressRef.current = null;
        setFocusedOrbitCountry(null);
      }

      const nextVisible = reducedMotion || (p >= 0.05 && p <= 0.94);
      if (scrollVisibleRef.current !== nextVisible) {
        scrollVisibleRef.current = nextVisible;
        setOrbitStageVisible(nextVisible);
      }

      if (nextVisible && frontMostCountry && frontMostCountry.code !== activeScrollCodeRef.current) {
        activeScrollCodeRef.current = frontMostCountry.code;
        setScrollActiveCountry(frontMostCountry);
      }
    },
    [workingCountries, orbitGeometry]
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
      let tween = null;

      tween = gsap.fromTo(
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
              if (!tween || !tween.isActive()) {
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
      const initialProg = tween?.scrollTrigger ? tween.scrollTrigger.progress : 0;
      applyOrbitProgress(initialProg, false);
    }, sectionTrackRef);

    return () => ctx.revert();
  }, [isEnabled, workingCountries, orbitGeometry, applyOrbitProgress]);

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
        className="sticky top-0 h-[100svh] min-h-[580px] w-full overflow-hidden flex flex-col justify-between pt-[134px] sm:pt-[144px] lg:pt-[156px] pb-6 sm:pb-8 select-none"
      >
        <h2 className="sr-only">Global Reach &amp; Collaborations</h2>

        {/* Monumental Scroll-Driven Backdrop Wordmark matching The Creators */}
        <MonumentalBackdropWordmark
          targetRef={sectionTrackRef}
          lines={GLOBAL_REACH_WORDMARK_LINES}
          layoutClassName="flex-col sm:flex-row sm:gap-2.5 md:gap-3 lg:gap-4 xl:gap-5"
          sizeClassName="text-[2.05rem] sm:text-[1.85rem] md:text-[2.25rem] lg:text-[3.05rem] xl:text-[4.05rem] 2xl:text-[4.45rem]"
          positionClassName="top-[80px] sm:top-[92px] lg:top-[102px]"
        />

        {/* ================= 2. 3D GLOBE + 3D COUNTRY ORBIT RING + COUNTRY CLIENTS PANEL ================= */}
        <div
          className={
            hasAnyCountryClients
              ? "relative z-10 flex-1 min-h-0 w-full grid grid-cols-[minmax(0,1fr)_37%] sm:grid-cols-[minmax(0,1fr)_248px] md:grid-cols-[minmax(0,1fr)_272px] lg:grid-cols-[minmax(0,1fr)_316px] xl:grid-cols-[minmax(0,1fr)_356px] items-center gap-1 sm:gap-3 pr-2 sm:pr-5 lg:pr-8 xl:pr-10"
              : "relative z-10 flex-1 min-h-0 w-full flex items-center justify-center"
          }
        >
          <div
            ref={orbitStageRef}
            className="relative h-full min-h-[300px] w-full flex items-center justify-center"
          >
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
                  fillContainer={true}
                />
              </Suspense>
            </div>

            {/* Dynamic 3D Orbiting Country Flags & Labels (Borderless directly on section background) */}
            <div className="absolute inset-0 pointer-events-none">
              {workingCountries.map((country, idx) => {
                const activeIso = resolveIsoCode(
                  globeActiveLocation?.countryCode,
                  globeActiveLocation?.country
                );
                const isSelected = Boolean(activeIso && activeIso === country.code);
                const isIndia =
                  country.code === "IN" ||
                  String(country.name || "").trim().toLowerCase() === "india";
                const flagSizeClass = orbitGeometry.isMobile
                  ? isIndia
                    ? "h-[14px] w-[21px]"
                    : "h-[10px] w-[15px]"
                  : orbitGeometry.isTablet
                    ? isIndia
                      ? "h-[18px] w-[26px]"
                      : "h-[13px] w-[19px]"
                    : isIndia
                      ? "h-5 w-7"
                      : "h-3.5 w-5";
                const buttonTextClass = orbitGeometry.isMobile
                  ? isIndia
                    ? "gap-1 text-[9px]"
                    : "gap-1 text-[7.5px] tracking-[-0.015em]"
                  : orbitGeometry.isTablet
                    ? isIndia
                      ? "gap-1.5 text-[12px]"
                      : "gap-1.5 text-[10.5px]"
                    : isIndia
                      ? "gap-2 text-[13px]"
                      : "gap-2 text-xs";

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
                    className={`global-reach-orbit-country absolute left-1/2 top-1/2 inline-flex items-center bg-transparent border-0 p-0 cursor-pointer transition-colors duration-200 ${
                      orbitGeometry.isMobile ? "max-w-[82px]" : "whitespace-nowrap"
                    } ${buttonTextClass} ${
                      isSelected
                        ? "text-[#152417] font-semibold"
                        : "text-[#2A3B2D]/85 hover:text-[#152417] font-medium"
                    }`}
                    style={{
                      opacity: 0,
                      transform: "translate3d(-50%, -50%, 0px) scale(0.68)",
                      willChange: "transform, opacity",
                      boxShadow: "none"
                    }}
                  >
                    <span className={`relative flex shrink-0 overflow-hidden rounded-[2px] ${flagSizeClass}`}>
                      <CountryFlag
                        code={country.code}
                        country={country.name}
                        flagEmoji={country.flag}
                        flagUrl={country.flagUrl}
                      />
                    </span>
                    <span
                      className={`font-heading tracking-tight ${
                        orbitGeometry.isMobile
                          ? "leading-[1.08] text-left"
                          : "leading-none whitespace-nowrap"
                      }`}
                    >
                      {country.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {hasAnyCountryClients && (
            <div className="w-full min-w-0 flex items-center justify-center">
              <CountryClientsShowcase
                country={activeCountry}
                clients={activeCountryClients}
                visible={orbitStageVisible || Boolean(focusedOrbitCountry)}
                flagElement={
                  activeCountry ? (
                    <span
                      className={`relative flex shrink-0 overflow-hidden rounded-[2px] ${
                        activeCountry.code === "IN" ||
                        String(activeCountry.name || "").trim().toLowerCase() === "india"
                          ? "h-4 w-6 sm:h-5 sm:w-7"
                          : "h-3 w-[18px] sm:h-3.5 sm:w-5"
                      }`}
                    >
                      <CountryFlag
                        code={activeCountry.code}
                        country={activeCountry.name}
                        flagEmoji={activeCountry.flag}
                        flagUrl={activeCountry.flagUrl}
                      />
                    </span>
                  ) : null
                }
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
