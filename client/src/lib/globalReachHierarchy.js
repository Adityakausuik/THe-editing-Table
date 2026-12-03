import { WORLD_COUNTRIES, getFlagEmoji } from "../admin/data/countries.js";

const COUNTRY_NAME_ALIASES = {
  "united kingdom": "GB",
  uk: "GB",
  england: "GB",
  "great britain": "GB",
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  us: "US",
  uae: "AE",
  "united arab emirates": "AE"
};

export const KNOWN_COUNTRY_CENTERS = {
  IN: { lat: 21.1458, lon: 79.0882, capital: "New Delhi" },
  AE: { lat: 24.4539, lon: 54.3773, capital: "Abu Dhabi" },
  AU: { lat: -25.2744, lon: 133.7751, capital: "Canberra" },
  US: { lat: 39.8283, lon: -98.5795, capital: "Washington, D.C." },
  GB: { lat: 54.0, lon: -2.0, capital: "London" },
  CH: { lat: 46.8182, lon: 8.2275, capital: "Zurich" },
  FR: { lat: 46.2276, lon: 2.2137, capital: "Paris" },
  IT: { lat: 41.8719, lon: 12.5674, capital: "Rome" },
  JP: { lat: 36.2048, lon: 138.2529, capital: "Tokyo" },
  MC: { lat: 43.7384, lon: 7.4246, capital: "Monaco" },
  CA: { lat: 56.1304, lon: -106.3468, capital: "Toronto" },
  SG: { lat: 1.3521, lon: 103.8198, capital: "Singapore" },
  DE: { lat: 51.1657, lon: 10.4515, capital: "Berlin" }
};

export function resolveIsoCode(rawCode, rawCountryName) {
  const cleanCode = String(rawCode || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(cleanCode)) {
    return cleanCode === "UK" ? "GB" : cleanCode;
  }
  const cleanName = String(rawCountryName || "").trim().toLowerCase();
  if (!cleanName) return "";
  if (COUNTRY_NAME_ALIASES[cleanName]) return COUNTRY_NAME_ALIASES[cleanName];
  const matched = WORLD_COUNTRIES.find((c) => c.name.toLowerCase() === cleanName);
  return matched ? matched.code : "";
}

export function normalizeCityName(rawCity) {
  return String(rawCity || "")
    .trim()
    .replace(/\s+/g, " ");
}

export function toFiniteCoord(val) {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export function isValidLatLon(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function buildFlagUrl(code, explicitUrl) {
  const trimmed = String(explicitUrl || "").trim();
  if (trimmed) return trimmed;
  if (code && /^[A-Z]{2}$/.test(code)) {
    return `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
  }
  return "";
}

function normalizeTextValue(val) {
  return typeof val === "string" ? val.trim() : "";
}

/**
 * Builds the 3-level hierarchy (Country -> City -> Client/Company) strictly from
 * persisted CMS settings, BrandCollaboration records, and approved Review records.
 * Zero hardcoded cities, addresses, testimonials, or ratings are invented.
 */
export function buildGlobalReachHierarchy({
  cmsConfig = null,
  collaborations = [],
  approvedReviews = [],
  includeInactive = false
} = {}) {
  const countriesList = Array.isArray(cmsConfig?.countries) ? cmsConfig.countries : [];
  const locationsList = Array.isArray(cmsConfig?.locations) ? cmsConfig.locations : [];
  const configuredCitiesList = Array.isArray(cmsConfig?.cities) ? cmsConfig.cities : [];

  const countryMap = new Map();

  const ensureCountry = ({
    code,
    name,
    flag,
    flagUrl,
    lat,
    lon,
    primaryCity,
    label,
    active = true,
    featured = false,
    order = 999
  }) => {
    if (!code) return null;
    if (!countryMap.has(code)) {
      const worldEntry = WORLD_COUNTRIES.find((w) => w.code === code);
      const centerFallback = KNOWN_COUNTRY_CENTERS[code];
      const resolvedLat = isValidLatLon(lat, lon)
        ? lat
        : centerFallback?.lat ?? null;
      const resolvedLon = isValidLatLon(lat, lon)
        ? lon
        : centerFallback?.lon ?? null;

      countryMap.set(code, {
        id: code,
        code,
        name: name || worldEntry?.name || code,
        flag: flag || worldEntry?.flag || getFlagEmoji(code),
        flagUrl: buildFlagUrl(code, flagUrl),
        lat: resolvedLat,
        lon: resolvedLon,
        hasCoordinates: isValidLatLon(resolvedLat, resolvedLon),
        primaryCity: primaryCity || "",
        label: label || name || worldEntry?.name || code,
        active: active !== false,
        featured: Boolean(featured),
        order: Number.isFinite(Number(order)) ? Number(order) : 999,
        cityMap: new Map(),
        unassignedClients: [],
        clients: [],
        reviews: []
      });
    } else {
      const existing = countryMap.get(code);
      if (name && existing.name === code) existing.name = name;
      if (flag && !existing.flag) existing.flag = flag;
      if (flagUrl && !existing.flagUrl) existing.flagUrl = buildFlagUrl(code, flagUrl);
      if (isValidLatLon(lat, lon) && (!existing.hasCoordinates || primaryCity)) {
        existing.lat = lat;
        existing.lon = lon;
        existing.hasCoordinates = true;
      }
      if (primaryCity && !existing.primaryCity) existing.primaryCity = primaryCity;
      if (label && (!existing.label || existing.label === existing.code)) existing.label = label;
      if (featured) existing.featured = true;
      if (Number.isFinite(Number(order)) && Number(order) < existing.order) {
        existing.order = Number(order);
      }
    }
    return countryMap.get(code);
  };

  countriesList.forEach((c, idx) => {
    if (!includeInactive && c?.active === false) return;
    const code = resolveIsoCode(c?.code || c?.countryCode || c?.id, c?.name);
    if (!code) return;
    ensureCountry({
      code,
      name: normalizeTextValue(c?.name),
      flag: normalizeTextValue(c?.flag),
      flagUrl: normalizeTextValue(c?.flagUrl),
      active: c?.active !== false,
      order: c?.order ?? idx + 1
    });
  });

  locationsList.forEach((loc, idx) => {
    if (!includeInactive && loc?.active === false) return;
    const code = resolveIsoCode(loc?.countryCode || loc?.code, loc?.country);
    if (!code) return;
    const lat = toFiniteCoord(loc?.lat);
    const lon = toFiniteCoord(loc?.lon);
    ensureCountry({
      code,
      name: normalizeTextValue(loc?.country),
      flag: normalizeTextValue(loc?.flag),
      flagUrl: normalizeTextValue(loc?.flagUrl),
      lat,
      lon,
      primaryCity: normalizeCityName(loc?.city),
      label: normalizeTextValue(loc?.label),
      active: loc?.active !== false,
      featured: loc?.featured === true,
      order: Number.isFinite(Number(loc?.order)) ? Number(loc.order) : 100 + idx + 1
    });
  });

  // Add explicitly configured cities under countries (when country exists in config or includeInactive)
  configuredCitiesList.forEach((cityItem, idx) => {
    if (!includeInactive && cityItem?.active === false) return;
    const code = resolveIsoCode(cityItem?.countryCode || cityItem?.code, cityItem?.country);
    if (!code || !countryMap.has(code)) return;
    const countryNode = countryMap.get(code);
    const cityName = normalizeCityName(cityItem?.name || cityItem?.city);
    if (!cityName) return;
    const cityKey = cityName.toLowerCase();
    const lat = toFiniteCoord(cityItem?.lat);
    const lon = toFiniteCoord(cityItem?.lon);
    const hasCoords = isValidLatLon(lat, lon);

    countryNode.cityMap.set(cityKey, {
      id: String(cityItem?.id || `${code.toLowerCase()}-${cityKey.replace(/[^a-z0-9]+/g, "-")}`),
      key: `${code}:${cityKey}`,
      name: cityName,
      countryCode: code,
      country: countryNode.name,
      lat: hasCoords ? lat : null,
      lon: hasCoords ? lon : null,
      hasCoordinates: hasCoords,
      isConfiguredCity: true,
      active: cityItem?.active !== false,
      isDemo: Boolean(cityItem?.isDemo),
      order: Number.isFinite(Number(cityItem?.order)) ? Number(cityItem.order) : idx + 1,
      clients: []
    });
  });

  // Associate BrandCollaborations strictly into existing/configured or active countries & their cities
  const normalizedReviews = Array.isArray(approvedReviews) ? approvedReviews : [];
  normalizedReviews.forEach((rev) => {
    const code = resolveIsoCode(rev?.countryCode, rev?.country);
    if (!code || !countryMap.has(code)) return;
    countryMap.get(code).reviews.push(rev);
  });

  const collabList = Array.isArray(collaborations) ? collaborations : [];
  collabList
    .slice()
    .sort((a, b) => (a?.displayOrder ?? a?.order ?? 999) - (b?.displayOrder ?? b?.order ?? 999))
    .forEach((item, idx) => {
      if (!includeInactive && (item?.active === false || item?.published === false)) return;
      const code = resolveIsoCode(item?.countryCode, item?.country);
      if (!code) return;

      // On the public landing view, show collaborations belonging to configured countries;
      // if no countries list is configured at all, create country nodes organically from data.
      if (!countryMap.has(code)) {
        if (countriesList.length > 0 && !includeInactive) return;
        ensureCountry({
          code,
          name: normalizeTextValue(item?.country),
          lat: toFiniteCoord(item?.cityLatitude ?? item?.latitude),
          lon: toFiniteCoord(item?.cityLongitude ?? item?.longitude),
          order: 500 + idx
        });
      }

      const countryNode = countryMap.get(code);
      if (!countryNode) return;

      const cityName = normalizeCityName(item?.city);
      const itemLat = toFiniteCoord(item?.latitude ?? item?.lat);
      const itemLon = toFiniteCoord(item?.longitude ?? item?.lon);
      const itemCityLat = toFiniteCoord(item?.cityLatitude);
      const itemCityLon = toFiniteCoord(item?.cityLongitude);
      const hasItemCoords = isValidLatLon(itemLat, itemLon);
      const hasExplicitCityCoords = isValidLatLon(itemCityLat, itemCityLon);

      let cityNode = null;
      if (cityName) {
        const cityKey = cityName.toLowerCase();
        if (!countryNode.cityMap.has(cityKey)) {
          const seedLat = hasExplicitCityCoords ? itemCityLat : hasItemCoords ? itemLat : null;
          const seedLon = hasExplicitCityCoords ? itemCityLon : hasItemCoords ? itemLon : null;
          countryNode.cityMap.set(cityKey, {
            id: `${code.toLowerCase()}-${cityKey.replace(/[^a-z0-9]+/g, "-")}`,
            key: `${code}:${cityKey}`,
            name: cityName,
            countryCode: code,
            country: countryNode.name,
            lat: seedLat,
            lon: seedLon,
            hasCoordinates: isValidLatLon(seedLat, seedLon),
            isConfiguredCity: false,
            active: true,
            isDemo: Boolean(item?.isDemo),
            order: countryNode.cityMap.size + 1,
            clients: []
          });
        } else {
          const existingCity = countryNode.cityMap.get(cityKey);
          if (!existingCity.hasCoordinates) {
            const nextLat = hasExplicitCityCoords ? itemCityLat : hasItemCoords ? itemLat : null;
            const nextLon = hasExplicitCityCoords ? itemCityLon : hasItemCoords ? itemLon : null;
            if (isValidLatLon(nextLat, nextLon)) {
              existingCity.lat = nextLat;
              existingCity.lon = nextLon;
              existingCity.hasCoordinates = true;
            }
          }
        }
        cityNode = countryNode.cityMap.get(cityKey);
      }

      const clientName = normalizeTextValue(item?.clientName);
      const brandName = normalizeTextValue(item?.brandName || item?.companyName || item?.brand);
      const title = normalizeTextValue(item?.title);
      const displayName = brandName || clientName || title || "Partner Studio";
      const parsedRating = Number(item?.rating);
      const hasRating = Number.isFinite(parsedRating) && parsedRating > 0;

      const resolvedLat = hasItemCoords
        ? itemLat
        : hasExplicitCityCoords
          ? itemCityLat
          : cityNode?.hasCoordinates
            ? cityNode.lat
            : countryNode.hasCoordinates
              ? countryNode.lat
              : null;
      const resolvedLon = hasItemCoords
        ? itemLon
        : hasExplicitCityCoords
          ? itemCityLon
          : cityNode?.hasCoordinates
            ? cityNode.lon
            : countryNode.hasCoordinates
              ? countryNode.lon
              : null;

      const differsFromCity =
        hasItemCoords &&
        cityNode?.hasCoordinates &&
        (Math.abs(itemLat - cityNode.lat) > 0.005 || Math.abs(itemLon - cityNode.lon) > 0.005);

      const address = normalizeTextValue(item?.address);
      const hasExactCompanyCoords = Boolean(hasItemCoords && (differsFromCity || address));
      const coordPrecision = hasExactCompanyCoords
        ? "company"
        : cityNode?.hasCoordinates || hasExplicitCityCoords || hasItemCoords
          ? "city"
          : countryNode.hasCoordinates
            ? "country"
            : "none";

      // Find verified matching reviews by client/brand name if available
      const nameCandidates = [brandName, clientName, title]
        .filter(Boolean)
        .map((s) => s.toLowerCase());
      const matchedReviews = countryNode.reviews.filter((rev) => {
        const rc = normalizeTextValue(rev?.clientName).toLowerCase();
        const rcomp = normalizeTextValue(rev?.company).toLowerCase();
        return nameCandidates.some((c) => (rc && rc === c) || (rcomp && rcomp === c));
      });

      const normalizedClient = {
        id: String(item?._id || item?.id || `${code}-${idx}`),
        _id: String(item?._id || item?.id || `${code}-${idx}`),
        name: displayName,
        brandName,
        clientName,
        title,
        clientPhoto: normalizeTextValue(item?.clientPhoto),
        logo: normalizeTextValue(item?.brandLogo || item?.logo),
        coverImage: normalizeTextValue(item?.coverImage || item?.heroImage),
        gallery: Array.isArray(item?.gallery) ? item.gallery.filter(Boolean) : [],
        videoUrl: normalizeTextValue(item?.videoUrl),
        category: normalizeTextValue(item?.category),
        deliverables: Array.isArray(item?.deliverables) ? item.deliverables.filter(Boolean) : [],
        shortDescription: normalizeTextValue(item?.shortDescription),
        fullDescription: normalizeTextValue(item?.fullDescription || item?.description),
        testimonial: normalizeTextValue(item?.testimonial),
        rating: hasRating ? parsedRating : null,
        collaborationDate: normalizeTextValue(
          item?.collaborationDate || (item?.projectDate && item.projectDate !== "2026" ? item.projectDate : "")
        ),
        country: countryNode.name,
        countryCode: code,
        city: cityNode ? cityNode.name : cityName,
        address,
        cityLatitude: hasExplicitCityCoords ? itemCityLat : cityNode?.lat ?? null,
        cityLongitude: hasExplicitCityCoords ? itemCityLon : cityNode?.lon ?? null,
        latitude: resolvedLat,
        longitude: resolvedLon,
        hasCoordinates: isValidLatLon(resolvedLat, resolvedLon),
        hasExactCompanyCoords,
        coordPrecision,
        matchedReviews,
        isDemo: Boolean(item?.isDemo),
        active: item?.active !== false && item?.published !== false,
        order: Number.isFinite(Number(item?.displayOrder ?? item?.order))
          ? Number(item.displayOrder ?? item.order)
          : idx + 1
      };

      countryNode.clients.push(normalizedClient);
      if (cityNode) {
        cityNode.clients.push(normalizedClient);
      } else {
        countryNode.unassignedClients.push(normalizedClient);
      }
    });

  // Finalize countries, sort cities, assign non-overlapping visual marker coordinates
  const countries = Array.from(countryMap.values())
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .map((countryNode, countryIdx) => {
      const cities = Array.from(countryNode.cityMap.values())
        .sort((a, b) => {
          const clientDiff = b.clients.length - a.clients.length;
          if (clientDiff !== 0) return clientDiff;
          return (a.order ?? 999) - (b.order ?? 999);
        })
        .map((city) => {
          // If multiple companies share identical city coordinates, arrange clickable globe markers cleanly around the city pin
          const coordGroups = new Map();
          city.clients.forEach((client) => {
            const key = client.hasCoordinates
              ? `${Number(client.latitude).toFixed(3)},${Number(client.longitude).toFixed(3)}`
              : "none";
            const arr = coordGroups.get(key) || [];
            arr.push(client);
            coordGroups.set(key, arr);
          });

          const positionedClients = city.clients.map((client) => {
            if (!client.hasCoordinates) {
              return { ...client, markerLat: null, markerLon: null };
            }
            const key = `${Number(client.latitude).toFixed(3)},${Number(client.longitude).toFixed(3)}`;
            const siblings = coordGroups.get(key) || [client];
            if (siblings.length <= 1) {
              return {
                ...client,
                markerLat: client.latitude,
                markerLon: client.longitude
              };
            }
            const posIdx = siblings.findIndex((s) => s.id === client.id);
            const angle = (posIdx / siblings.length) * Math.PI * 2;
            const spreadDeg = 0.28 + Math.min(siblings.length, 6) * 0.04;
            const latScale = Math.max(0.35, Math.cos((client.latitude * Math.PI) / 180));
            return {
              ...client,
              markerLat: Number((client.latitude + Math.sin(angle) * spreadDeg).toFixed(5)),
              markerLon: Number((client.longitude + (Math.cos(angle) * spreadDeg) / latScale).toFixed(5))
            };
          });

          const rated = positionedClients.filter((c) => c.rating !== null);
          const avgRating = rated.length
            ? Number((rated.reduce((sum, c) => sum + c.rating, 0) / rated.length).toFixed(1))
            : null;

          return {
            ...city,
            clients: positionedClients,
            clientCount: positionedClients.length,
            averageRating: avgRating
          };
        });

      // If country lacks explicit hub coordinates or defaulted to center, refine camera target from top city
      const topCityWithCoords = cities.find((c) => c.hasCoordinates);
      let focusLat = countryNode.lat;
      let focusLon = countryNode.lon;
      if (cities.length > 0) {
        const coordsCities = cities.filter((c) => c.hasCoordinates);
        if (coordsCities.length > 0 && !countryNode.primaryCity) {
          focusLat = coordsCities.reduce((s, c) => s + c.lat, 0) / coordsCities.length;
          focusLon = coordsCities.reduce((s, c) => s + c.lon, 0) / coordsCities.length;
        } else if (!isValidLatLon(focusLat, focusLon) && topCityWithCoords) {
          focusLat = topCityWithCoords.lat;
          focusLon = topCityWithCoords.lon;
        }
      }

      const ratedCountryClients = countryNode.clients.filter((c) => c.rating !== null);
      const averageRating = ratedCountryClients.length
        ? Number((ratedCountryClients.reduce((sum, c) => sum + c.rating, 0) / ratedCountryClients.length).toFixed(1))
        : null;

      return {
        id: countryNode.id,
        code: countryNode.code,
        name: countryNode.name,
        flag: countryNode.flag,
        flagUrl: countryNode.flagUrl,
        lat: focusLat,
        lon: focusLon,
        hasCoordinates: isValidLatLon(focusLat, focusLon),
        primaryCity: countryNode.primaryCity || topCityWithCoords?.name || "",
        label: countryNode.label,
        active: countryNode.active,
        featured: countryNode.featured,
        order: countryIdx + 1,
        cities,
        clients: cities.flatMap((c) => c.clients).concat(countryNode.unassignedClients),
        unassignedClients: countryNode.unassignedClients,
        reviews: countryNode.reviews,
        cityCount: cities.length,
        clientCount: countryNode.clients.length,
        averageRating
      };
    });

  const totalCities = countries.reduce((sum, c) => sum + c.cityCount, 0);
  const totalClients = countries.reduce((sum, c) => sum + c.clientCount, 0);

  return {
    countries,
    summary: {
      totalCountries: countries.length,
      totalCities,
      totalClients
    }
  };
}
