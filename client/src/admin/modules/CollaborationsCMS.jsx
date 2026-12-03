/* global console, clearTimeout */
import {
  AlertCircle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Globe2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Video,
  X
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, mediaUrl } from "../../lib/api.js";
import { GLOBAL_LOCATIONS } from "../../data/globalLocations.js";
import { WORLD_COUNTRIES, getFlagEmoji } from "../data/countries.js";
import MediaUploadDropzone from "../components/MediaUploadDropzone.jsx";
import CmsOrderControls from "../components/CmsOrderControls.jsx";
import { CollectionPagination, CollectionStatusFilter, useAdminCollectionView } from "../components/AdminCollectionView.jsx";
import GlobalReachManager, { resolveIsoCode } from "../components/GlobalReachManager.jsx";

export default function CollaborationsCMS() {
  const [activeTab, setActiveTab] = useState("projects"); // "global-reach" | "projects"
  const [items, setItems] = useState([]);
  const [globalCountries, setGlobalCountries] = useState([]);
  const [globalCities, setGlobalCities] = useState([]);
  const [hubLocations, setHubLocations] = useState(GLOBAL_LOCATIONS);
  const [globalReachReload, setGlobalReachReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("All");
  const [originFilter, setOriginFilter] = useState("all"); // "all" | "real" | "demo"
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal & Confirm dialog state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    brandName: "",
    clientName: "",
    clientPhoto: "",
    category: "Production Partner",
    heroImage: "",
    logo: "",
    videoUrl: "",
    country: "",
    countryCode: "",
    city: "",
    address: "",
    cityLatitude: "",
    cityLongitude: "",
    latitude: "",
    longitude: "",
    rating: "",
    collaborationDate: "",
    displayOrder: "1",
    testimonial: "",
    description: "",
    fullDescription: "",
    active: true,
    isDemo: false
  });

  const toastTimerRef = useRef(null);

  const showSuccess = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setSavedMsg(msg);
    toastTimerRef.current = setTimeout(() => setSavedMsg(""), 4500);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  const fetchCollaborations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [collabRes, reachRes] = await Promise.allSettled([
        apiFetch("/api/v1/cms/collaborations/admin"),
        apiFetch("/api/v1/cms/collaborations/global-reach/admin")
      ]);

      if (reachRes.status === "fulfilled" && reachRes.value?.data) {
        if (Array.isArray(reachRes.value.data.locations)) {
          setHubLocations(reachRes.value.data.locations);
        }
        if (Array.isArray(reachRes.value.data.countries)) {
          setGlobalCountries(reachRes.value.data.countries);
        }
        if (Array.isArray(reachRes.value.data.cities)) {
          setGlobalCities(reachRes.value.data.cities);
        }
      }

      if (collabRes.status === "fulfilled") {
        setItems(Array.isArray(collabRes.value.data) ? collabRes.value.data : []);
      } else {
        throw collabRes.reason;
      }
    } catch (err) {
      console.error("Fetch collaborations error:", err);
      setError(err.message || "Failed to fetch brand collaborations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollaborations();
  }, [fetchCollaborations]);

  const countryCityOptions = useMemo(() => {
    const activeCode = resolveIsoCode(formData.countryCode, formData.country);
    const byName = new Map();
    globalCities.forEach((c) => {
      const code = resolveIsoCode(c.countryCode || c.code, c.country);
      if (activeCode && code !== activeCode) return;
      const name = String(c.name || c.city || "").trim();
      if (!name) return;
      byName.set(name.toLowerCase(), {
        name,
        countryCode: code,
        country: c.country || "",
        lat: c.lat,
        lon: c.lon
      });
    });
    items.forEach((it) => {
      const code = resolveIsoCode(it.countryCode, it.country);
      if (activeCode && code !== activeCode) return;
      const name = String(it.city || "").trim();
      if (!name || byName.has(name.toLowerCase())) return;
      byName.set(name.toLowerCase(), {
        name,
        countryCode: code,
        country: it.country || "",
        lat: it.cityLatitude ?? it.latitude ?? null,
        lon: it.cityLongitude ?? it.longitude ?? null
      });
    });
    return Array.from(byName.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [formData.countryCode, formData.country, globalCities, items]);

  const selectableCountries = useMemo(() => {
    const byCode = new Map();
    globalCountries.forEach((c) => {
      const code = resolveIsoCode(c.code || c.id, c.name);
      if (code) {
        byCode.set(code, { code, name: c.name, flag: c.flag || getFlagEmoji(code), inGlobalReach: true });
      }
    });
    WORLD_COUNTRIES.forEach((wc) => {
      if (!byCode.has(wc.code)) {
        byCode.set(wc.code, { code: wc.code, name: wc.name, flag: wc.flag, inGlobalReach: false });
      }
    });
    return Array.from(byCode.values());
  }, [globalCountries]);

  const openModal = useCallback((item = null, prefillCountry = null) => {
    setEditingItem(item);
    setModalError("");
    if (item) {
      const resolvedCode = resolveIsoCode(item.countryCode, item.country);
      setFormData({
        title: item.title || "",
        brandName: item.brandName || item.companyName || item.brand || "",
        clientName: item.clientName || "",
        clientPhoto: item.clientPhoto || "",
        category: item.category || "Production Partner",
        heroImage: item.heroImage || item.coverImage || "",
        logo: item.logo || item.brandLogo || "",
        videoUrl: item.videoUrl || "",
        country: item.country || "",
        countryCode: resolvedCode,
        city: item.city || "",
        address: item.address || "",
        cityLatitude: item.cityLatitude ?? "",
        cityLongitude: item.cityLongitude ?? "",
        latitude: item.latitude ?? item.lat ?? "",
        longitude: item.longitude ?? item.lon ?? "",
        rating: item.rating ?? "",
        collaborationDate: item.collaborationDate || (item.projectDate && item.projectDate !== "2026" ? item.projectDate : ""),
        displayOrder: String(item.displayOrder ?? item.order ?? 1),
        testimonial: item.testimonial || "",
        description: item.description || item.shortDescription || "",
        fullDescription: item.fullDescription || "",
        active: item.active !== undefined ? item.active : item.published !== false,
        isDemo: Boolean(item.isDemo)
      });
    } else {
      const defaultCode = prefillCountry?.code || (countryFilter !== "All" ? countryFilter : "");
      const matchedCountry = selectableCountries.find((c) => c.code === defaultCode);
      const matchedHub = hubLocations.find((h) => resolveIsoCode(h.countryCode, h.country) === defaultCode);
      setFormData({
        title: "",
        brandName: "",
        clientName: "",
        clientPhoto: "",
        category: "Production Partner",
        heroImage: "",
        logo: "",
        videoUrl: "",
        country: prefillCountry?.name || matchedCountry?.name || "",
        countryCode: defaultCode || "",
        city: prefillCountry?.city || matchedHub?.city || "",
        address: "",
        cityLatitude: prefillCountry?.lat ?? matchedHub?.lat ?? "",
        cityLongitude: prefillCountry?.lon ?? matchedHub?.lon ?? "",
        latitude: prefillCountry?.lat ?? matchedHub?.lat ?? "",
        longitude: prefillCountry?.lon ?? matchedHub?.lon ?? "",
        rating: "",
        collaborationDate: new Date().toISOString().slice(0, 10),
        displayOrder: String(items.length + 1),
        testimonial: "",
        description: "",
        fullDescription: "",
        active: true,
        isDemo: false
      });
    }
    setIsModalOpen(true);
  }, [countryFilter, hubLocations, items.length, selectableCountries]);

  const handleCountryDropdownChange = (e) => {
    const code = e.target.value;
    if (!code) return;
    const countryObj = selectableCountries.find((c) => c.code === code);
    const hub = hubLocations.find((l) => resolveIsoCode(l.countryCode, l.country) === code);
    setFormData((prev) => ({
      ...prev,
      countryCode: code,
      country: countryObj?.name || prev.country,
      city: hub?.city || prev.city,
      latitude: hub?.lat ?? prev.latitude,
      longitude: hub?.lon ?? prev.longitude
    }));
  };

  const handleHubPresetChange = (e) => {
    const selectedId = e.target.value;
    if (!selectedId) return;
    const hub = hubLocations.find((l) => String(l.id) === selectedId || `${l.city}-${l.country}` === selectedId);
    if (!hub) return;
    setFormData((prev) => ({
      ...prev,
      country: hub.country || prev.country,
      countryCode: resolveIsoCode(hub.countryCode, hub.country) || prev.countryCode,
      city: hub.city || prev.city,
      cityLatitude: hub.lat ?? prev.cityLatitude,
      cityLongitude: hub.lon ?? prev.cityLongitude,
      latitude: hub.lat ?? prev.latitude,
      longitude: hub.lon ?? prev.longitude
    }));
  };

  const handleCityPresetChange = (e) => {
    const cityName = e.target.value;
    if (!cityName) return;
    const match = countryCityOptions.find((c) => c.name === cityName);
    if (!match) return;
    setFormData((prev) => ({
      ...prev,
      city: match.name,
      cityLatitude: match.lat ?? prev.cityLatitude,
      cityLongitude: match.lon ?? prev.cityLongitude,
      latitude: prev.latitude !== "" ? prev.latitude : (match.lat ?? ""),
      longitude: prev.longitude !== "" ? prev.longitude : (match.lon ?? "")
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError("");

    const cleanBrand = (formData.brandName || "").trim() || (formData.clientName || "").trim() || (formData.title || "").trim();
    if (!cleanBrand) {
      setModalError("Please provide a Client Name or Brand/Company Name.");
      return;
    }

    if (formData.rating !== "" && formData.rating !== null) {
      const parsedRating = Number(formData.rating);
      if (!Number.isFinite(parsedRating) || parsedRating < 0 || parsedRating > 5) {
        setModalError("Rating must be a valid number between 0.0 and 5.0.");
        return;
      }
    }

    const coordPairs = [
      ["Latitude", formData.latitude, -90, 90],
      ["Longitude", formData.longitude, -180, 180],
      ["City Latitude", formData.cityLatitude, -90, 90],
      ["City Longitude", formData.cityLongitude, -180, 180]
    ];
    for (const [label, raw, min, max] of coordPairs) {
      if (raw !== "" && raw !== null && raw !== undefined) {
        const num = Number(raw);
        if (!Number.isFinite(num) || num < min || num > max) {
          setModalError(`${label} must be between ${min} and ${max}.`);
          return;
        }
      }
    }

    setSaving(true);
    setError(null);
    try {
      const isNew = !editingItem;
      const url = isNew
        ? "/api/v1/cms/collaborations"
        : `/api/v1/cms/collaborations/${editingItem._id}`;
      const method = isNew ? "POST" : "PATCH";

      const resolvedIso = resolveIsoCode(formData.countryCode, formData.country);

      const payload = {
        ...formData,
        title: (formData.title || "").trim() || cleanBrand,
        brandName: cleanBrand,
        clientName: (formData.clientName || "").trim(),
        clientPhoto: formData.clientPhoto || "",
        brandLogo: formData.logo || "",
        coverImage: formData.heroImage || "",
        videoUrl: (formData.videoUrl || "").trim(),
        country: (formData.country || "").trim(),
        countryCode: resolvedIso,
        city: (formData.city || "").trim(),
        address: (formData.address || "").trim(),
        cityLatitude: formData.cityLatitude === "" || formData.cityLatitude === null ? null : Number(formData.cityLatitude),
        cityLongitude: formData.cityLongitude === "" || formData.cityLongitude === null ? null : Number(formData.cityLongitude),
        latitude: formData.latitude === "" || formData.latitude === null ? null : Number(formData.latitude),
        longitude: formData.longitude === "" || formData.longitude === null ? null : Number(formData.longitude),
        rating: formData.rating === "" || formData.rating === null ? null : Number(formData.rating),
        collaborationDate: (formData.collaborationDate || "").trim(),
        displayOrder: Number.isFinite(Number(formData.displayOrder)) ? Number(formData.displayOrder) : 1,
        testimonial: (formData.testimonial || "").trim(),
        fullDescription: (formData.fullDescription || "").trim(),
        isDemo: Boolean(formData.isDemo)
      };

      await apiFetch(url, {
        method,
        body: JSON.stringify(payload)
      });

      showSuccess(`Brand collaboration ${isNew ? "created" : "updated"} successfully!`);
      setIsModalOpen(false);
      await fetchCollaborations();
    } catch (err) {
      console.error("Submit error:", err);
      setModalError(err.message || "Failed to save brand collaboration.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = useCallback(async (item) => {
    const nextStatus = !item.active;
    setError(null);
    try {
      await apiFetch(`/api/v1/cms/collaborations/${item._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: nextStatus })
      });
      await fetchCollaborations();
      showSuccess(`${item.clientName || item.brandName} marked ${nextStatus ? "active" : "inactive"}.`);
    } catch (err) {
      console.error("Status toggle error:", err);
      setError(err.message || "Failed to update brand collaboration status.");
    }
  }, [fetchCollaborations, showSuccess]);

  const requestDeleteSingle = useCallback((item) => {
    setConfirmDialog({
      type: "single",
      id: item._id,
      title: "Delete Collaboration Record?",
      message: `Are you sure you want to permanently remove "${item.clientName || item.brandName || item.title}"${item.isDemo ? " (DEMO record)" : ""}?`,
      confirmLabel: "Delete Collaboration"
    });
  }, []);

  const requestBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmDialog({
      type: "bulk",
      ids: selectedIds,
      title: `Delete ${selectedIds.length} Selected Collaborations?`,
      message: `This will permanently delete the ${selectedIds.length} selected collaboration records from the database.`,
      confirmLabel: `Delete (${selectedIds.length})`
    });
  };

  const handleSeedDemo = useCallback(async () => {
    setDemoBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/v1/cms/collaborations/demo/seed", {
        method: "POST"
      });
      await fetchCollaborations();
      setGlobalReachReload((v) => v + 1);
      showSuccess(res?.message || "Demo countries & clients loaded successfully!");
    } catch (err) {
      setError(err.message || "Failed to load demo data.");
    } finally {
      setDemoBusy(false);
    }
  }, [fetchCollaborations, showSuccess]);

  const requestClearDemo = useCallback(() => {
    const demoCount = items.filter((i) => i.isDemo).length;
    setConfirmDialog({
      type: "clear-demo",
      title: "Remove All Demo Records?",
      message: `This will permanently remove all ${demoCount} DEMO brand collaboration records and demo-only Global Reach country entries. Real production client records and custom countries will remain untouched.`,
      confirmLabel: "Remove Demo Data"
    });
  }, [items]);

  const handleConfirmAction = async () => {
    if (!confirmDialog) return;
    const action = confirmDialog;
    setConfirmDialog(null);
    setError(null);

    try {
      if (action.type === "single") {
        await apiFetch(`/api/v1/cms/collaborations/${action.id}`, { method: "DELETE" });
        setSelectedIds((prev) => prev.filter((x) => x !== action.id));
        await fetchCollaborations();
        showSuccess("Brand collaboration deleted successfully.");
      } else if (action.type === "bulk") {
        await apiFetch("/api/v1/cms/collaborations/bulk-delete", {
          method: "POST",
          body: JSON.stringify({ ids: action.ids })
        });
        setSelectedIds([]);
        await fetchCollaborations();
        showSuccess("Selected collaborations deleted.");
      } else if (action.type === "clear-demo") {
        setDemoBusy(true);
        const res = await apiFetch("/api/v1/cms/collaborations/demo", { method: "DELETE" });
        setSelectedIds([]);
        await fetchCollaborations();
        setGlobalReachReload((v) => v + 1);
        showSuccess(res?.message || "All demo records removed safely.");
      }
    } catch (err) {
      console.error("Action error:", err);
      setError(err.message || "Action failed.");
    } finally {
      setDemoBusy(false);
    }
  };

  const countryFilterOptions = useMemo(() => {
    const byCode = new Map();
    items.forEach((item) => {
      const code = resolveIsoCode(item.countryCode, item.country);
      const name = String(item.country || "").trim();
      const key = code || name.toLowerCase();
      if (!key) return;
      const existing = byCode.get(key) || { code: key, label: name || code, count: 0 };
      existing.count += 1;
      byCode.set(key, existing);
    });
    return Array.from(byCode.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [items]);

  const itemsForFilters = useMemo(() => {
    return items.filter((item) => {
      if (originFilter === "real" && item.isDemo) return false;
      if (originFilter === "demo" && !item.isDemo) return false;
      if (countryFilter !== "All") {
        const code = resolveIsoCode(item.countryCode, item.country) || String(item.country || "").trim().toLowerCase();
        if (code !== countryFilter) return false;
      }
      return true;
    });
  }, [items, originFilter, countryFilter]);

  const {
    pageItems: filtered,
    totalItems,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    totalPages
  } = useAdminCollectionView(
    itemsForFilters,
    search,
    (item) =>
      `${item.title || ""} ${item.brandName || ""} ${item.clientName || ""} ${item.city || ""} ${item.country || ""} ${item.testimonial || ""} ${item.category || ""}`,
    (item) => item.active,
    9
  );

  const demoCount = items.filter((i) => i.isDemo).length;
  const realCount = items.length - demoCount;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-sage-border pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-site">CMS Module</span>
          <h1 className="font-heading text-3xl text-forest">Brand Collaborations &amp; Global Reach</h1>
          <p className="text-xs text-sage-muted mt-1">
            {items.length} collaborations ({realCount} real · {demoCount} DEMO) across {countryFilterOptions.length} countries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === "projects" && (
            <>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={requestBulkDelete}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 text-white px-4 py-2 text-xs font-semibold hover:bg-rose-700 transition cursor-pointer shadow-soft shrink-0"
                >
                  <Trash2 className="h-4 w-4" /> Delete ({selectedIds.length})
                </button>
              )}
              <button
                type="button"
                onClick={handleSeedDemo}
                disabled={demoBusy || loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-900 px-3.5 py-2 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                <span>{demoBusy ? "Working..." : "Load Demo Data"}</span>
              </button>
              {demoCount > 0 && (
                <button
                  type="button"
                  onClick={requestClearDemo}
                  disabled={demoBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-800 px-3.5 py-2 text-xs font-semibold hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove Demo ({demoCount})
                </button>
              )}
              <button
                type="button"
                onClick={fetchCollaborations}
                disabled={loading}
                className="p-2.5 rounded-2xl border border-sage-border bg-sage-card text-forest hover:border-[rgb(72,125,72)] transition cursor-pointer"
                title="Refresh Collaborations"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-site" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => openModal()}
                className="inline-flex items-center gap-2 rounded-full bg-[rgb(72,125,72)] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#7C9B69] hover:shadow-sage transition cursor-pointer shadow-soft shrink-0"
              >
                <Plus className="h-4 w-4" /> Add Brand Collaboration
              </button>
            </>
          )}
        </div>
      </div>

      {/* Module Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-sage-border/80 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("global-reach")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition cursor-pointer select-none ${
            activeTab === "global-reach"
              ? "bg-[rgb(72,125,72)] text-white shadow-sage"
              : "border border-sage-border bg-sage-card text-charcoal-700 hover:border-site/50"
          }`}
        >
          <Globe2 className="h-4 w-4" />
          Global Reach Countries &amp; Hubs
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("projects")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition cursor-pointer select-none ${
            activeTab === "projects"
              ? "bg-[rgb(72,125,72)] text-white shadow-sage"
              : "border border-sage-border bg-sage-card text-charcoal-700 hover:border-site/50"
          }`}
        >
          <Briefcase className="h-4 w-4" />
          Brand &amp; Client Collaborations ({items.length})
        </button>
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

      {activeTab === "global-reach" ? (
        <GlobalReachManager
          collaborations={items}
          demoBusy={demoBusy}
          reloadTrigger={globalReachReload}
          onSeedDemo={handleSeedDemo}
          onRequestClearDemo={requestClearDemo}
          onAddClientForCountry={(countryObj) => openModal(null, countryObj)}
          onEditClient={(collab) => openModal(collab)}
          onDeleteClient={requestDeleteSingle}
          onToggleClientStatus={handleToggleStatus}
        />
      ) : (
        <>
          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sage-muted z-10 pointer-events-none" />
              <input
                type="text"
                placeholder="Search clients, brands, cities, countries, testimonials..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: "2.75rem" }}
                className="field-luxury text-sm"
              />
            </div>

            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              aria-label="Filter by country"
              className="field-luxury text-xs sm:w-52"
            >
              <option value="All">All Countries ({items.length})</option>
              {countryFilterOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.count})
                </option>
              ))}
            </select>

            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              aria-label="Filter by record type"
              className="field-luxury text-xs sm:w-44"
            >
              <option value="all">Real + DEMO ({items.length})</option>
              <option value="real">Real Records ({realCount})</option>
              <option value="demo">DEMO Records ({demoCount})</option>
            </select>

            <CollectionStatusFilter value={statusFilter} onChange={setStatusFilter} />
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-sage-border bg-sage-card p-12 text-center space-y-3 text-sage-muted">
              <Briefcase className="h-8 w-8 mx-auto opacity-50" />
              <p className="text-sm font-medium text-forest">
                {items.length === 0 ? "No brand collaborations in the database yet." : "No collaborations match the current filters."}
              </p>
              {items.length === 0 && (
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openModal()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(72,125,72)] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Client Collaboration
                  </button>
                  <button
                    type="button"
                    onClick={handleSeedDemo}
                    disabled={demoBusy}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-900 px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Load Demo Data
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => {
                const isSelected = selectedIds.includes(item._id);
                const countryIso = resolveIsoCode(item.countryCode, item.country);
                return (
                  <div
                    key={item._id}
                    data-collab-card={item._id}
                    className={`rounded-3xl border bg-sage-card p-5 shadow-soft hover:shadow-editorial transition-all space-y-3 relative ${
                      item.active ? "border-sage-border" : "border-rose-200 bg-rose-50/20"
                    }`}
                  >
                    <div className="h-40 w-full rounded-2xl overflow-hidden bg-forest/5 border border-sage-border relative">
                      {item.heroImage || item.coverImage ? (
                        <img src={mediaUrl(item.heroImage || item.coverImage)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-xs text-sage-muted font-semibold">
                          No Portfolio Thumbnail
                        </div>
                      )}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            isSelected ? prev.filter((id) => id !== item._id) : [...prev, item._id]
                          )
                        }
                        className="absolute top-3 left-3 h-4 w-4 accent-copper rounded cursor-pointer z-10"
                      />
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        {item.isDemo && (
                          <span className="rounded-full bg-amber-100 border border-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-950 shadow-xs">
                            DEMO
                          </span>
                        )}
                        <span className="rounded-full bg-black/60 text-white px-2 py-0.5 text-[10px] font-mono">
                          #{item.displayOrder ?? item.order ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {(item.clientPhoto || item.logo || item.brandLogo) && (
                          <div className="h-11 w-11 rounded-xl border border-sage-border bg-white p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                              src={mediaUrl(item.clientPhoto || item.logo || item.brandLogo)}
                              alt={item.clientName || item.brandName || ""}
                              className="h-full w-full rounded-lg object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-site bg-sage-secondary/70 px-2 py-0.5 rounded-full border border-[rgb(72,125,72)]/20">
                              {item.category || "Production Partner"}
                            </span>
                            {Number(item.rating) > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                                {Number(item.rating).toFixed(1)}/5
                              </span>
                            )}
                          </div>
                          <h3 className="font-serif text-lg text-forest font-semibold mt-1 truncate">
                            {item.clientName || item.brandName || item.title}
                          </h3>
                          {item.brandName && item.clientName && (
                            <p className="text-xs text-sage-muted truncate">{item.brandName}</p>
                          )}
                          {(item.testimonial || item.description) && (
                            <p className="text-[11px] text-sage-muted/90 line-clamp-2 mt-1">
                              {item.testimonial || item.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px] text-site font-medium">
                            {(item.city || item.country) && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {countryIso ? `${getFlagEmoji(countryIso)} ` : ""}
                                {[item.city, item.country].filter(Boolean).join(", ")}
                              </span>
                            )}
                            {item.collaborationDate && (
                              <span className="inline-flex items-center gap-1 text-sage-muted">
                                <Calendar className="h-3 w-3 shrink-0" />
                                {item.collaborationDate}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        <div className="flex gap-1">
                          <CmsOrderControls
                            collection={items}
                            setCollection={setItems}
                            itemId={item._id}
                            endpoint="/api/v1/cms/collaborations"
                            onError={setError}
                          />
                        </div>
                        <div className="flex gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className={`p-1.5 rounded-xl border transition cursor-pointer ${
                              item.active
                                ? "border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                                : "border-warm-grey/30 text-sage-muted hover:text-forest"
                            }`}
                            title={item.active ? "Deactivate" : "Activate"}
                          >
                            {item.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(item)}
                            className="p-1.5 rounded-xl border border-sage-border text-forest hover:border-[rgb(72,125,72)] hover:text-site transition cursor-pointer"
                            title="Edit Collaboration"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteSingle(item)}
                            className="p-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Collaboration"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <CollectionPagination page={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} />
        </>
      )}

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-sage-border bg-white p-6 shadow-2xl space-y-4">
            <h3 className="font-serif text-xl text-forest font-semibold">{confirmDialog.title}</h3>
            <p className="text-xs text-sage-muted leading-relaxed">{confirmDialog.message}</p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-full border border-sage-border text-xs font-semibold text-forest hover:bg-sage-secondary transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer"
              >
                {confirmDialog.confirmLabel || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Brand Collaboration Modal (Shared Across Both Tabs) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/80 p-3 sm:p-6 backdrop-blur-md">
          <div className="relative max-w-2xl w-full max-h-[92vh] rounded-3xl border border-sage-light/40 bg-sage-card shadow-deep flex flex-col overflow-hidden my-auto">
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-sage-border/60 bg-sage-card shrink-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-serif text-2xl text-forest">
                  {editingItem ? "Edit Brand Collaboration" : "Add Brand Collaboration"}
                </h2>
                {formData.isDemo && (
                  <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                    DEMO
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-sage-muted hover:text-forest p-1.5 rounded-full hover:bg-sage-secondary transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 no-scrollbar bg-sage-card text-left">
                {modalError && (
                  <div className="flex items-center gap-2 rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <MediaUploadDropzone
                    folder="clients"
                    value={formData.clientPhoto}
                    onChange={(url) => setFormData((prev) => ({ ...prev, clientPhoto: url }))}
                    label="Client Profile Image"
                    description="Square portrait uploaded to /clients"
                  />
                  <MediaUploadDropzone
                    folder="brands"
                    value={formData.logo}
                    onChange={(url) => setFormData((prev) => ({ ...prev, logo: url }))}
                    label="Brand Logo (Optional)"
                    description="Logo for 3D globe pin"
                  />
                  <MediaUploadDropzone
                    folder="brands"
                    value={formData.heroImage}
                    onChange={(url) => setFormData((prev) => ({ ...prev, heroImage: url }))}
                    label="Portfolio / Video Thumbnail"
                    description="Image/still shown in showcase"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Client Name
                    </label>
                    <input
                      type="text"
                      value={formData.clientName}
                      onChange={(e) => setFormData((prev) => ({ ...prev, clientName: e.target.value }))}
                      placeholder="e.g. Aarav Mehta"
                      className="field-luxury text-sm font-serif"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Brand / Production House *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.brandName}
                      onChange={(e) => setFormData((prev) => ({ ...prev, brandName: e.target.value }))}
                      placeholder="e.g. Saffron Frame Productions"
                      className="field-luxury text-sm font-serif"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Collaboration Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Defaults to Brand Name"
                      className="field-luxury text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Client Rating (0.0 – 5.0)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      value={formData.rating}
                      onChange={(e) => setFormData((prev) => ({ ...prev, rating: e.target.value }))}
                      placeholder="e.g. 4.9"
                      className="field-luxury text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={formData.collaborationDate}
                      onChange={(e) => setFormData((prev) => ({ ...prev, collaborationDate: e.target.value }))}
                      className="field-luxury text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                    Client Testimonial (1–2 concise lines for Global Reach card)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.testimonial}
                    onChange={(e) => setFormData((prev) => ({ ...prev, testimonial: e.target.value }))}
                    placeholder="Concise testimonial displayed beside the globe..."
                    className="field-luxury text-xs"
                  />
                </div>

                <div className="rounded-2xl border border-sage-border bg-[#F8FBF7] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest">
                      <MapPin className="h-3.5 w-3.5 text-site" /> Country &amp; Globe Association
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={formData.countryCode || ""}
                        onChange={handleCountryDropdownChange}
                        aria-label="Associated Country"
                        className="rounded-xl border border-sage-border bg-white px-3 py-1.5 text-xs text-forest focus:border-site outline-none"
                      >
                        <option value="">Select Associated Country...</option>
                        {selectableCountries.map((wc) => (
                          <option key={wc.code} value={wc.code}>
                            {wc.flag} {wc.name} ({wc.code}){wc.inGlobalReach ? " ★" : ""}
                          </option>
                        ))}
                      </select>
                      <select
                        onChange={handleHubPresetChange}
                        defaultValue=""
                        className="rounded-xl border border-sage-border bg-white px-3 py-1.5 text-xs text-forest focus:border-site outline-none"
                      >
                        <option value="" disabled>Quick-fill Hub Coordinates...</option>
                        {hubLocations.map((hub) => (
                          <option key={hub.id || `${hub.city}-${hub.country}`} value={hub.id || `${hub.city}-${hub.country}`}>
                            {hub.city}, {hub.country} ({Number(hub.lat).toFixed(2)}, {Number(hub.lon).toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Country Name
                      </label>
                      <input
                        type="text"
                        value={formData.country}
                        onChange={(e) => setFormData((prev) => ({ ...prev, country: e.target.value }))}
                        placeholder="e.g. India"
                        className="field-luxury text-xs py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        ISO Code
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        value={formData.countryCode}
                        onChange={(e) => setFormData((prev) => ({ ...prev, countryCode: e.target.value.toUpperCase() }))}
                        placeholder="IN"
                        className="field-luxury text-xs py-2 font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        City
                      </label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                        placeholder="e.g. Chandigarh"
                        className="field-luxury text-xs py-2"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Company / Pin Latitude (-90 to 90)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.latitude}
                        onChange={(e) => setFormData((prev) => ({ ...prev, latitude: e.target.value }))}
                        placeholder="30.7333"
                        className="field-luxury text-xs py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Company / Pin Longitude (-180 to 180)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.longitude}
                        onChange={(e) => setFormData((prev) => ({ ...prev, longitude: e.target.value }))}
                        placeholder="76.7794"
                        className="field-luxury text-xs py-2 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Studio / Office Address (Optional)
                      </label>
                      <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                        placeholder="Verified studio street / district (leave empty if unconfirmed)"
                        className="field-luxury text-xs py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Existing City Preset
                      </label>
                      <select
                        onChange={handleCityPresetChange}
                        value=""
                        disabled={countryCityOptions.length === 0}
                        className="field-luxury text-xs py-2 bg-white disabled:opacity-50"
                      >
                        <option value="">
                          {countryCityOptions.length > 0 ? "Select saved city..." : "No saved cities"}
                        </option>
                        {countryCityOptions.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        City Hub Latitude (Optional)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.cityLatitude}
                        onChange={(e) => setFormData((prev) => ({ ...prev, cityLatitude: e.target.value }))}
                        placeholder="City center latitude"
                        className="field-luxury text-xs py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        City Hub Longitude (Optional)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.cityLongitude}
                        onChange={(e) => setFormData((prev) => ({ ...prev, cityLongitude: e.target.value }))}
                        placeholder="City center longitude"
                        className="field-luxury text-xs py-2 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                    Project Summary / Collaboration Details (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Scope of editing, grading, or post-production deliverables..."
                    className="field-luxury text-xs"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Category
                    </label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                      placeholder="Luxury Wedding Cinema"
                      className="field-luxury text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.displayOrder}
                      onChange={(e) => setFormData((prev) => ({ ...prev, displayOrder: e.target.value }))}
                      className="field-luxury text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Video Reel URL (Optional)
                    </label>
                    <div className="relative">
                      <Video className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-sage-muted pointer-events-none" />
                      <input
                        type="text"
                        value={formData.videoUrl}
                        onChange={(e) => setFormData((prev) => ({ ...prev, videoUrl: e.target.value }))}
                        style={{ paddingLeft: "2.25rem" }}
                        placeholder="https://..."
                        className="field-luxury text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.active}
                      onChange={(e) => setFormData((prev) => ({ ...prev, active: e.target.checked }))}
                      className="h-4 w-4 accent-[rgb(72,125,72)] rounded cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-forest">Active &amp; Published on Website</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.isDemo}
                      onChange={(e) => setFormData((prev) => ({ ...prev, isDemo: e.target.checked }))}
                      className="h-4 w-4 accent-amber-600 rounded cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-amber-900">Mark as DEMO Record</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                    Short Description / Deliverables
                  </label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Details about the collaboration or delivered post-production suite..."
                    className="field-luxury text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 p-4 sm:p-5 border-t border-sage-border/60 bg-sage-card/95 backdrop-blur-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-sage-border text-xs font-semibold text-forest hover:border-[rgb(72,125,72)] transition cursor-pointer bg-sage-card"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[rgb(72,125,72)] text-white text-xs font-semibold hover:bg-[#7C9B69] transition shadow-sage cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingItem ? "Update Collaboration" : "Save Collaboration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
