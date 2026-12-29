/* global ResizeObserver */
import { useEffect, useState, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import { m, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Clapperboard, MapPin } from "lucide-react";
import { apiFetch, isDemoContentItem, subscribeToCmsChanges } from "../../lib/api.js";
import {
  computeStickyEndBottom,
  computeStickyStartTop,
  scheduleScrollTriggerRefresh
} from "../../lib/scrollCoordinator.js";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import Container, { STICKY_STAGE_PAD_CLASS } from "../ui/Container.jsx";
import CountryClientsShowcase from "./CountryClientsShowcase.jsx";
import { GLOBAL_LOCATIONS } from "../../data/globalLocations.js";
import {
  COUNTRY_COORDINATE_LOOKUP,
  getCountryNameByCode,
  getFlagEmoji,
  resolveCountryIsoCode
} from "../../admin/data/countries.js";

const Interactive3DGlobe = lazy(() => import("./Interactive3DGlobe.jsx"));

const resolveIsoCode = resolveCountryIsoCode;

function parseFiniteRating(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const num = Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(5, Math.round(num * 10) / 10);
}

function buildCountryClientsMap(collaborations = [], approvedReviews = []) {
  const byCountry = new Map();
  const unassigned = [];
  const seenIds = new Set();

  const appendClient = (rawCode, rawCountry, rawCity, client) => {
    if (!client.name && !client.testimonial && !client.photo) return;
    const code = resolveIsoCode(rawCode, rawCountry, rawCity);
    if (!code) {
      if (client.id && !seenIds.has(`global:${client.id}`)) {
        seenIds.add(`global:${client.id}`);
        unassigned.push(client);
      }
      return;
    }
    if (client.id && seenIds.has(`${code}:${client.id}`)) return;
    if (client.id) seenIds.add(`${code}:${client.id}`);
    const list = byCountry.get(code) || [];
    list.push(client);
    byCountry.set(code, list);
  };

  collaborations.forEach((item) => {
    if (!item || item.published === false || item.active === false || item.isPublished === false || item.isFallback) return;
    const id = item._id || item.id;
    if (!id) return;
    const rawName = String(item.clientName || item.brandName || item.companyName || item.title || "").trim();
    const rawBrand = String(item.brandName || item.companyName || "").trim();
    const primaryPhoto = String(item.clientPhoto || item.brandLogo || item.logo || "").trim();
    const portfolioThumb = String(item.portfolioThumbnail || item.coverImage || item.heroImage || "").trim();
    const collabDate = String(
      item.collaborationDate || (item.projectDate && item.projectDate !== "2026" ? item.projectDate : "")
    ).trim();

    appendClient(item.countryCode, item.country, item.city, {
      id: `collab-${id}`,
      name: rawName,
      company: item.clientName && rawBrand && rawBrand !== rawName ? rawBrand : "",
      city: String(item.city || "").trim(),
      photo: primaryPhoto || portfolioThumb,
      brandLogo: String(item.brandLogo || item.logo || "").trim(),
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
    appendClient(review.countryCode, review.country, review.city, {
      id: `review-${id}`,
      name: rawName,
      company: review.name && rawCompany && rawCompany !== rawName ? rawCompany : "",
      city: String(review.city || "").trim(),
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

  return {
    byCountry,
    unassigned: unassigned.slice().sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999))
  };
}

gsap.registerPlugin(ScrollTrigger);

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
 * Crisp Uniform Flag Renderer using FlagCDN PNG (preserve natural proportions via object-contain)
 * with inline SVG/emoji fallback inside identical rectangular containers.
 */
function CountryFlag({ code, country, flagEmoji, flagUrl }) {
  const normalized = (code || "").toLowerCase();

  if (flagUrl) {
    return (
      <img
        src={flagUrl}
        alt={`${country} flag`}
        loading="eager"
        draggable={false}
        className="h-full w-full object-contain"
      />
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
          draggable={false}
          className="h-full w-full object-contain"
          onError={(e) => {
            e.currentTarget.style.display = "none";
            const fallback = e.currentTarget.nextElementSibling;
            if (fallback) fallback.style.display = "flex";
          }}
        />
      ) : null}
      <span
        className="h-full w-full items-center justify-center text-[10px] leading-none"
        style={{ display: normalized ? "none" : "flex" }}
        aria-hidden="true"
      >
        {normalized === "ch" ? (
          <svg viewBox="0 0 32 32" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
            <rect width="32" height="32" fill="#D52B1E" />
            <rect x="13" y="6" width="6" height="20" fill="#FFFFFF" rx="0.5" />
            <rect x="6" y="13" width="20" height="6" fill="#FFFFFF" rx="0.5" />
          </svg>
        ) : normalized === "ca" ? (
          <svg viewBox="0 0 48 24" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
            <rect width="48" height="24" fill="#D80027" />
            <rect x="12" width="24" height="24" fill="#FFFFFF" />
            <path
              d="M24 5.5l1.3 2.9 2.2-.7-.9 2.8 2.2.9-1.5 1.5.7 2.7-2.6-.7-1.4 3.4-1.4-3.4-2.6.7.7-2.7-1.5-1.5 2.2-.9-.9-2.8 2.2.7L24 5.5z"
              fill="#D80027"
            />
          </svg>
        ) : (
          flagEmoji || getFlagEmoji(normalized) || "🌐"
        )}
      </span>
    </span>
  );
}

const UNIFORM_FLAG_SURFACE_CLASS =
  "relative inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#FAF8F2] ring-1 ring-[#1D2B1F]/12";

function UniformFlagTile({ country, sizeClass = "h-[20px] w-[30px] rounded-[3px] p-[1.5px]", shadowClass = "shadow-[0_2px_7px_rgba(21,36,23,0.10)]" }) {
  if (!country) return null;
  return (
    <span className={`${UNIFORM_FLAG_SURFACE_CLASS} ${sizeClass} ${shadowClass}`}>
      <CountryFlag
        code={country.code}
        country={country.name}
        flagEmoji={country.flag}
        flagUrl={country.flagUrl}
      />
    </span>
  );
}

const GROWTH_BAR_PROFILES = [
  { id: "g1", baseScale: 0.45, heightPct: 24 },
  { id: "g2", baseScale: 0.48, heightPct: 31 },
  { id: "g3", baseScale: 0.5, heightPct: 39 },
  { id: "g4", baseScale: 0.54, heightPct: 48 },
  { id: "g5", baseScale: 0.56, heightPct: 58 },
  { id: "g6", baseScale: 0.58, heightPct: 68 },
  { id: "g7", baseScale: 0.62, heightPct: 79 },
  { id: "g8", baseScale: 0.66, heightPct: 90 },
  { id: "g9", baseScale: 0.72, heightPct: 100 }
];

export default function GlobalReachSection() {
  const sectionTrackRef = useRef(null);
  const stageRef = useRef(null);
  const orbitStageRef = useRef(null);
  const [globeRequested, setGlobeRequested] = useState(false);
  const applyOrbitProgressRef = useRef(null);
  const countryItemRefs = useRef([]);
  const growthBarsRef = useRef([]);
  const activeScrollCodeRef = useRef(null);
  const scrollVisibleRef = useRef(true);
  const lastOrbitProgressRef = useRef(0);
  const stRef = useRef(null);
  const manualAnchorProgressRef = useRef(null);

  const shouldReduceMotion = useReducedMotion();
  const [cmsConfig, setCmsConfig] = useState(null);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [collaborations, setCollaborations] = useState([]);
  const [approvedReviews, setApprovedReviews] = useState([]);
  const [scrollActiveCountry, setScrollActiveCountry] = useState(null);
  const [orbitStageVisible, setOrbitStageVisible] = useState(true);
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
          const isRealRecord = Boolean(item && (item._id || item.id));
          const isPublished =
            item?.published !== false && item?.active !== false && item?.isPublished !== false;
          const hasClientOrBrand = Boolean(
            item?.clientName || item?.brandName || item?.companyName || item?.title
          );
          return isRealRecord && !isDemoContentItem(item) && isPublished && hasClientOrBrand;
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

  const isEnabled = cmsConfig?.enabled !== false;

  useEffect(() => {
    loadCmsData();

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

    let lastFocusRefreshAt = Date.now();
    const refreshIfVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastFocusRefreshAt < 1500) return;
      lastFocusRefreshAt = now;
      loadCmsData();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("focus", refreshIfVisible);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", refreshIfVisible);
    }

    return () => {
      if (typeof unsub === "function") unsub();
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", refreshIfVisible);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", refreshIfVisible);
      }
    };
  }, [loadCmsData]);

  // Do not download or initialize Three.js during the hero's initial render.
  useEffect(() => {
    const stage = orbitStageRef.current;
    if (!stage) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setGlobeRequested(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setGlobeRequested(true);
        observer.disconnect();
      }
    }, { rootMargin: "240px 0px" });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [isEnabled]);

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
    const hasExplicitLocations = Array.isArray(cmsConfig?.locations) && cmsConfig.locations.length > 0;
    const hasExplicitCountries = Array.isArray(cmsConfig?.countries) && cmsConfig.countries.length > 0;
    const raw = hasExplicitLocations
      ? cmsConfig.locations
      : (!cmsLoaded || !hasExplicitCountries ? GLOBAL_LOCATIONS : []);
    return raw.filter((l) => l && l.active !== false && !l.isDemo);
  }, [cmsConfig?.locations, cmsConfig?.countries, cmsLoaded]);

  // Country -> Client records map built strictly from real persisted Collaborations & Approved Reviews
  const { byCountry: countryClientsMap, unassigned: unassignedClients } = useMemo(
    () => buildCountryClientsMap(collaborations, approvedReviews),
    [collaborations, approvedReviews]
  );

  const hasAnyCountryClients = countryClientsMap.size > 0 || unassignedClients.length > 0;

  // 2. Complete Dynamic List of Configured Working Countries (India FIRST, then all CMS working countries)
  const workingCountries = useMemo(() => {
    const byCode = new Map();

    // Index all CMS configured hub locations first, preserving built-in hub fallback when no CMS config exists yet
    const hasExplicitLocations = Array.isArray(cmsConfig?.locations) && cmsConfig.locations.length > 0;
    const hasExplicitCountries = Array.isArray(cmsConfig?.countries) && cmsConfig.countries.length > 0;
    const cmsLocs = hasExplicitLocations
      ? cmsConfig.locations
      : (!cmsLoaded || !hasExplicitCountries ? GLOBAL_LOCATIONS : []);

    cmsLocs
      .filter((loc) => loc && loc.active !== false && !loc.isDemo)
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
      .filter((c) => c && c.active !== false && !c.isDemo)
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
      const code = resolveIsoCode(collab?.countryCode, collab?.country, collab?.city);
      if (!code || byCode.has(code)) return;
      const geoPreset = COUNTRY_COORDINATE_LOOKUP[code];
      const lat = Number.isFinite(Number(collab.latitude ?? collab.lat))
        ? Number(collab.latitude ?? collab.lat)
        : geoPreset?.lat ?? 20;
      const lon = Number.isFinite(Number(collab.longitude ?? collab.lon))
        ? Number(collab.longitude ?? collab.lon)
        : geoPreset?.lon ?? 0;
      const resolvedName = String(collab.country || "").trim() || getCountryNameByCode(code) || code;

      byCode.set(code, {
        id: `country-${code.toLowerCase()}`,
        code,
        name: resolvedName,
        city: collab.city || geoPreset?.city || "",
        label: collab.city ? `${collab.city}, ${resolvedName}` : resolvedName,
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

  useEffect(() => {
    setFocusedOrbitCountry((prev) => {
      if (!prev) return null;
      const prevCode = resolveIsoCode(prev.countryCode, prev.country, prev.city);
      const stillPresent = workingCountries.some((c) => c.code === prevCode);
      return stillPresent ? prev : null;
    });
    setScrollActiveCountry((prev) => {
      if (!prev) return null;
      const match = workingCountries.find((c) => c.code === prev.code);
      if (!match) activeScrollCodeRef.current = null;
      return match || null;
    });
  }, [workingCountries]);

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

  const firstPopulatedCountry = useMemo(() => {
    for (const c of workingCountries) {
      const list = countryClientsMap.get(c.code) || [];
      if (list.some((item) => Boolean(item.testimonial))) return c;
    }
    for (const c of workingCountries) {
      if ((countryClientsMap.get(c.code) || []).length > 0) return c;
    }
    return null;
  }, [workingCountries, countryClientsMap]);

  const hasCountryTestimonials = useMemo(() => {
    for (const list of countryClientsMap.values()) {
      if (list.some((item) => Boolean(item.testimonial))) return true;
    }
    return false;
  }, [countryClientsMap]);

  const activeCountryHasTestimonial = useMemo(
    () => activeCountryClients.some((item) => Boolean(item.testimonial)),
    [activeCountryClients]
  );

  const useUnassignedFallback =
    unassignedClients.length > 0 &&
    (countryClientsMap.size === 0 || (!hasCountryTestimonials && unassignedClients.some((item) => Boolean(item.testimonial))));

  const preferTestimonialCountry =
    !focusedOrbitCountry &&
    !activeCountryHasTestimonial &&
    hasCountryTestimonials &&
    firstPopulatedCountry &&
    lastOrbitProgressRef.current < 0.05 &&
    (!scrollActiveCountry || scrollActiveCountry.code === workingCountries[0]?.code);

  const showcaseCountry = !useUnassignedFallback && countryClientsMap.size > 0
    ? !preferTestimonialCountry && activeCountryClients.length > 0
      ? activeCountry
      : firstPopulatedCountry || activeCountry
    : activeCountry || { id: "global", code: "", name: "Global", flag: "🌐" };
  const showcaseClients = !useUnassignedFallback && countryClientsMap.size > 0
    ? showcaseCountry?.code
      ? countryClientsMap.get(showcaseCountry.code) || []
      : []
    : unassignedClients;

  const allHubLocations = useMemo(() => {
    const hubMap = new Map();
    allLocations.forEach((loc) => {
      if (!loc || loc.active === false) return;
      const code = resolveIsoCode(loc.countryCode, loc.country, loc.city) || String(loc.country || "").toUpperCase();
      const cityKey = `${code}:${String(loc.city || loc.country || loc.id).trim().toLowerCase()}`;
      if (!hubMap.has(cityKey)) {
        hubMap.set(cityKey, loc);
      }
    });

    collaborations.forEach((collab) => {
      if (!collab || collab.published === false || collab.active === false || collab.isPublished === false) return;
      const code = resolveIsoCode(collab.countryCode, collab.country, collab.city);
      const cityName = String(collab.city || "").trim();
      const countryName = String(collab.country || "").trim() || getCountryNameByCode(code);
      if (!cityName && !countryName && !code) return;
      const geoPreset = COUNTRY_COORDINATE_LOOKUP[code];
      const rawLat = collab.latitude ?? collab.lat;
      const rawLon = collab.longitude ?? collab.lon;
      const hasCoords =
        rawLat !== null &&
        rawLat !== undefined &&
        rawLat !== "" &&
        rawLon !== null &&
        rawLon !== undefined &&
        rawLon !== "" &&
        Number.isFinite(Number(rawLat)) &&
        Number.isFinite(Number(rawLon));
      const lat = hasCoords ? Number(rawLat) : geoPreset?.lat ?? 20;
      const lon = hasCoords ? Number(rawLon) : geoPreset?.lon ?? 0;
      const resolvedCountry = countryName || geoPreset?.city || code;
      const resolvedCity = cityName || geoPreset?.city || resolvedCountry;
      const cityKey = `${code || resolvedCountry.toUpperCase()}:${resolvedCity.toLowerCase()}`;
      if (!hubMap.has(cityKey)) {
        hubMap.set(cityKey, {
          id: `hub-${(code || "xx").toLowerCase()}-${resolvedCity.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          country: resolvedCountry,
          city: resolvedCity,
          label: cityName ? `${cityName}, ${resolvedCountry}` : resolvedCountry,
          countryCode: code ? code.toLowerCase() : "",
          lat,
          lon,
          active: true
        });
      }
    });

    return Array.from(hubMap.values());
  }, [allLocations, collaborations]);

  const globeActiveLocation = useMemo(() => {
    if (focusedOrbitCountry) return focusedOrbitCountry;
    const isInitialUnpopulatedDefault =
      (activeCountryClients.length === 0 || (!activeCountryHasTestimonial && hasCountryTestimonials)) &&
      firstPopulatedCountry &&
      lastOrbitProgressRef.current < 0.05 &&
      (!scrollActiveCountry || scrollActiveCountry.code === workingCountries[0]?.code);
    const targetCountry = isInitialUnpopulatedDefault
      ? firstPopulatedCountry
      : scrollActiveCountry || workingCountries[0];
    if (targetCountry) {
      const matchedHub = allHubLocations.find(
        (loc) => resolveIsoCode(loc.countryCode, loc.country, loc.city) === targetCountry.code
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
    return allHubLocations[0] || GLOBAL_LOCATIONS[0];
  }, [focusedOrbitCountry, activeCountryClients.length, activeCountryHasTestimonial, hasCountryTestimonials, firstPopulatedCountry, scrollActiveCountry, workingCountries, allHubLocations]);

  const handleGlobeSelectLocation = useCallback((idx, locId) => {
    const matchLoc = locId
      ? allHubLocations.find((l) => l.id === locId)
      : allHubLocations[idx % Math.max(1, allHubLocations.length)];
    if (matchLoc) {
      setFocusedOrbitCountry(matchLoc);
      manualAnchorProgressRef.current = lastOrbitProgressRef.current;
    }
  }, [allHubLocations]);

  const handleOrbitCountryClick = (country) => {
    const matchedHub = allHubLocations.find(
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

  // Proportional responsive geometry fitted safely inside the orbital container across all screen sizes
  const orbitGeometry = useMemo(() => {
    const { width, height } = stageDims;
    const viewportW = typeof window !== "undefined" ? window.innerWidth : width;
    const isPhone = viewportW < 640;
    const isSmallTablet = viewportW >= 640 && viewportW < 768;
    const isMobile = viewportW < 768;
    const isTablet = viewportW >= 768 && viewportW < 1024;
    const isLaptop = viewportW >= 1024 && (width < 620 || height < 500);

    const targetGlobe = isPhone ? 138 : isSmallTablet ? 166 : isTablet ? 218 : isLaptop ? 274 : 316;
    const targetRx = isPhone ? 132 : isSmallTablet ? 185 : isTablet ? 168 : isLaptop ? 248 : 272;
    const targetRy = isPhone ? 84 : isSmallTablet ? 98 : isTablet ? 156 : isLaptop ? 196 : 216;

    const padX = isPhone ? 18 : isSmallTablet ? 22 : isTablet ? 22 : 38;
    const padY = isPhone ? 14 : isSmallTablet ? 16 : isTablet ? 18 : 26;

    const maxRx = Math.max(58, Math.floor(width / 2 - padX));
    const maxRy = Math.max(58, Math.floor(height / 2 - padY));

    const orbitRx = Math.round(Math.min(targetRx, maxRx));
    const orbitRy = Math.round(Math.min(targetRy, maxRy));
    const minGlobe = isPhone ? 104 : 150;
    const globeDim = Math.round(
      Math.max(
        minGlobe,
        Math.min(
          targetGlobe,
          orbitRx * (isMobile ? 1.48 : 1.24),
          orbitRy * (isMobile ? 1.54 : 1.28)
        )
      )
    );

    return { globeDim, orbitRx, orbitRy, isMobile, isTablet };
  }, [stageDims]);

  // GPU-accelerated 3D orbital & growth-bar scroll synchronization (reversible when scrolling up)
  const applyOrbitProgress = useCallback(
    (progressVal, reducedMotion = false) => {
      const p = clamp01(progressVal);
      lastOrbitProgressRef.current = p;

      const barGrowFactor = reducedMotion ? 1 : easeOutCubic(clamp01(p / 0.42));
      GROWTH_BAR_PROFILES.forEach((profile, idx) => {
        const barEl = growthBarsRef.current[idx];
        if (!barEl) return;
        const scaleY = profile.baseScale + (1 - profile.baseScale) * barGrowFactor;
        barEl.style.transform = `scaleY(${scaleY.toFixed(3)})`;
      });

      const count = workingCountries.length;
      if (count === 0) return;

      const { orbitRx, orbitRy, isMobile, isTablet } = orbitGeometry;
      const startAngleRad = Math.PI * 0.46; // Balanced angular distribution around the globe

      const orbitT = reducedMotion ? 0 : smoothstep(0.32, 0.94, p);
      const orbitSweepRad = orbitT * (Math.PI * 1.18);

      const revealWindow = easeOutCubic(clamp01(p / 0.24));
      // Only separate if an unusually dense CMS list (>14 countries) shares a small mobile ring
      const useCollisionAvoidance = (isMobile || stageDims.width < 480) && count > 14;

      const tileW = isMobile ? 27 : isTablet ? 32 : 46;
      const tileH = isMobile ? 18 : isTablet ? 22 : 31;

      let frontMostCountry = null;
      let frontMostDepth = -2;
      const visibleNodes = [];

      for (let i = 0; i < count; i++) {
        const el = countryItemRefs.current[i];
        const baseAngle = startAngleRad + (i / count) * Math.PI * 2;
        const theta = baseAngle + orbitSweepRad;

        const cosA = Math.cos(theta);
        const sinA = Math.sin(theta);
        const depth = sinA;

        if (depth > frontMostDepth) {
          frontMostDepth = depth;
          frontMostCountry = workingCountries[i];
        }

        if (!el) continue;

        const itemReveal = reducedMotion
          ? 1
          : 0.72 + 0.28 * clamp01(revealWindow * 1.15 - (i / Math.max(1, count - 1)) * 0.15);

        const revealRadius = 0.90 + 0.10 * itemReveal;
        const x = cosA * orbitRx * revealRadius;
        const y = sinA * orbitRy * revealRadius;

        const depthOpacityMod = 0.86 + (depth + 1) * 0.07;

        visibleNodes.push({
          el,
          x,
          y,
          depth,
          finalAlphaBase: itemReveal,
          depthOpacityMod,
          estW: tileW,
          estH: tileH
        });
      }

      if (useCollisionAvoidance && visibleNodes.length > 1) {
        for (let pass = 0; pass < 4; pass++) {
          for (let a = 0; a < visibleNodes.length; a++) {
            for (let b = a + 1; b < visibleNodes.length; b++) {
              const A = visibleNodes[a];
              const B = visibleNodes[b];
              const reqX = (A.estW + B.estW) * 0.5 + 8;
              const reqY = (A.estH + B.estH) * 0.5 + 8;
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
        // Translate only (no per-flag scale or perspective skew) so every orbiting flag keeps identical pixel dimensions
        node.el.style.transform = `translate3d(calc(-50% + ${node.x.toFixed(1)}px), calc(-50% + ${node.y.toFixed(1)}px), 0px)`;
        node.el.style.opacity = (node.finalAlphaBase * node.depthOpacityMod).toFixed(3);
        node.el.style.zIndex = String(node.depth > 0.1 ? 32 : 21);
      }

      if (manualAnchorProgressRef.current !== null && Math.abs(p - manualAnchorProgressRef.current) >= 0.08) {
        manualAnchorProgressRef.current = null;
        setFocusedOrbitCountry(null);
      }

      const nextVisible = count > 0;
      if (scrollVisibleRef.current !== nextVisible) {
        scrollVisibleRef.current = nextVisible;
        setOrbitStageVisible(nextVisible);
      }

      if (frontMostCountry && frontMostCountry.code !== activeScrollCodeRef.current) {
        activeScrollCodeRef.current = frontMostCountry.code;
        setScrollActiveCountry(frontMostCountry);
      }
    },
    [workingCountries, orbitGeometry, stageDims.width]
  );

  // Isolated GSAP ScrollTrigger Pin & Timeline strictly scoped to #global-reach across desktop, tablet & mobile
  useEffect(() => {
    applyOrbitProgressRef.current = applyOrbitProgress;
  }, [applyOrbitProgress]);

  useEffect(() => {
    if (typeof window === "undefined" || !sectionTrackRef.current || !stageRef.current || !isEnabled) {
      return undefined;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    applyOrbitProgressRef.current?.(lastOrbitProgressRef.current, reducedMotion);
  }, [isEnabled, workingCountries, orbitGeometry]);

  useEffect(() => {
    if (!isEnabled) return undefined;
    scheduleScrollTriggerRefresh();
  }, [isEnabled, workingCountries.length, hasAnyCountryClients]);

  useEffect(() => {
    if (typeof window === "undefined" || !sectionTrackRef.current || !stageRef.current || !isEnabled) {
      return undefined;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      applyOrbitProgressRef.current?.(0.45, true);
      return undefined;
    }

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        id: "global-reach-pin",
        trigger: sectionTrackRef.current,
        refreshPriority: 40,
        invalidateOnRefresh: true,
        start: () => computeStickyStartTop(),
        end: () => computeStickyEndBottom(stageRef.current),
        onRefresh: (self) => {
          applyOrbitProgressRef.current?.(self.progress, false);
        },
        onUpdate: (self) => {
          applyOrbitProgressRef.current?.(self.progress, false);
        }
      });

      stRef.current = st;
      scheduleScrollTriggerRefresh();
      applyOrbitProgressRef.current?.(st.progress, false);
    }, sectionTrackRef);

    return () => {
      stRef.current = null;
      ctx.revert();
    };
  }, [isEnabled]);

  if (!isEnabled) {
    return null;
  }

  return (
    <section
      id="global-reach"
      ref={sectionTrackRef}
      aria-label="Why we're the smart choice for growth"
      className="relative z-10 bg-[#F7F4EC] overflow-clip scroll-mt-16 sm:scroll-mt-[72px] transition-colors duration-500"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
          <ConnectedSectionBackground
            variant="global-reach"
            targetRef={sectionTrackRef}
            grainId="global-reach-plaster-grain"
          />
        </div>
      </div>

      <div
        ref={stageRef}
        style={{
          top: "var(--pin-nav-h, 72px)",
          minHeight: "var(--pin-stage-min-h, calc(100svh - 64px))"
        }}
        className={`sticky z-10 w-full overflow-x-clip flex flex-col justify-center ${STICKY_STAGE_PAD_CLASS}`}
      >
      <Container className="relative z-10">
        {/* ================= 1. TOP CENTERED EDITORIAL HEADING ================= */}
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0.9, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-[780px] mx-auto text-center mb-3 sm:mb-6 lg:mb-8"
        >
          <div className="inline-flex items-center justify-center gap-2.5 sm:gap-4 mb-1 sm:mb-2">
            <span aria-hidden="true" className="h-[1px] w-7 sm:w-14 bg-[#263D2D]/25" />
            <span className="font-sans text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-[#4C584D]">
              Why We&apos;re the
            </span>
            <span aria-hidden="true" className="h-[1px] w-7 sm:w-14 bg-[#263D2D]/25" />
          </div>

          <h2 className="font-heading text-[1.72rem] sm:text-[2.65rem] md:text-[3.1rem] lg:text-[3.55rem] font-normal tracking-[-0.02em] leading-[1.08] text-[#121713]">
            Smart Choice for{" "}
            <span className="relative inline-block italic text-[#1D5E32]">
              Growth
              <svg
                aria-hidden="true"
                viewBox="0 0 180 14"
                fill="none"
                className="pointer-events-none absolute -bottom-1 left-0 w-full h-[6px] sm:h-[10px]"
                preserveAspectRatio="none"
              >
                <path
                  d="M3 10C48 3 122 2 177 8"
                  stroke="#1D5E32"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
        </m.div>

        {/* ================= 2. RESPONSIVE TWO-COLUMN ON TABLET/DESKTOP, FULL-WIDTH STACKED ON MOBILE ================= */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-3 sm:gap-5 md:gap-6 lg:gap-10 items-center">
        {/* LEFT COLUMN: Editorial Headline, 3 KPI Cards, Growth Curve & Client Social Proof */}
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0.9, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-2.5 sm:gap-4 lg:gap-6 min-w-0"
        >
          {/* Two-Tone Editorial Headline */}
          <h3 className="font-heading text-[1.28rem] sm:text-[1.6rem] lg:text-[2.15rem] font-normal leading-[1.12] tracking-[-0.015em] text-[#121713]">
            <span className="italic text-[#1D5E32] block">Content Built to Drive</span>
            <span className="font-semibold text-[#121713] block">Results That Matter</span>
          </h3>

          {/* Three Balanced KPI Cards: Countries, City Hubs, Deep Forest-Green Studios Spotlight */}
          <div
            data-testid="growth-kpi-cards"
            className="grid grid-cols-3 gap-2 md:gap-2 lg:gap-3"
          >
            {/* Card 1: Active Country Flag & Count */}
            <div className="flex items-center gap-2 rounded-[12px] sm:rounded-[14px] bg-white/90 border border-[#E2DDD0] px-2.5 py-2 md:px-2.5 md:py-2 lg:px-3 lg:py-2.5 shadow-[0_6px_18px_rgba(24,38,26,0.06)] min-w-0">
              {activeCountry && (
                <span
                  aria-label="Active destination flag"
                  className="inline-flex items-center shrink-0"
                  data-active-country-flag={activeCountry.code}
                >
                  <UniformFlagTile
                    country={activeCountry}
                    sizeClass="h-[15px] w-[22px] md:h-[18px] md:w-[27px] lg:h-[20px] lg:w-[30px] rounded-[2.5px] sm:rounded-[3px] p-[1px]"
                  />
                </span>
              )}
              <div className="min-w-0">
                <p className="font-sans text-[15px] md:text-[16px] lg:text-[19px] font-bold text-[#141E15] tabular-nums leading-[1.05]">
                  {workingCountries.length}
                </p>
                <p className="mt-[2px] font-sans text-[10px] lg:text-[10.5px] font-medium tracking-[-0.01em] text-[#4F5D50] leading-[1.15] whitespace-nowrap">
                  {workingCountries.length === 1 ? "Country" : "Countries"}
                </p>
              </div>
            </div>

            {/* Card 2: City Hubs */}
            <div className="flex items-center gap-2 rounded-[12px] sm:rounded-[14px] bg-white/90 border border-[#E2DDD0] px-2.5 py-2 md:px-2.5 md:py-2 lg:px-3 lg:py-2.5 shadow-[0_6px_18px_rgba(24,38,26,0.06)] min-w-0">
              <span className="flex h-6 w-6 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-full bg-[#F1EFE7] text-[#263D2D]">
                <MapPin
                  style={{
                    width: "13px",
                    height: "13px",
                    flexShrink: 0
                  }}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className="font-sans text-[15px] md:text-[16px] lg:text-[19px] font-bold text-[#141E15] tabular-nums leading-[1.05]">
                  {allHubLocations.length}
                </p>
                <p className="mt-[2px] font-sans text-[10px] lg:text-[10.5px] font-medium tracking-[-0.01em] text-[#4F5D50] leading-[1.15] whitespace-nowrap">
                  {allHubLocations.length === 1 ? "City Hub" : "City Hubs"}
                </p>
              </div>
            </div>

            {/* Card 3: Forest Green Spotlight Studios / Regions */}
            <div className="flex items-center gap-2 rounded-[12px] sm:rounded-[14px] bg-[#16512B] text-white px-2.5 py-2 md:px-2.5 md:py-2 lg:px-3 lg:py-2.5 shadow-[0_10px_24px_rgba(22,81,43,0.22)] min-w-0">
              <Clapperboard
                style={{
                  width: "15px",
                  height: "15px",
                  flexShrink: 0
                }}
                className="text-white/95"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-sans text-[15px] md:text-[16px] lg:text-[19px] font-bold text-white tabular-nums leading-[1.05]">
                  {collaborations.length > 0 ? collaborations.length : workingCountries.length}
                </p>
                <p className="mt-[2px] font-sans text-[10px] lg:text-[10.5px] font-medium tracking-[-0.01em] text-white/90 leading-[1.15] whitespace-nowrap">
                  {collaborations.length > 0
                    ? collaborations.length === 1
                      ? "Studio"
                      : "Studios"
                    : "Regions"}
                </p>
              </div>
            </div>
          </div>

          {/* Ascending Sage-to-Forest Growth Bars + Curved Trend Arrow */}
          <div className="pt-1 sm:pt-2 select-none" aria-hidden="true">
            <div className="relative flex items-end gap-1.5 sm:gap-2 h-[46px] sm:h-[60px] md:h-[74px] lg:h-[86px] max-w-[235px] sm:max-w-[290px]">
              {/* Curved Upward Forest-Green Trend Arrow Above Bars */}
              <svg
                viewBox="0 0 240 46"
                fill="none"
                className="pointer-events-none absolute -top-2 sm:-top-3 left-0 w-[86%] h-[22px] sm:h-[38px] z-10 overflow-visible"
              >
                <path
                  d="M6 40 C 78 36, 148 24, 212 6"
                  stroke="#1D5E32"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M204 4 L214 5.5 L208 14"
                  stroke="#1D5E32"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {GROWTH_BAR_PROFILES.map((bar, idx) => {
                const isPeak = idx === GROWTH_BAR_PROFILES.length - 1;
                const isMidHigh = idx >= GROWTH_BAR_PROFILES.length - 4;
                return (
                  <div
                    key={bar.id}
                    className="relative flex-1 flex flex-col items-center justify-end h-full"
                  >
                    <div
                      ref={(el) => {
                        growthBarsRef.current[idx] = el;
                      }}
                      style={{
                        height: `${bar.heightPct}%`,
                        transformOrigin: "bottom",
                        transform: `scaleY(${bar.baseScale})`
                      }}
                      className={`w-full rounded-t-[2px] sm:rounded-t-[5px] transition-colors duration-300 ${
                        isPeak
                          ? "bg-[#16512B]"
                          : isMidHigh
                            ? "bg-[#7FA381]"
                            : idx >= 2
                              ? "bg-[#B8C7B7]"
                              : "bg-[#DFE6DB]"
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Editorial Client Proof, Ratings & Partner Badges Below Chart Inside Same Left Column */}
          {hasAnyCountryClients && showcaseClients.length > 0 && (
            <div className="w-full min-w-0">
              <CountryClientsShowcase
                country={showcaseCountry}
                clients={showcaseClients}
                visible={orbitStageVisible || Boolean(focusedOrbitCountry) || Boolean(showcaseCountry)}
                flagElement={
                  showcaseCountry ? (
                    <UniformFlagTile
                      country={showcaseCountry}
                      sizeClass="h-[16px] w-[24px] sm:h-[20px] sm:w-[30px] rounded-[2.5px] sm:rounded-[3px] p-[1px]"
                    />
                  ) : null
                }
              />
            </div>
          )}
        </m.div>

        {/* RIGHT COLUMN: Glowing Orbital Halo + 3D Interactive Earth + Uniform Floating Country Flags */}
        <div className="w-full flex items-center justify-center">
          <div
            ref={orbitStageRef}
            className="relative h-[212px] sm:h-[250px] md:h-[360px] lg:h-[400px] xl:h-[430px] w-full flex items-center justify-center select-none"
          >
            {/* Subtle Warm-Gold Orbital Halo Ring Around Earth */}
            <svg
              aria-hidden="true"
              width="2"
              height="2"
              viewBox="-1 -1 2 2"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ overflow: "visible" }}
            >
              <ellipse
                cx="0"
                cy="0"
                rx={orbitGeometry.orbitRx}
                ry={orbitGeometry.orbitRy}
                fill="none"
                stroke="rgba(205, 173, 108, 0.34)"
                strokeWidth="1.15"
              />
              <ellipse
                cx="0"
                cy="0"
                rx={Math.round(orbitGeometry.globeDim * 0.72)}
                ry={Math.round(orbitGeometry.globeDim * 0.25)}
                transform="rotate(-18)"
                fill="none"
                stroke="rgba(224, 194, 128, 0.42)"
                strokeWidth="1.25"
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
                    <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full border-2 border-[#CBD6C5] border-t-[#263D2D] animate-spin" />
                  </div>
                }
              >
                {globeRequested && <Interactive3DGlobe
                  activeLocation={globeActiveLocation}
                  locations={allHubLocations}
                  collaborations={collaborations}
                  onSelectLocation={handleGlobeSelectLocation}
                  fillContainer={true}
                />}
              </Suspense>
            </div>

            {/* Uniform Equally Sized Orbiting Country Flags */}
            <div className="absolute inset-0 pointer-events-none">
              {workingCountries.map((country, idx) => {
                const activeIso = resolveIsoCode(
                  globeActiveLocation?.countryCode,
                  globeActiveLocation?.country
                );
                const isSelected = Boolean(activeIso && activeIso === country.code);
                const orbitFlagSizeClass = orbitGeometry.isMobile
                  ? "h-[18px] w-[27px] rounded-[3px] p-[1px]"
                  : orbitGeometry.isTablet
                    ? "h-[22px] w-[32px] rounded-[4px] p-[1.5px]"
                    : "h-[31px] w-[46px] rounded-[5px] p-[2px]";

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
                    aria-label={`Select ${country.name}`}
                    aria-pressed={isSelected}
                    className="global-reach-orbit-country group absolute left-1/2 top-1/2 inline-flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer pointer-events-auto transition-opacity duration-200"
                    style={{
                      opacity: 0.86,
                      transform: "translate3d(-50%, -50%, 0px)",
                      boxShadow: "none"
                    }}
                  >
                    <UniformFlagTile
                      country={country}
                      sizeClass={orbitFlagSizeClass}
                      shadowClass={
                        isSelected
                          ? "shadow-[0_6px_16px_rgba(200,109,59,0.32)] ring-2 ring-[#C86D3B] ring-offset-1 ring-offset-[#F7F4EC]"
                          : "shadow-[0_4px_12px_rgba(21,36,23,0.14)] ring-1 ring-white/90 group-hover:ring-[#263D2D]/35 group-hover:shadow-[0_6px_14px_rgba(21,36,23,0.2)]"
                      }
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        </div>
      </Container>
      </div>
      {!shouldReduceMotion && (
        <div
          aria-hidden="true"
          style={{ height: "calc(var(--pin-vh, 100svh) * 1.65)" }}
          className="pointer-events-none w-full"
        />
      )}
    </section>
  );
}
