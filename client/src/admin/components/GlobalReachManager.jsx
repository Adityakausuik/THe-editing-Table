/* global BroadcastChannel, clearTimeout */
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  Globe2,
  GripVertical,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Users,
  X
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, mediaUrl } from "../../lib/api.js";
import { resolveIsoCode, toFiniteCoord, isValidLatLon } from "../../lib/globalReachHierarchy.js";
import { WORLD_COUNTRIES, getFlagEmoji } from "../data/countries.js";

const CITY_COORDINATE_PRESETS = {
  IN: { city: "Chandigarh", lat: 30.7333, lon: 76.7794 },
  AE: { city: "Dubai", lat: 25.2048, lon: 55.2708 },
  AU: { city: "Sydney", lat: -33.8688, lon: 151.2093 },
  US: { city: "New York", lat: 40.7128, lon: -74.006 },
  GB: { city: "London", lat: 51.5074, lon: -0.1278 },
  CH: { city: "Zurich", lat: 47.3769, lon: 8.5417 },
  FR: { city: "Paris", lat: 48.8566, lon: 2.3522 },
  IT: { city: "Milan", lat: 45.4642, lon: 9.19 },
  JP: { city: "Tokyo", lat: 35.6762, lon: 139.6503 },
  MC: { city: "Monaco", lat: 43.7384, lon: 7.4246 },
  SG: { city: "Singapore", lat: 1.3521, lon: 103.8198 },
  CA: { city: "Toronto", lat: 43.6532, lon: -79.3832 },
  DE: { city: "Berlin", lat: 52.52, lon: 13.405 }
};

export { resolveIsoCode };

/**
 * Combines stored `countries` and `locations` arrays into a unified ordered country list keyed by ISO code,
 * keeping existing city/coordinates synced so admins never lose changes between tabs.
 */
function buildUnifiedCountries(rawCountries = [], rawLocations = []) {
  const map = new Map();

  rawCountries.forEach((c, idx) => {
    const code = resolveIsoCode(c?.code || c?.id, c?.name);
    if (!code) return;
    const preset = CITY_COORDINATE_PRESETS[code];
    map.set(code, {
      id: code,
      code,
      name: String(c?.name || WORLD_COUNTRIES.find((wc) => wc.code === code)?.name || code).trim(),
      flag: String(c?.flag || getFlagEmoji(code)).trim(),
      flagUrl: String(c?.flagUrl || "").trim(),
      city: preset?.city || "",
      label: String(c?.name || code).trim(),
      lat: preset?.lat ?? 20,
      lon: preset?.lon ?? 0,
      active: c?.active !== false,
      featured: false,
      isDemo: Boolean(c?.isDemo),
      order: Number.isFinite(Number(c?.order)) ? Number(c.order) : idx + 1,
      locationId: `loc-${code.toLowerCase()}`
    });
  });

  rawLocations.forEach((loc, idx) => {
    const code = resolveIsoCode(loc?.countryCode, loc?.country);
    if (!code) return;
    const existing = map.get(code);
    const lat = Number.isFinite(Number(loc?.lat)) ? Number(loc.lat) : existing?.lat ?? 20;
    const lon = Number.isFinite(Number(loc?.lon)) ? Number(loc.lon) : existing?.lon ?? 0;
    const city = String(loc?.city || existing?.city || "").trim();
    const name = String(loc?.country || existing?.name || code).trim();

    if (existing) {
      map.set(code, {
        ...existing,
        city: city || existing.city,
        label: String(loc?.label || (city ? `${city}, ${name}` : name)).trim(),
        lat,
        lon,
        flag: String(loc?.flag || existing.flag || getFlagEmoji(code)).trim(),
        flagUrl: String(loc?.flagUrl || existing.flagUrl || "").trim(),
        featured: Boolean(loc?.featured),
        active: existing.active && loc?.active !== false,
        isDemo: existing.isDemo || Boolean(loc?.isDemo),
        locationId: String(loc?.id || existing.locationId)
      });
    } else {
      map.set(code, {
        id: code,
        code,
        name,
        flag: String(loc?.flag || getFlagEmoji(code)).trim(),
        flagUrl: String(loc?.flagUrl || "").trim(),
        city,
        label: String(loc?.label || (city ? `${city}, ${name}` : name)).trim(),
        lat,
        lon,
        active: loc?.active !== false,
        featured: Boolean(loc?.featured),
        isDemo: Boolean(loc?.isDemo),
        order: Number.isFinite(Number(loc?.order)) ? 100 + Number(loc.order) : 100 + idx + 1,
        locationId: String(loc?.id || `loc-${code.toLowerCase()}`)
      });
    }
  });

  return Array.from(map.values())
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .map((entry, idx) => ({ ...entry, order: idx + 1 }));
}

export default function GlobalReachManager({
  collaborations = [],
  demoBusy = false,
  onSeedDemo,
  onRequestClearDemo,
  onAddClientForCountry,
  onEditClient,
  onDeleteClient,
  onToggleClientStatus,
  reloadTrigger = 0
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [expandedCode, setExpandedCode] = useState("IN");
  const [confirmCountryDelete, setConfirmCountryDelete] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  const [metaSettings, setMetaSettings] = useState({
    enabled: true,
    heading: "Trusted by Premiere Production Houses & Creative Agencies",
    description: "Collaborating with creative teams, production houses and businesses across the globe to bring visual stories to life.",
    speed: 35,
    direction: "left",
    pauseOnHover: true
  });
  const [countries, setCountries] = useState([]);
  const [cities, setCities] = useState([]);

  // Inline City Add/Edit state inside expanded country
  const [cityEditorCode, setCityEditorCode] = useState(null);
  const [editingCityId, setEditingCityId] = useState(null);
  const [cityFormName, setCityFormName] = useState("");
  const [cityFormLat, setCityFormLat] = useState("");
  const [cityFormLon, setCityFormLon] = useState("");
  const [cityFormActive, setCityFormActive] = useState(true);
  const [cityFormError, setCityFormError] = useState("");

  // Country Add/Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [modalError, setModalError] = useState("");
  const [countrySearch, setCountrySearch] = useState("");
  const [formCountry, setFormCountry] = useState("United States");
  const [formCode, setFormCode] = useState("US");
  const [formCity, setFormCity] = useState("New York");
  const [formLabel, setFormLabel] = useState("New York, United States");
  const [formFlag, setFormFlag] = useState("🇺🇸");
  const [formFlagUrl, setFormFlagUrl] = useState("");
  const [formLat, setFormLat] = useState("40.7128");
  const [formLon, setFormLon] = useState("-74.0060");
  const [formOrder, setFormOrder] = useState("1");
  const [formActive, setFormActive] = useState(true);
  const [formFeatured, setFormFeatured] = useState(true);

  const clientsByCountryCode = useMemo(() => {
    const map = new Map();
    collaborations.forEach((item) => {
      const code = resolveIsoCode(item.countryCode, item.country);
      if (!code) return;
      const list = map.get(code) || [];
      list.push(item);
      map.set(code, list);
    });
    return map;
  }, [collaborations]);

  const citiesByCountryCode = useMemo(() => {
    const map = new Map();

    const getBucket = (code) => {
      if (!map.has(code)) map.set(code, new Map());
      return map.get(code);
    };

    cities.forEach((cityItem, idx) => {
      const code = resolveIsoCode(cityItem?.countryCode || cityItem?.code, cityItem?.country);
      const name = String(cityItem?.name || cityItem?.city || "").trim();
      if (!code || !name) return;
      const key = name.toLowerCase();
      const bucket = getBucket(code);
      bucket.set(key, {
        id: String(cityItem.id || `${code.toLowerCase()}-${key.replace(/[^a-z0-9]+/g, "-")}`),
        name,
        countryCode: code,
        country: cityItem.country || "",
        lat: toFiniteCoord(cityItem.lat),
        lon: toFiniteCoord(cityItem.lon),
        active: cityItem.active !== false,
        isDemo: Boolean(cityItem.isDemo),
        order: Number.isFinite(Number(cityItem.order)) ? Number(cityItem.order) : idx + 1,
        isConfigured: true,
        clients: []
      });
    });

    collaborations.forEach((collab) => {
      const code = resolveIsoCode(collab?.countryCode, collab?.country);
      const name = String(collab?.city || "").trim();
      if (!code || !name) return;
      const key = name.toLowerCase();
      const bucket = getBucket(code);
      const cLat = toFiniteCoord(collab?.cityLatitude ?? collab?.latitude ?? collab?.lat);
      const cLon = toFiniteCoord(collab?.cityLongitude ?? collab?.longitude ?? collab?.lon);
      if (!bucket.has(key)) {
        bucket.set(key, {
          id: `${code.toLowerCase()}-${key.replace(/[^a-z0-9]+/g, "-")}`,
          name,
          countryCode: code,
          country: collab.country || "",
          lat: cLat,
          lon: cLon,
          active: true,
          isDemo: Boolean(collab?.isDemo),
          order: bucket.size + 1,
          isConfigured: false,
          clients: [collab]
        });
      } else {
        const entry = bucket.get(key);
        entry.clients.push(collab);
        if (!isValidLatLon(entry.lat, entry.lon) && isValidLatLon(cLat, cLon)) {
          entry.lat = cLat;
          entry.lon = cLon;
        }
      }
    });

    const finalized = new Map();
    map.forEach((bucket, code) => {
      finalized.set(
        code,
        Array.from(bucket.values()).sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      );
    });
    return finalized;
  }, [cities, collaborations]);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/v1/cms/collaborations/global-reach/admin");
      if (res?.data) {
        const incomingLocations = Array.isArray(res.data.locations) ? res.data.locations : [];
        const incomingCountries = Array.isArray(res.data.countries) ? res.data.countries : [];
        const incomingCities = Array.isArray(res.data.cities) ? res.data.cities : [];

        setMetaSettings({
          enabled: res.data.enabled !== false,
          heading: res.data.heading || "Trusted by Premiere Production Houses & Creative Agencies",
          description: res.data.description || "Collaborating with creative teams across the globe to bring visual stories to life.",
          speed: Number(res.data.speed) || 35,
          direction: res.data.direction || "left",
          pauseOnHover: res.data.pauseOnHover !== false
        });
        setCountries(buildUnifiedCountries(incomingCountries, incomingLocations));
        setCities(incomingCities);
      }
    } catch (err) {
      setError(err.message || "Failed to load global reach settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings, reloadTrigger]);

  const persistGlobalReach = useCallback(async (
    nextCountries,
    nextMeta = metaSettings,
    toast = "Global Reach changes saved to PostgreSQL.",
    nextCities = cities
  ) => {
    setSaving(true);
    setError(null);
    try {
      const ordered = nextCountries
        .slice()
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
        .map((c, idx) => ({ ...c, order: idx + 1 }));

      const orderedCities = (Array.isArray(nextCities) ? nextCities : [])
        .slice()
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
        .map((city, idx) => ({
          id: city.id,
          name: city.name,
          countryCode: resolveIsoCode(city.countryCode || city.code, city.country),
          country: city.country || "",
          lat: toFiniteCoord(city.lat),
          lon: toFiniteCoord(city.lon),
          active: city.active !== false,
          isDemo: Boolean(city.isDemo),
          order: idx + 1
        }));

      const payload = {
        ...nextMeta,
        countries: ordered.map((c) => ({
          id: c.code,
          code: c.code,
          name: c.name,
          flag: c.flag || getFlagEmoji(c.code),
          flagUrl: c.flagUrl || "",
          active: c.active !== false,
          isDemo: Boolean(c.isDemo),
          order: c.order
        })),
        locations: ordered.map((c) => ({
          id: c.locationId || `loc-${c.code.toLowerCase()}`,
          country: c.name,
          city: c.city || c.name,
          label: c.label || (c.city ? `${c.city}, ${c.name}` : c.name),
          countryCode: c.code,
          flag: c.flag || getFlagEmoji(c.code),
          flagUrl: c.flagUrl || "",
          lat: Number.isFinite(Number(c.lat)) ? Number(c.lat) : 20,
          lon: Number.isFinite(Number(c.lon)) ? Number(c.lon) : 0,
          active: c.active !== false,
          featured: Boolean(c.featured),
          isDemo: Boolean(c.isDemo),
          order: c.order
        })),
        cities: orderedCities
      };

      const res = await apiFetch("/api/v1/cms/collaborations/global-reach", {
        method: "PUT",
        body: JSON.stringify(payload)
      });

      if (res?.data) {
        setCountries(buildUnifiedCountries(res.data.countries || [], res.data.locations || []));
        setCities(Array.isArray(res.data.cities) ? res.data.cities : orderedCities);
      } else {
        setCountries(ordered);
        setCities(orderedCities);
      }

      if (typeof BroadcastChannel === "function") {
        try {
          const ch = new BroadcastChannel("editing-table-cms");
          ch.postMessage({ key: "globalReach", timestamp: Date.now() });
          ch.close();
        } catch {
          // ignore
        }
      }

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setSavedMsg(toast);
      toastTimerRef.current = setTimeout(() => setSavedMsg(""), 4000);
      return true;
    } catch (err) {
      setError(err.message || "Failed to save global reach settings.");
      return false;
    } finally {
      setSaving(false);
    }
  }, [cities, metaSettings]);

  const openAddModal = () => {
    setEditingCode(null);
    setModalError("");
    setCountrySearch("");
    setFormCountry("Singapore");
    setFormCode("SG");
    setFormCity("Singapore");
    setFormLabel("Singapore");
    setFormFlag("🇸🇬");
    setFormFlagUrl("");
    setFormLat("1.3521");
    setFormLon("103.8198");
    setFormOrder(String(countries.length + 1));
    setFormActive(true);
    setFormFeatured(countries.filter((c) => c.featured).length < 4);
    setIsModalOpen(true);
  };

  const openEditModal = (countryItem) => {
    setEditingCode(countryItem.code);
    setModalError("");
    setCountrySearch("");
    setFormCountry(countryItem.name || "");
    setFormCode(countryItem.code || "");
    setFormCity(countryItem.city || "");
    setFormLabel(countryItem.label || `${countryItem.city || countryItem.name}`);
    setFormFlag(countryItem.flag || getFlagEmoji(countryItem.code));
    setFormFlagUrl(countryItem.flagUrl || "");
    setFormLat(String(countryItem.lat ?? 0));
    setFormLon(String(countryItem.lon ?? 0));
    setFormOrder(String(countryItem.order ?? 1));
    setFormActive(countryItem.active !== false);
    setFormFeatured(Boolean(countryItem.featured));
    setIsModalOpen(true);
  };

  const handleSelectWorldCountry = (wc) => {
    setFormCountry(wc.name);
    setFormCode(wc.code);
    setFormFlag(wc.flag || getFlagEmoji(wc.code));
    const preset = CITY_COORDINATE_PRESETS[wc.code];
    if (preset) {
      setFormCity(preset.city);
      setFormLabel(`${preset.city}, ${wc.name}`);
      setFormLat(String(preset.lat));
      setFormLon(String(preset.lon));
    } else {
      setFormCity(wc.name);
      setFormLabel(wc.name);
    }
  };

  const handleSaveCountryModal = async (e) => {
    e.preventDefault();
    setModalError("");
    const cleanName = formCountry.trim();
    const cleanCode = formCode.trim().toUpperCase();
    const cleanCity = formCity.trim() || cleanName;
    if (!cleanName) {
      setModalError("Country name is required.");
      return;
    }
    if (!/^[A-Z]{2}$/.test(cleanCode)) {
      setModalError("Country ISO code must be a valid 2-letter code (e.g. IN, AE, US).");
      return;
    }
    const latNum = parseFloat(formLat);
    const lonNum = parseFloat(formLon);
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      setModalError("Latitude must be between -90 and 90.");
      return;
    }
    if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
      setModalError("Longitude must be between -180 and 180.");
      return;
    }
    const duplicate = countries.find(
      (c) => c.code === cleanCode && (!editingCode || editingCode !== cleanCode)
    );
    if (duplicate) {
      setModalError(`"${duplicate.name}" (${cleanCode}) is already configured. Edit the existing country instead of duplicating it.`);
      return;
    }

    const parsedOrder = Math.max(1, Math.trunc(Number(formOrder) || countries.length + 1));
    const existingTarget = editingCode ? countries.find((c) => c.code === editingCode) : null;

    const entry = {
      id: cleanCode,
      code: cleanCode,
      name: cleanName,
      flag: formFlag.trim() || getFlagEmoji(cleanCode),
      flagUrl: formFlagUrl.trim(),
      city: cleanCity,
      label: formLabel.trim() || `${cleanCity}, ${cleanName}`,
      lat: latNum,
      lon: lonNum,
      active: formActive,
      featured: formFeatured,
      isDemo: Boolean(existingTarget?.isDemo),
      order: parsedOrder,
      locationId: existingTarget?.locationId || `loc-${cleanCode.toLowerCase()}`
    };

    const filtered = editingCode
      ? countries.filter((c) => c.code !== editingCode)
      : countries.slice();
    const insertAt = Math.min(filtered.length, Math.max(0, parsedOrder - 1));
    filtered.splice(insertAt, 0, entry);
    const reindexed = filtered.map((c, idx) => ({ ...c, order: idx + 1 }));

    const ok = await persistGlobalReach(
      reindexed,
      metaSettings,
      editingCode ? `Updated ${cleanName} (${cleanCode}).` : `Added ${cleanName} (${cleanCode}) to Global Reach.`
    );
    if (ok) {
      setIsModalOpen(false);
    }
  };

  const handleToggleActive = async (countryItem) => {
    const nextCountries = countries.map((c) =>
      c.code === countryItem.code ? { ...c, active: c.active === false } : c
    );
    await persistGlobalReach(
      nextCountries,
      metaSettings,
      `${countryItem.name} ${countryItem.active === false ? "enabled" : "disabled"} on Global Reach.`
    );
  };

  const handleToggleFeatured = async (countryItem) => {
    const nextCountries = countries.map((c) =>
      c.code === countryItem.code ? { ...c, featured: !c.featured } : c
    );
    await persistGlobalReach(
      nextCountries,
      metaSettings,
      `${countryItem.name} ${countryItem.featured ? "unfeatured" : "marked as featured"}.`
    );
  };

  const handleMove = async (idx, dir) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= countries.length) return;
    const next = [...countries];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    const reindexed = next.map((c, i) => ({ ...c, order: i + 1 }));
    await persistGlobalReach(reindexed, metaSettings, "Country display order updated.");
  };

  const handleDragStart = (e, idx) => {
    setDraggedIndex(idx);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === idx) return;
    const next = [...countries];
    const [dragged] = next.splice(draggedIndex, 1);
    next.splice(idx, 0, dragged);
    setDraggedIndex(idx);
    setCountries(next.map((c, i) => ({ ...c, order: i + 1 })));
  };

  const handleDragEnd = async () => {
    if (draggedIndex === null) return;
    setDraggedIndex(null);
    await persistGlobalReach(countries, metaSettings, "Country display order saved.");
  };

  const handleConfirmDeleteCountry = async () => {
    if (!confirmCountryDelete) return;
    const target = confirmCountryDelete;
    setConfirmCountryDelete(null);
    const next = countries
      .filter((c) => c.code !== target.code)
      .map((c, idx) => ({ ...c, order: idx + 1 }));
    const nextCities = cities
      .filter((c) => resolveIsoCode(c.countryCode || c.code, c.country) !== target.code)
      .map((c, idx) => ({ ...c, order: idx + 1 }));
    await persistGlobalReach(next, metaSettings, `Removed ${target.name} from Global Reach.`, nextCities);
  };

  const openCityEditor = (countryItem, cityItem = null) => {
    setCityEditorCode(countryItem.code);
    setCityFormError("");
    if (cityItem) {
      setEditingCityId(cityItem.isConfigured ? cityItem.id : null);
      setCityFormName(cityItem.name || "");
      setCityFormLat(cityItem.lat !== null && cityItem.lat !== undefined ? String(cityItem.lat) : "");
      setCityFormLon(cityItem.lon !== null && cityItem.lon !== undefined ? String(cityItem.lon) : "");
      setCityFormActive(cityItem.active !== false);
    } else {
      setEditingCityId(null);
      setCityFormName("");
      setCityFormLat(countryItem.lat !== null && countryItem.lat !== undefined ? String(countryItem.lat) : "");
      setCityFormLon(countryItem.lon !== null && countryItem.lon !== undefined ? String(countryItem.lon) : "");
      setCityFormActive(true);
    }
  };

  const handleSaveCity = async (countryItem) => {
    setCityFormError("");
    const cleanName = cityFormName.trim();
    if (!cleanName) {
      setCityFormError("City name is required.");
      return;
    }
    const lat = cityFormLat === "" ? null : Number(cityFormLat);
    const lon = cityFormLon === "" ? null : Number(cityFormLon);
    if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
      setCityFormError("Latitude must be between -90 and 90.");
      return;
    }
    if (lon !== null && (!Number.isFinite(lon) || lon < -180 || lon > 180)) {
      setCityFormError("Longitude must be between -180 and 180.");
      return;
    }

    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const nextEntry = {
      id: editingCityId || `${countryItem.code.toLowerCase()}-${slug}`,
      name: cleanName,
      countryCode: countryItem.code,
      country: countryItem.name,
      lat,
      lon,
      active: cityFormActive,
      isDemo: false,
      order: cities.length + 1
    };

    const existingIdx = cities.findIndex(
      (c) =>
        resolveIsoCode(c.countryCode || c.code, c.country) === countryItem.code &&
        (c.id === editingCityId || String(c.name || "").trim().toLowerCase() === cleanName.toLowerCase())
    );

    const nextCities = [...cities];
    if (existingIdx >= 0) {
      nextCities[existingIdx] = { ...nextCities[existingIdx], ...nextEntry };
    } else {
      nextCities.push(nextEntry);
    }

    await persistGlobalReach(countries, metaSettings, `Saved ${cleanName}, ${countryItem.name}.`, nextCities);
    setCityEditorCode(null);
    setEditingCityId(null);
  };

  const handleToggleCityActive = async (countryItem, cityItem) => {
    const nextActive = cityItem.active === false;
    const existingIdx = cities.findIndex(
      (c) =>
        resolveIsoCode(c.countryCode || c.code, c.country) === countryItem.code &&
        String(c.name || "").trim().toLowerCase() === String(cityItem.name || "").trim().toLowerCase()
    );
    const nextCities = [...cities];
    if (existingIdx >= 0) {
      nextCities[existingIdx] = { ...nextCities[existingIdx], active: nextActive };
    } else {
      nextCities.push({
        id: cityItem.id,
        name: cityItem.name,
        countryCode: countryItem.code,
        country: countryItem.name,
        lat: cityItem.lat,
        lon: cityItem.lon,
        active: nextActive,
        isDemo: false,
        order: nextCities.length + 1
      });
    }
    await persistGlobalReach(
      countries,
      metaSettings,
      `${cityItem.name} ${nextActive ? "enabled" : "disabled"}.`,
      nextCities
    );
  };

  const handleDeleteCity = async (countryItem, cityItem) => {
    const nextCities = cities.filter(
      (c) =>
        !(
          resolveIsoCode(c.countryCode || c.code, c.country) === countryItem.code &&
          (c.id === cityItem.id || String(c.name || "").trim().toLowerCase() === String(cityItem.name || "").trim().toLowerCase())
        )
    );
    await persistGlobalReach(countries, metaSettings, `Removed ${cityItem.name} pin.`, nextCities);
  };

  const demoCollabCount = collaborations.filter((c) => c.isDemo).length;
  const demoCountryCount = countries.filter((c) => c.isDemo).length;
  const featuredCount = countries.filter((c) => c.featured && c.active !== false).length;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center space-x-3 text-sage-muted">
        <RefreshCw className="h-5 w-5 animate-spin" />
        <span className="text-sm font-medium">Loading Global Reach countries &amp; client links...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-border/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <Globe2 className="h-5 w-5 text-site" />
            <h2 className="font-heading text-xl sm:text-2xl font-normal text-forest">
              Global Reach Countries &amp; 3D Globe
            </h2>
          </div>
          <p className="text-xs text-sage-muted mt-1">
            Manage countries, flags, globe coordinates, display order, and view all client collaborations grouped under each country.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onSeedDemo && (
            <button
              type="button"
              onClick={onSeedDemo}
              disabled={demoBusy || saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              <span>{demoBusy ? "Working..." : "Load Demo Data"}</span>
            </button>
          )}
          {onRequestClearDemo && (demoCollabCount > 0 || demoCountryCount > 0) && (
            <button
              type="button"
              onClick={onRequestClearDemo}
              disabled={demoBusy || saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Demo ({demoCollabCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-sage-border bg-white px-4 py-2 text-xs font-semibold text-forest hover:bg-sage-secondary transition shadow-2xs cursor-pointer"
          >
            <Plus className="h-4 w-4 text-site" />
            <span>Add Country</span>
          </button>
          <button
            type="button"
            onClick={() => persistGlobalReach(countries, metaSettings, "Global Reach settings saved to PostgreSQL.")}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(72,125,72)] text-white px-5 py-2 text-xs font-semibold shadow-sage hover:bg-[#3B693B] transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-900 shadow-soft">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-900 shadow-soft">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Section Typography & Status */}
      <div className="rounded-2xl border border-sage-border bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-lg font-normal text-forest flex items-center gap-2">
            <Sliders className="h-4 w-4 text-site" /> Section Configuration
          </h3>
          <div className="flex items-center gap-4">
            <span className="text-[11px] font-semibold text-sage-muted">
              {countries.filter((c) => c.active !== false).length} active · {featuredCount} featured · {collaborations.length} total clients
            </span>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={metaSettings.enabled}
                onChange={(e) => setMetaSettings((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[rgb(72,125,72)] rounded cursor-pointer"
              />
              <span className="text-xs font-semibold text-forest">Section Enabled</span>
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1.5">
              Section Heading
            </label>
            <input
              type="text"
              value={metaSettings.heading}
              onChange={(e) => setMetaSettings((prev) => ({ ...prev, heading: e.target.value }))}
              className="field-luxury text-xs py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1.5">
              Section Subtitle
            </label>
            <input
              type="text"
              value={metaSettings.description}
              onChange={(e) => setMetaSettings((prev) => ({ ...prev, description: e.target.value }))}
              className="field-luxury text-xs py-2"
            />
          </div>
        </div>
      </div>

      {/* Unified Countries List with Associated Clients Accordion */}
      <div className="rounded-2xl border border-sage-border bg-white overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-sage-border flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-lg font-normal text-forest">
              Configured Countries ({countries.length})
            </h3>
            <p className="text-xs text-sage-muted mt-0.5">
              Each country is unique by ISO code and can host multiple independent client collaborations.
            </p>
          </div>
        </div>

        {countries.length === 0 ? (
          <div className="p-10 text-center space-y-3 text-sage-muted">
            <Globe2 className="h-8 w-8 mx-auto opacity-50" />
            <p className="text-sm font-medium text-forest">No countries configured yet.</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(72,125,72)] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Country
              </button>
              {onSeedDemo && (
                <button
                  type="button"
                  onClick={onSeedDemo}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-900 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Load Demo Countries
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-sage-border/70">
            {countries.map((countryItem, idx) => {
              const linkedClients = clientsByCountryCode.get(countryItem.code) || [];
              const demoClientsCount = linkedClients.filter((c) => c.isDemo).length;
              const isExpanded = expandedCode === countryItem.code;
              const flagLower = (countryItem.code || "").toLowerCase();

              return (
                <div
                  key={countryItem.code}
                  data-country-row={countryItem.code}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragEnd={handleDragEnd}
                  className={`transition-colors ${countryItem.active === false ? "bg-sage-secondary/30 opacity-75" : ""}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between p-4 gap-3 hover:bg-[#F9FBF8]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="cursor-grab active:cursor-grabbing text-sage-muted hover:text-forest p-1" title="Drag to reorder">
                        <GripVertical className="h-4 w-4" />
                      </div>

                      <span className="text-[11px] font-mono font-semibold text-sage-muted w-6 text-center shrink-0">
                        #{countryItem.order}
                      </span>

                      <span className="relative flex h-6 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[3px] border border-sage-border bg-sage-secondary shadow-2xs">
                        {countryItem.flagUrl || flagLower ? (
                          <img
                            src={countryItem.flagUrl || `https://flagcdn.com/w80/${flagLower}.png`}
                            alt={countryItem.name}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : null}
                        <span className="text-sm select-none" aria-hidden="true">
                          {countryItem.flag || getFlagEmoji(countryItem.code)}
                        </span>
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-heading text-base font-medium text-forest truncate">
                            {countryItem.name}
                          </p>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-site px-2 py-0.5 rounded-full bg-sage-secondary border border-sage-border">
                            {countryItem.code}
                          </span>
                          {(countryItem.isDemo || demoClientsCount > 0) && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                              DEMO
                            </span>
                          )}
                          {countryItem.featured && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" /> Featured
                            </span>
                          )}
                          {countryItem.active === false && (
                            <span className="text-[10px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                              Disabled
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-sage-muted flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-site shrink-0" />
                            {countryItem.label || countryItem.city || countryItem.name}
                          </span>
                          <span className="font-mono text-[10px] text-sage-muted/80">
                            ({Number(countryItem.lat).toFixed(2)}, {Number(countryItem.lon).toFixed(2)})
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Controls & Client Count Toggle */}
                    <div className="flex flex-wrap items-center gap-1.5 self-end md:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedCode(isExpanded ? null : countryItem.code)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition cursor-pointer ${
                          isExpanded
                            ? "bg-forest text-white border-forest"
                            : "bg-[#F8FBF7] border-sage-border text-forest hover:border-site"
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        <span>
                          {linkedClients.length} {linkedClients.length === 1 ? "Client" : "Clients"}
                        </span>
                        {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>

                      {onAddClientForCountry && (
                        <button
                          type="button"
                          onClick={() => onAddClientForCountry(countryItem)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 transition cursor-pointer"
                          title={`Add collaboration under ${countryItem.name}`}
                        >
                          <Plus className="h-3 w-3" /> Add Client
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0 || saving}
                        className="p-1.5 text-sage-muted hover:text-forest disabled:opacity-30 rounded-lg hover:bg-sage-secondary cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === countries.length - 1 || saving}
                        className="p-1.5 text-sage-muted hover:text-forest disabled:opacity-30 rounded-lg hover:bg-sage-secondary cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(countryItem)}
                        disabled={saving}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition cursor-pointer ${
                          countryItem.featured
                            ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                            : "bg-white border-sage-border text-sage-muted hover:text-forest"
                        }`}
                        title="Toggle Featured"
                      >
                        {countryItem.featured ? "★ Featured" : "☆ Feature"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleActive(countryItem)}
                        disabled={saving}
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          countryItem.active !== false
                            ? "bg-white border-sage-border text-site hover:bg-sage-secondary"
                            : "bg-sage-secondary border-sage-border text-sage-muted"
                        }`}
                        title={countryItem.active !== false ? "Disable country" : "Enable country"}
                      >
                        {countryItem.active !== false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(countryItem)}
                        className="p-1.5 rounded-lg border border-sage-border bg-white text-forest hover:bg-sage-secondary transition cursor-pointer"
                        title={`Edit ${countryItem.name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmCountryDelete(countryItem)}
                        disabled={saving}
                        className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title={`Delete ${countryItem.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Clients Associated with This Country */}
                  {isExpanded && (
                    <div className="bg-[#FAFBF8] border-t border-sage-border/60 px-4 py-3.5 sm:px-6 space-y-4">
                      {/* Cities under this country */}
                      <div className="space-y-2 border-b border-sage-border/50 pb-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-site inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" />
                            Cities &amp; Location Pins in {countryItem.name} ({(citiesByCountryCode.get(countryItem.code) || []).length})
                          </p>
                          <button
                            type="button"
                            onClick={() => openCityEditor(countryItem, null)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:text-site underline cursor-pointer"
                          >
                            <Plus className="h-3 w-3" /> Add City Pin
                          </button>
                        </div>

                        {cityEditorCode === countryItem.code && (
                          <div className="rounded-xl border border-sage-border bg-white p-3 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-forest">
                                {editingCityId ? `Edit City in ${countryItem.name}` : `New City in ${countryItem.name}`}
                              </span>
                              <button
                                type="button"
                                onClick={() => setCityEditorCode(null)}
                                className="p-0.5 text-sage-muted hover:text-forest cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            {cityFormError && (
                              <p className="text-[11px] text-rose-600 font-medium">{cityFormError}</p>
                            )}
                            <div className="grid gap-2 sm:grid-cols-4">
                              <input
                                type="text"
                                value={cityFormName}
                                onChange={(e) => setCityFormName(e.target.value)}
                                placeholder="City name (e.g. Chandigarh)"
                                className="field-luxury text-xs py-1.5 sm:col-span-2"
                              />
                              <input
                                type="number"
                                step="any"
                                value={cityFormLat}
                                onChange={(e) => setCityFormLat(e.target.value)}
                                placeholder="Lat (e.g. 30.7333)"
                                className="field-luxury text-xs py-1.5 font-mono"
                              />
                              <input
                                type="number"
                                step="any"
                                value={cityFormLon}
                                onChange={(e) => setCityFormLon(e.target.value)}
                                placeholder="Lon (e.g. 76.7794)"
                                className="field-luxury text-xs py-1.5 font-mono"
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <label className="flex items-center gap-1.5 text-xs text-forest cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={cityFormActive}
                                  onChange={(e) => setCityFormActive(e.target.checked)}
                                  className="h-3.5 w-3.5 accent-[rgb(72,125,72)]"
                                />
                                Active on Globe
                              </label>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setCityEditorCode(null)}
                                  className="px-2.5 py-1 rounded-full border border-sage-border text-[11px] font-semibold text-forest cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveCity(countryItem)}
                                  disabled={saving}
                                  className="px-3 py-1 rounded-full bg-forest text-white text-[11px] font-semibold hover:bg-site transition cursor-pointer disabled:opacity-50"
                                >
                                  Save City
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {(citiesByCountryCode.get(countryItem.code) || []).length === 0 ? (
                          <p className="text-xs text-sage-muted py-1">
                            No cities saved under {countryItem.name} yet. Cities are also synced from active Brand Collaborations with a city name.
                          </p>
                        ) : (
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {(citiesByCountryCode.get(countryItem.code) || []).map((city) => (
                              <div
                                key={city.id}
                                className={`rounded-xl border bg-white px-3 py-2 flex items-center justify-between gap-2 ${
                                  city.active === false ? "border-rose-200 opacity-65" : "border-sage-border"
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-forest truncate">{city.name}</span>
                                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-sage-secondary text-forest font-medium">
                                      {city.clients.length} client{city.clients.length === 1 ? "" : "s"}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-sage-muted font-mono truncate">
                                    {isValidLatLon(city.lat, city.lon)
                                      ? `${Number(city.lat).toFixed(2)}, ${Number(city.lon).toFixed(2)}`
                                      : "No coords"}
                                    {city.isConfigured ? " · Saved Hub" : " · From Collaborations"}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {onAddClientForCountry && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAddClientForCountry({
                                          ...countryItem,
                                          city: city.name,
                                          lat: city.lat ?? countryItem.lat,
                                          lon: city.lon ?? countryItem.lon
                                        })
                                      }
                                      className="p-1 rounded border border-sage-border text-site hover:bg-sage-secondary cursor-pointer"
                                      title={`Add client in ${city.name}`}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openCityEditor(countryItem, city)}
                                    className="p-1 rounded border border-sage-border text-forest hover:bg-sage-secondary cursor-pointer"
                                    title={`Edit ${city.name}`}
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCityActive(countryItem, city)}
                                    className="p-1 rounded border border-sage-border text-site hover:bg-sage-secondary cursor-pointer"
                                    title={city.active === false ? "Enable city" : "Disable city"}
                                  >
                                    {city.active === false ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                  </button>
                                  {city.isConfigured && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteCity(countryItem, city)}
                                      className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                      title={`Remove ${city.name}`}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-site">
                          Clients Associated with {countryItem.name} ({linkedClients.length})
                        </p>
                        {onAddClientForCountry && (
                          <button
                            type="button"
                            onClick={() => onAddClientForCountry(countryItem)}
                            className="text-[11px] font-semibold text-forest hover:text-site underline cursor-pointer"
                          >
                            + Associate New Client
                          </button>
                        )}
                      </div>

                      {linkedClients.length === 0 ? (
                        <p className="text-xs text-sage-muted py-2">
                          No brand collaborations linked to {countryItem.name} yet. Click &ldquo;Add Client&rdquo; to assign one.
                        </p>
                      ) : (
                        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          {linkedClients.map((client) => {
                            const thumb = client.clientPhoto || client.logo || client.brandLogo;
                            return (
                              <div
                                key={client._id}
                                className={`rounded-xl border bg-white p-3 flex items-start gap-2.5 shadow-2xs ${
                                  client.active ? "border-sage-border" : "border-rose-200 opacity-70"
                                }`}
                              >
                                {thumb ? (
                                  <img
                                    src={mediaUrl(thumb)}
                                    alt={client.clientName || client.brandName}
                                    className="h-10 w-10 rounded-lg object-cover border border-sage-border shrink-0"
                                  />
                                ) : (
                                  <div className="h-10 w-10 rounded-lg bg-sage-secondary border border-sage-border flex items-center justify-center text-xs font-semibold text-forest shrink-0">
                                    {(client.clientName || client.brandName || "C").charAt(0).toUpperCase()}
                                  </div>
                                )}

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="text-xs font-semibold text-forest truncate">
                                      {client.clientName || client.brandName}
                                    </span>
                                    {client.isDemo && (
                                      <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded-full">
                                        DEMO
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-sage-muted truncate">
                                    {client.brandName || client.title}
                                    {client.city ? ` · ${client.city}` : ""}
                                  </p>
                                  {client.address && (
                                    <p className="text-[10px] text-sage-muted/80 truncate">{client.address}</p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-sage-muted">
                                    {Number(client.rating) > 0 && (
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-800">
                                        <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                                        {Number(client.rating).toFixed(1)}/5
                                      </span>
                                    )}
                                    {client.collaborationDate && (
                                      <span className="inline-flex items-center gap-0.5">
                                        <Calendar className="h-2.5 w-2.5" />
                                        {client.collaborationDate}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-col gap-1 shrink-0">
                                  {onEditClient && (
                                    <button
                                      type="button"
                                      onClick={() => onEditClient(client)}
                                      className="p-1 rounded border border-sage-border text-forest hover:bg-sage-secondary cursor-pointer"
                                      title="Edit client"
                                    >
                                      <Edit3 className="h-3 w-3" />
                                    </button>
                                  )}
                                  {onToggleClientStatus && (
                                    <button
                                      type="button"
                                      onClick={() => onToggleClientStatus(client)}
                                      className="p-1 rounded border border-sage-border text-site hover:bg-sage-secondary cursor-pointer"
                                      title={client.active ? "Deactivate client" : "Activate client"}
                                    >
                                      {client.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                    </button>
                                  )}
                                  {onDeleteClient && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteClient(client)}
                                      className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                      title="Delete client"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Country Confirmation Modal */}
      {confirmCountryDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-sage-border p-6 shadow-2xl space-y-4">
            <h3 className="font-heading text-lg font-semibold text-forest">Remove Country from Global Reach?</h3>
            <p className="text-xs text-sage-muted leading-relaxed">
              This will remove <strong className="text-forest">{confirmCountryDelete.name} ({confirmCountryDelete.code})</strong> from the Global Reach marquee and globe hubs. Associated Brand Collaboration records remain preserved in Brand Collaborations.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCountryDelete(null)}
                className="px-4 py-2 rounded-full border border-sage-border text-xs font-semibold text-forest cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCountry}
                className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer"
              >
                Delete Country
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Country Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-sage-border p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-sage-border pb-3">
              <h3 className="font-heading text-lg font-medium text-forest flex items-center gap-2">
                <Globe2 className="h-5 w-5 text-site" />
                {editingCode ? `Edit Country (${editingCode})` : "Add Country to Global Reach"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-sage-muted hover:text-forest p-1 rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCountryModal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                  Quick Country Preset
                </label>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-sage-muted" />
                  <input
                    type="text"
                    placeholder="Search countries or ISO code..."
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    style={{ paddingLeft: "2.25rem" }}
                    className="field-luxury text-xs py-1.5"
                  />
                </div>
                <div className="max-h-28 overflow-y-auto border border-sage-border rounded-xl p-1 grid grid-cols-2 gap-1 bg-[#FAFBF8]">
                  {WORLD_COUNTRIES.filter(
                    (c) =>
                      !countrySearch ||
                      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
                      c.code.toLowerCase().includes(countrySearch.toLowerCase())
                  ).map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleSelectWorldCountry(c)}
                      className={`flex items-center gap-2 p-1.5 rounded-lg text-left text-xs transition cursor-pointer ${
                        formCode === c.code
                          ? "bg-[rgb(72,125,72)] text-white"
                          : "hover:bg-white text-forest"
                      }`}
                    >
                      <span>{c.flag}</span>
                      <span className="truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Country Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    className="field-luxury text-xs py-2"
                    placeholder="e.g. India"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    ISO Code *
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    required
                    value={formCode}
                    onChange={(e) => {
                      const nextCode = e.target.value.toUpperCase();
                      setFormCode(nextCode);
                      if (nextCode.length === 2) setFormFlag(getFlagEmoji(nextCode));
                    }}
                    className="field-luxury text-xs py-2 font-mono uppercase"
                    placeholder="IN"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Flag Emoji
                  </label>
                  <input
                    type="text"
                    value={formFlag}
                    onChange={(e) => setFormFlag(e.target.value)}
                    className="field-luxury text-sm py-1.5 text-center"
                    placeholder="🇮🇳"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Custom Flag Image URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={formFlagUrl}
                    onChange={(e) => setFormFlagUrl(e.target.value)}
                    className="field-luxury text-xs py-2"
                    placeholder="Optional SVG/PNG URL (defaults to ISO flag)"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Hub City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => {
                      setFormCity(e.target.value);
                      setFormLabel(e.target.value ? `${e.target.value}, ${formCountry}` : formCountry);
                    }}
                    className="field-luxury text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Display Label
                  </label>
                  <input
                    type="text"
                    value={formLabel}
                    onChange={(e) => setFormLabel(e.target.value)}
                    className="field-luxury text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formOrder}
                    onChange={(e) => setFormOrder(e.target.value)}
                    className="field-luxury text-xs py-2"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Globe Latitude (-90 to +90)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formLat}
                    onChange={(e) => setFormLat(e.target.value)}
                    className="field-luxury text-xs py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-site mb-1">
                    Globe Longitude (-180 to +180)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formLon}
                    onChange={(e) => setFormLon(e.target.value)}
                    className="field-luxury text-xs py-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-sage-border">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="h-4 w-4 rounded border-sage-border text-site focus:ring-site"
                  />
                  <span className="text-xs font-semibold text-forest">Country Enabled</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formFeatured}
                    onChange={(e) => setFormFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-sage-border text-site focus:ring-site"
                  />
                  <span className="text-xs font-semibold text-forest">Featured on Globe</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-sage-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-sage-muted hover:text-forest cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold rounded-full bg-[rgb(72,125,72)] text-white hover:bg-[#3B693B] shadow-sage transition cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingCode ? "Update Country" : "Add Country"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
