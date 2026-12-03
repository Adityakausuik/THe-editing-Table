/* global BroadcastChannel, ResizeObserver */
import { useEffect, useState, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ChevronRight, RotateCcw } from "lucide-react";
import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import { buildGlobalReachHierarchy, resolveIsoCode, isValidLatLon } from "../../lib/globalReachHierarchy.js";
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

function formatShowcaseClients(countryNode) {
  if (!countryNode) return [];
  const seenIds = new Set();
  const list = [];

  (countryNode.clients || []).forEach((item) => {
    const primaryName = item.clientName || item.brandName || item.name || "";
    const companySub = item.clientName && item.brandName && item.brandName !== item.clientName ? item.brandName : "";
    const photo = item.clientPhoto || item.logo || item.coverImage || "";
    const testimonial = item.testimonial || item.shortDescription || item.fullDescription || "";
    if (!primaryName && !testimonial && !photo) return;
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    list.push({
      id: `collab-${item.id}`,
      rawCollab: item,
      isCollaboration: true,
      name: primaryName,
      company: companySub,
      photo,
      portfolioThumbnail: item.coverImage || "",
      videoUrl: item.videoUrl || "",
      collaborationDate: item.collaborationDate || "",
      testimonial,
      rating: parseFiniteRating(item.rating),
      displayOrder: item.order ?? 999
    });
  });

  // Include approved standalone reviews not already represented as collaboration items
  const existingNames = new Set(
    list.flatMap((c) => [c.name, c.company].filter(Boolean).map((s) => s.toLowerCase()))
  );
  (countryNode.reviews || []).forEach((review) => {
    if (!review || (review.status && review.status !== "approved")) return;
    const id = review._id || review.id;
    const rawName = String(review.name || review.clientName || review.company || "").trim();
    const rawCompany = String(review.company || "").trim();
    if (!id || (!rawName && !review.message)) return;
    if (rawName && existingNames.has(rawName.toLowerCase())) return;
    list.push({
      id: `review-${id}`,
      isCollaboration: false,
      name: rawName,
      company: rawName && rawCompany && rawCompany !== rawName ? rawCompany : "",
      photo: String(review.profileImage || review.projectImage || "").trim(),
      portfolioThumbnail: String(review.projectImage || "").trim(),
      collaborationDate: review.createdAt ? String(review.createdAt).slice(0, 10) : "",
      testimonial: String(review.message || review.reviewText || review.quote || review.title || "").trim(),
      rating: parseFiniteRating(review.rating),
      displayOrder: 1000
    });
  });

  return list.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
}

import { GLOBAL_LOCATIONS } from "../../data/globalLocations.js";
import { getFlagEmoji } from "../../admin/data/countries.js";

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
  const viewLevelRef = useRef("global");

  const [cmsConfig, setCmsConfig] = useState(null);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [collaborations, setCollaborations] = useState([]);
  const [approvedReviews, setApprovedReviews] = useState([]);
  const [scrollActiveCountry, setScrollActiveCountry] = useState(null);
  const [orbitStageVisible, setOrbitStageVisible] = useState(false);

  // 3-Level Interactive Zoom State ("global" | "country" | "city" | "company")
  const [viewLevel, setViewLevel] = useState("global");
  const [selectedCountryCode, setSelectedCountryCode] = useState(null);
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  viewLevelRef.current = viewLevel;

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

  // 2. Unified 3-level Hierarchy built strictly from DB CMS config, Collaborations & Approved Reviews
  const hierarchy = useMemo(() => {
    const effectiveConfig = cmsConfig
      ? cmsConfig
      : (!cmsLoaded ? { locations: GLOBAL_LOCATIONS, countries: [], cities: [] } : null);
    return buildGlobalReachHierarchy({
      cmsConfig: effectiveConfig,
      collaborations,
      approvedReviews
    });
  }, [cmsConfig, cmsLoaded, collaborations, approvedReviews]);

  // Order countries with India leading progressively first on scroll orbit
  const workingCountries = useMemo(() => {
    return (hierarchy.countries || []).slice().sort((a, b) => {
      const aIsIndia = a.code === "IN" || String(a.name || "").trim().toLowerCase() === "india";
      const bIsIndia = b.code === "IN" || String(b.name || "").trim().toLowerCase() === "india";
      if (aIsIndia && !bIsIndia) return -1;
      if (!aIsIndia && bIsIndia) return 1;
      return (a.order ?? 999) - (b.order ?? 999);
    });
  }, [hierarchy.countries]);

  // Flat global-mode client showcase map built from the same hierarchy + approved reviews
  const countryClientsMap = useMemo(() => {
    const map = new Map();
    workingCountries.forEach((countryNode) => {
      const formatted = formatShowcaseClients(countryNode);
      if (formatted.length > 0) map.set(countryNode.code, formatted);
    });
    return map;
  }, [workingCountries]);

  const hasAnyCountryClients = countryClientsMap.size > 0;

  const selectedCountry = useMemo(() => {
    if (!selectedCountryCode) return null;
    return workingCountries.find((c) => c.code === selectedCountryCode) || null;
  }, [workingCountries, selectedCountryCode]);

  const activeCountry = useMemo(() => {
    if (viewLevel !== "global" && selectedCountry) return selectedCountry;
    return scrollActiveCountry || workingCountries[0] || null;
  }, [viewLevel, selectedCountry, scrollActiveCountry, workingCountries]);

  const selectedCity = useMemo(() => {
    if (!selectedCountry || !selectedCityId) return null;
    return (
      selectedCountry.cities.find(
        (c) => c.id === selectedCityId || c.key === selectedCityId || c.name.toLowerCase() === String(selectedCityId).toLowerCase()
      ) || null
    );
  }, [selectedCountry, selectedCityId]);

  const selectedCompany = useMemo(() => {
    if (!selectedCompanyId) return null;
    const pool = selectedCity?.clients?.length
      ? selectedCity.clients
      : selectedCountry?.clients || [];
    return pool.find((c) => c.id === selectedCompanyId || c._id === selectedCompanyId) || null;
  }, [selectedCity, selectedCountry, selectedCompanyId]);

  const activeCountryClients = useMemo(() => {
    if (!activeCountry?.code) return [];
    return countryClientsMap.get(activeCountry.code) || [];
  }, [countryClientsMap, activeCountry?.code]);

  const globeActiveLocation = useMemo(() => {
    const targetCountry = activeCountry || workingCountries[0];
    if (targetCountry) {
      const matchedHub = allLocations.find(
        (loc) => resolveIsoCode(loc.countryCode, loc.country) === targetCountry.code
      );
      if (matchedHub) {
        return {
          ...matchedHub,
          lat: Number.isFinite(Number(targetCountry.lat)) ? targetCountry.lat : matchedHub.lat,
          lon: Number.isFinite(Number(targetCountry.lon)) ? targetCountry.lon : matchedHub.lon
        };
      }
      if (isValidLatLon(targetCountry.lat, targetCountry.lon)) {
        return {
          id: targetCountry.id,
          country: targetCountry.name,
          city: targetCountry.primaryCity || targetCountry.name,
          label: targetCountry.label || targetCountry.name,
          countryCode: targetCountry.code.toLowerCase(),
          lat: targetCountry.lat,
          lon: targetCountry.lon
        };
      }
    }
    return allLocations[0] || GLOBAL_LOCATIONS[0];
  }, [activeCountry, workingCountries, allLocations]);

  // Interactive Zoom & Navigation Callbacks
  const handleSelectCountry = useCallback((country) => {
    if (!country) return;
    const code = resolveIsoCode(country.code || country.countryCode, country.name || country.country);
    if (!code) return;
    setSelectedCountryCode(code);
    setSelectedCityId(null);
    setSelectedCompanyId(null);
    setViewLevel("country");
  }, []);

  const handleGlobeSelectLocation = useCallback(
    (idx, locId) => {
      const matchLoc = locId
        ? allLocations.find((l) => l.id === locId)
        : allLocations[idx % Math.max(1, allLocations.length)];
      if (!matchLoc) return;
      const code = resolveIsoCode(matchLoc.countryCode, matchLoc.country);
      const foundCountry = workingCountries.find((c) => c.code === code);
      if (foundCountry) {
        handleSelectCountry(foundCountry);
      }
    },
    [allLocations, workingCountries, handleSelectCountry]
  );

  const handleSelectCity = useCallback((city) => {
    if (!city) return;
    setSelectedCityId(city.id);
    setSelectedCompanyId(null);
    setViewLevel("city");
  }, []);

  const handleSelectCompany = useCallback(
    (company) => {
      if (!company) return;
      const compCode = resolveIsoCode(company.countryCode, company.country) || selectedCountryCode;
      const ownerCountry = workingCountries.find((c) => c.code === compCode) || selectedCountry;
      if (ownerCountry) {
        setSelectedCountryCode(ownerCountry.code);
        const cityName = String(company.city || "").trim().toLowerCase();
        const ownerCity = cityName
          ? ownerCountry.cities.find((ct) => ct.name.toLowerCase() === cityName)
          : null;
        setSelectedCityId(ownerCity ? ownerCity.id : null);
      }
      setSelectedCompanyId(String(company.id || company._id));
      setViewLevel("company");
    },
    [selectedCountryCode, workingCountries, selectedCountry]
  );

  const handleResetGlobe = useCallback(() => {
    setViewLevel("global");
    setSelectedCountryCode(null);
    setSelectedCityId(null);
    setSelectedCompanyId(null);
  }, []);

  const handleBack = useCallback(() => {
    if (viewLevel === "company") {
      setSelectedCompanyId(null);
      if (selectedCity) {
        setViewLevel("city");
      } else {
        setViewLevel("country");
      }
      return;
    }
    if (viewLevel === "city") {
      setSelectedCityId(null);
      setViewLevel("country");
      return;
    }
    handleResetGlobe();
  }, [viewLevel, selectedCity, handleResetGlobe]);

  const handleOrbitCountryClick = (country) => {
    handleSelectCountry(country);
  };

  // Proportional responsive geometry fitted safely inside measured stage dimensions
  const orbitGeometry = useMemo(() => {
    const { width, height } = stageDims;
    const viewportW = typeof window !== "undefined" ? window.innerWidth : width;
    const isMobile = viewportW < 640;
    const isTablet = viewportW >= 640 && viewportW < 1024;
    const isLaptop = viewportW >= 1024 && (width < 1180 || height < 560);
    const isZoomed = viewLevel !== "global";

    const targetGlobe = isZoomed
      ? (isMobile ? 204 : isTablet ? 305 : isLaptop ? 360 : 420)
      : (isMobile ? 96 : isTablet ? 196 : isLaptop ? 255 : 290);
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
    const minGlobe = isZoomed ? (isMobile ? 168 : 210) : (isMobile ? 82 : 132);
    const globeDim = isZoomed
      ? Math.round(Math.max(minGlobe, Math.min(targetGlobe, width - 24, height - 16)))
      : Math.round(Math.max(minGlobe, Math.min(targetGlobe, orbitRx * 1.24, orbitRy * 1.15)));

    return { globeDim, orbitRx, orbitRy, isMobile, isTablet };
  }, [stageDims, viewLevel]);

  const workingCountriesRef = useRef(workingCountries);
  workingCountriesRef.current = workingCountries;
  const orbitGeometryRef = useRef(orbitGeometry);
  orbitGeometryRef.current = orbitGeometry;

  // GPU-accelerated 3D orbital frame update (syncs React active country only when center country changes)
  const applyOrbitProgress = useCallback((progressVal, reducedMotion = false) => {
    const p = clamp01(progressVal);
    lastOrbitProgressRef.current = p;

    const countriesList = workingCountriesRef.current || [];
    const count = countriesList.length;
    if (count === 0) return;

    const { orbitRx, orbitRy, isMobile } = orbitGeometryRef.current;
    const startAngleRad = Math.PI * 0.46; // Front-center focal point for India once section locks cleanly in view

    const orbitT = reducedMotion ? 0 : smoothstep(0.26, 0.9, p);
    const orbitSweepRad = orbitT * (Math.PI * 1.18);
    const exitFade = reducedMotion ? 1 : 1 - smoothstep(0.88, 0.99, p);
    const revealSpan = 0.24;
    const revealDur = 0.11;
    const useMobileClearance = isMobile && count >= 8;

    let frontMostCountry = null;
    let frontMostDepth = -2;
    const visibleNodes = [];

    for (let i = 0; i < count; i += 1) {
      const el = countryItemRefs.current[i];
      const baseAngle = startAngleRad + (i / count) * Math.PI * 2;
      const theta = baseAngle + orbitSweepRad;

      const cosA = Math.cos(theta);
      const sinA = Math.sin(theta);
      const depth = sinA;

      if (depth > frontMostDepth) {
        frontMostDepth = depth;
        frontMostCountry = countriesList[i];
      }

      if (!el) continue;

      if (viewLevelRef.current !== "global") {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }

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

      const labelText = String(countriesList[i]?.name || "");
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
      for (let pass = 0; pass < 4; pass += 1) {
        for (let a = 0; a < visibleNodes.length; a += 1) {
          for (let b = a + 1; b < visibleNodes.length; b += 1) {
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

    for (let k = 0; k < visibleNodes.length; k += 1) {
      const node = visibleNodes[k];
      node.el.style.transform = `translate3d(calc(-50% + ${node.x.toFixed(1)}px), calc(-50% + ${node.y.toFixed(1)}px), 0px) perspective(900px) rotateY(${node.rotYDeg.toFixed(1)}deg) scale(${node.totalScale.toFixed(3)})`;
      node.el.style.opacity = (node.finalAlphaBase * node.depthOpacityMod).toFixed(3);
      node.el.style.zIndex = String(node.depth > 0.1 ? 32 : 21);
      node.el.style.pointerEvents = node.finalAlphaBase > 0.35 ? "auto" : "none";
    }

    const nextVisible = reducedMotion || (p >= 0.05 && p <= 0.94);
    if (scrollVisibleRef.current !== nextVisible) {
      scrollVisibleRef.current = nextVisible;
      setOrbitStageVisible(nextVisible);
    }

    if (viewLevelRef.current !== "global") {
      return;
    }

    if (nextVisible && frontMostCountry && frontMostCountry.code !== activeScrollCodeRef.current) {
      activeScrollCodeRef.current = frontMostCountry.code;
      setScrollActiveCountry(frontMostCountry);
    }
  }, []);

  // Re-sync orbital flag positions immediately when data, viewport geometry, or Reset Globe updates
  useEffect(() => {
    const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    applyOrbitProgress(reducedMotion ? 0.5 : lastOrbitProgressRef.current, reducedMotion);
  }, [workingCountries, orbitGeometry, viewLevel, applyOrbitProgress]);

  // Isolated GSAP ScrollTrigger Timeline strictly scoped to #global-reach (never torn down on clicks)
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

      ScrollTrigger.refresh();
      const initialProg = tween?.scrollTrigger ? tween.scrollTrigger.progress : 0;
      applyOrbitProgress(initialProg, false);
    }, sectionTrackRef);

    return () => ctx.revert();
  }, [isEnabled, applyOrbitProgress]);

  if (!isEnabled) {
    return null;
  }

  const isZoomed = viewLevel !== "global";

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
        className="sticky top-0 h-[100svh] min-h-[580px] w-full overflow-hidden flex flex-col justify-between pt-[132px] sm:pt-[154px] lg:pt-[166px] pb-4 sm:pb-6 select-none"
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

        {/* Borderless Zoom Breadcrumb & Navigation Bar when exploring a Country / City / Company */}
        {isZoomed && (
          <div className="relative z-40 px-4 sm:px-8 lg:px-10 pt-1 pb-1.5 flex flex-wrap items-center justify-between gap-2 text-[#1D2B1F]">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                data-nav-action="back"
                onClick={handleBack}
                className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-[#3A5F3D] hover:text-[#1D2B1F] cursor-pointer transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              <span className="text-[#9AA396] text-xs">|</span>

              <nav aria-label="Location breadcrumb" className="flex items-center gap-1 text-[10.5px] sm:text-xs font-medium min-w-0">
                <button
                  type="button"
                  onClick={handleResetGlobe}
                  className="bg-transparent border-0 p-0 text-[#526B55] hover:text-[#1D2B1F] cursor-pointer"
                >
                  Global
                </button>
                {selectedCountry && (
                  <>
                    <ChevronRight className="h-3 w-3 text-[#9AA396] shrink-0" />
                    <button
                      type="button"
                      onClick={() => handleSelectCountry(selectedCountry)}
                      className={`bg-transparent border-0 p-0 cursor-pointer truncate max-w-[110px] sm:max-w-none ${
                        viewLevel === "country" ? "font-semibold text-[#1D2B1F]" : "text-[#526B55] hover:text-[#1D2B1F]"
                      }`}
                    >
                      {selectedCountry.name}
                    </button>
                  </>
                )}
                {selectedCity && (
                  <>
                    <ChevronRight className="h-3 w-3 text-[#9AA396] shrink-0" />
                    <button
                      type="button"
                      onClick={() => handleSelectCity(selectedCity)}
                      className={`bg-transparent border-0 p-0 cursor-pointer truncate max-w-[100px] sm:max-w-none ${
                        viewLevel === "city" ? "font-semibold text-[#1D2B1F]" : "text-[#526B55] hover:text-[#1D2B1F]"
                      }`}
                    >
                      {selectedCity.name}
                    </button>
                  </>
                )}
                {selectedCompany && viewLevel === "company" && (
                  <>
                    <ChevronRight className="h-3 w-3 text-[#9AA396] shrink-0" />
                    <span className="font-semibold text-[#1D2B1F] truncate max-w-[120px] sm:max-w-[180px]">
                      {selectedCompany.brandName || selectedCompany.name}
                    </span>
                  </>
                )}
              </nav>
            </div>

            <button
              type="button"
              data-nav-action="reset-globe"
              onClick={handleResetGlobe}
              className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-[#1D2B1F] hover:text-[#3A5F3D] cursor-pointer underline underline-offset-4 transition-colors shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Globe
            </button>
          </div>
        )}

        {/* ================= 2. 3D GLOBE + 3D COUNTRY ORBIT RING + COUNTRY / CITY / COMPANY PANEL ================= */}
        <div
          className={
            isZoomed
              ? "relative z-10 flex-1 min-h-0 w-full grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)] sm:grid-rows-1 sm:grid-cols-[minmax(0,1fr)_290px] md:grid-cols-[minmax(0,1fr)_325px] lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_410px] items-center gap-2 sm:gap-5 px-4 sm:pr-6 lg:pr-8 xl:pr-10 sm:pl-4"
              : hasAnyCountryClients
                ? "relative z-10 flex-1 min-h-0 w-full grid grid-cols-[minmax(0,1fr)_37%] sm:grid-cols-[minmax(0,1fr)_248px] md:grid-cols-[minmax(0,1fr)_272px] lg:grid-cols-[minmax(0,1fr)_316px] xl:grid-cols-[minmax(0,1fr)_356px] items-center gap-1 sm:gap-3 pr-2 sm:pr-5 lg:pr-8 xl:pr-10"
                : "relative z-10 flex-1 min-h-0 w-full flex items-center justify-center"
          }
        >
          <div
            ref={orbitStageRef}
            className={
              isZoomed
                ? "relative h-[205px] sm:h-full w-full flex flex-col items-center justify-center"
                : "relative h-full min-h-[300px] w-full flex items-center justify-center"
            }
          >
            {/* Centered Realistic 3D Earth Globe (sized immediately to avoid multi-frame WebGL resize churn) */}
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
                  viewLevel={viewLevel}
                  selectedCountry={selectedCountry}
                  countryCities={selectedCountry?.cities || []}
                  selectedCity={selectedCity}
                  cityCompanies={selectedCity ? selectedCity.clients : (selectedCountry?.clients || [])}
                  selectedCompany={selectedCompany}
                  onSelectLocation={handleGlobeSelectLocation}
                  onSelectCity={handleSelectCity}
                  onSelectCompany={handleSelectCompany}
                  fillContainer={true}
                />
              </Suspense>
            </div>

            {/* Dynamic 3D Orbiting Country Flags & Labels (shown in global scroll mode, hidden smoothly when zoomed) */}
            <div
              className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
                isZoomed ? "opacity-0" : "opacity-100"
              }`}
            >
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

          {(hasAnyCountryClients || isZoomed) && (
            <div className="w-full min-w-0 flex flex-col justify-center">
              <CountryClientsShowcase
                viewLevel={viewLevel}
                country={activeCountry}
                clients={activeCountryClients}
                selectedCity={selectedCity}
                selectedCompany={selectedCompany}
                visible={orbitStageVisible || isZoomed}
                onSelectCity={handleSelectCity}
                onSelectCompany={handleSelectCompany}
                onBack={handleBack}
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

        {/* Borderless Country Switcher Strip while zoomed (desktop & mobile) */}
        {isZoomed && workingCountries.length > 1 && (
          <div className="relative z-40 px-4 sm:px-8 pt-1.5 flex items-center justify-center gap-x-3 sm:gap-x-4 gap-y-1 flex-wrap">
            {workingCountries.map((country) => {
              const isCurrent = selectedCountry?.code === country.code;
              return (
                <button
                  key={`switch-${country.code}`}
                  type="button"
                  data-country-switch={country.code}
                  onClick={() => handleSelectCountry(country)}
                  className={`inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-[10.5px] sm:text-xs cursor-pointer transition-opacity ${
                    isCurrent
                      ? "font-semibold text-[#1D2B1F] opacity-100 underline underline-offset-4"
                      : "font-medium text-[#526B55] opacity-75 hover:opacity-100 hover:text-[#1D2B1F]"
                  }`}
                >
                  <span className="h-3 w-4 overflow-hidden rounded-[2px] inline-flex shrink-0">
                    <CountryFlag
                      code={country.code}
                      country={country.name}
                      flagEmoji={country.flag}
                      flagUrl={country.flagUrl}
                    />
                  </span>
                  <span className="whitespace-nowrap">{country.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
