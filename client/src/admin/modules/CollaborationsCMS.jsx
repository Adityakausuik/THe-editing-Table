/* global confirm, console */
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Globe2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, mediaUrl } from "../../lib/api.js";
import { GLOBAL_LOCATIONS } from "../../data/globalLocations.js";
import { WORLD_COUNTRIES } from "../data/countries.js";
import MediaUploadDropzone from "../components/MediaUploadDropzone.jsx";
import CmsOrderControls from "../components/CmsOrderControls.jsx";
import { CollectionPagination, CollectionStatusFilter, useAdminCollectionView } from "../components/AdminCollectionView.jsx";
import GlobalReachManager from "../components/GlobalReachManager.jsx";

export default function CollaborationsCMS() {
  const [activeTab, setActiveTab] = useState("global-reach"); // "global-reach" | "projects"
  const [items, setItems] = useState([]);
  const [hubLocations, setHubLocations] = useState(GLOBAL_LOCATIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [countryFilter, setCountryFilter] = useState("All");
  const [formData, setFormData] = useState({
    title: "",
    brandName: "",
    clientName: "",
    clientPhoto: "",
    category: "Production Partner",
    heroImage: "",
    logo: "",
    country: "",
    city: "",
    latitude: "",
    longitude: "",
    rating: "",
    testimonial: "",
    description: "",
    active: true
  });

  const fetchCollaborations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [collabRes, reachRes] = await Promise.allSettled([
        apiFetch("/api/v1/cms/collaborations/admin"),
        apiFetch("/api/v1/cms/collaborations/global-reach")
      ]);

      if (reachRes.status === "fulfilled" && Array.isArray(reachRes.value?.data?.locations) && reachRes.value.data.locations.length > 0) {
        setHubLocations(reachRes.value.data.locations);
      }

      if (collabRes.status === "fulfilled") {
        setItems(Array.isArray(collabRes.value.data) ? collabRes.value.data : []);
      } else {
        throw collabRes.reason;
      }
    } catch (err) {
      console.warn("Fetch collaborations admin endpoint failed, falling back to public endpoint:", err.message);
      try {
        const publicData = await apiFetch("/api/v1/cms/collaborations");
        if (Array.isArray(publicData.data) && publicData.data.length > 0) {
          setItems(publicData.data);
          setError(null);
          return;
        }
      } catch {
        // Fall back to original error
      }
      setError(err.message || "Failed to fetch brand collaborations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollaborations();
  }, [fetchCollaborations]);

  const openModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setFormData({
        title: item.title || "",
        brandName: item.brandName || item.companyName || item.brand || "",
        clientName: item.clientName || "",
        clientPhoto: item.clientPhoto || "",
        category: item.category || "Production Partner",
        heroImage: item.heroImage || item.coverImage || "",
        logo: item.logo || item.brandLogo || "",
        country: item.country || "",
        city: item.city || "",
        latitude: item.latitude ?? item.lat ?? "",
        longitude: item.longitude ?? item.lon ?? "",
        rating: item.rating ?? "",
        testimonial: item.testimonial || "",
        description: item.description || item.shortDescription || "",
        active: item.active !== undefined ? item.active : item.published !== false
      });
    } else {
      setFormData({
        title: "",
        brandName: "",
        clientName: "",
        clientPhoto: "",
        category: "Production Partner",
        heroImage: "",
        logo: "",
        country: countryFilter !== "All" ? countryFilter : "",
        city: "",
        latitude: "",
        longitude: "",
        rating: "",
        testimonial: "",
        description: "",
        active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleCountryPresetChange = (e) => {
    const selectedCountry = e.target.value;
    if (!selectedCountry) return;
    const hub = hubLocations.find((l) => String(l.country || "").toLowerCase() === selectedCountry.toLowerCase());
    setFormData((prev) => ({
      ...prev,
      country: selectedCountry,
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
      city: hub.city || prev.city,
      latitude: hub.lat ?? prev.latitude,
      longitude: hub.lon ?? prev.longitude
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const isNew = !editingItem;
      const url = isNew
        ? "/api/v1/cms/collaborations"
        : `/api/v1/cms/collaborations/${editingItem._id}`;
      const method = isNew ? "POST" : "PATCH";

      const payload = {
        ...formData,
        title: (formData.title || "").trim() || (formData.brandName || "").trim() || (formData.clientName || "").trim(),
        brandName: (formData.brandName || "").trim() || (formData.clientName || "").trim() || (formData.title || "").trim(),
        clientName: (formData.clientName || "").trim(),
        clientPhoto: formData.clientPhoto || "",
        brandLogo: formData.logo || "",
        country: (formData.country || "").trim(),
        city: (formData.city || "").trim(),
        latitude: formData.latitude === "" || formData.latitude === null ? null : Number(formData.latitude),
        longitude: formData.longitude === "" || formData.longitude === null ? null : Number(formData.longitude),
        rating: formData.rating === "" || formData.rating === null ? null : Number(formData.rating),
        testimonial: (formData.testimonial || "").trim()
      };

      await apiFetch(url, {
        method,
        body: JSON.stringify(payload)
      });

      setSavedMsg(`Brand collaboration ${isNew ? "created" : "updated"} successfully!`);
      setTimeout(() => setSavedMsg(""), 3000);
      setIsModalOpen(false);
      fetchCollaborations();
    } catch (err) {
      console.error("Submit error:", err);
      setError(err.message || "Failed to save brand collaboration.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = !item.active;
    setError(null);
    try {
      await apiFetch(`/api/v1/cms/collaborations/${item._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: nextStatus })
      });
      fetchCollaborations();
    } catch (err) {
      console.error("Status toggle error:", err);
      setError(err.message || "Failed to update brand collaboration status.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this brand collaboration?")) return;
    setError(null);
    try {
      await apiFetch(`/api/v1/cms/collaborations/${id}`, {
        method: "DELETE"
      });
      setSavedMsg("Brand collaboration deleted successfully.");
      setTimeout(() => setSavedMsg(""), 3000);
      fetchCollaborations();
    } catch (err) {
      console.error("Delete error:", err);
      setError(err.message || "Failed to delete brand collaboration.");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected brand collaborations?`)) return;

    setError(null);
    try {
      await apiFetch("/api/v1/cms/collaborations/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds })
      });

      setSelectedIds([]);
      setSavedMsg("Bulk deletion completed.");
      setTimeout(() => setSavedMsg(""), 3000);
      fetchCollaborations();
    } catch (err) {
      console.error("Bulk delete error:", err);
      setError(err.message || "Failed to delete selected brand collaborations.");
    }
  };

  const countryOptions = [...new Set(items.map((item) => String(item.country || "").trim()).filter(Boolean))].sort();

  const itemsForCountry = countryFilter === "All"
    ? items
    : items.filter((item) => String(item.country || "").trim().toLowerCase() === countryFilter.toLowerCase());

  const {
    pageItems: filtered,
    totalItems,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    totalPages
  } = useAdminCollectionView(
    itemsForCountry,
    search,
    (item) => `${item.title || ""} ${item.brandName || ""} ${item.clientName || ""} ${item.city || ""} ${item.country || ""} ${item.testimonial || ""}`,
    (item) => item.active
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-sage-border pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-site">CMS Module</span>
          <h1 className="font-heading text-3xl text-forest">Brand Collaborations &amp; Global Reach</h1>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === "projects" && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 text-white px-4 py-2 text-xs font-semibold hover:bg-rose-700 transition cursor-pointer shadow-soft shrink-0"
            >
              <Trash2 className="h-4 w-4" /> Delete ({selectedIds.length})
            </button>
          )}

          {activeTab === "projects" && (
            <>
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
                <Plus className="h-4 w-4" /> Add Brand Campaign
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
          Global Reach Countries (Homepage Marquee)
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
          Brand Campaigns &amp; Showcase ({items.length})
        </button>
      </div>

      {activeTab === "global-reach" ? (
        <GlobalReachManager />
      ) : (
        <>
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

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sage-muted z-10 pointer-events-none" />
              <input
                type="text"
                placeholder="Search clients, brands, cities, or countries..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: "2.75rem" }}
                className="field-luxury text-sm"
              />
            </div>

            {countryOptions.length > 0 && (
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                aria-label="Filter by country"
                className="field-luxury text-xs sm:w-52"
              >
                <option value="All">All Countries ({items.length})</option>
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c} ({items.filter((i) => String(i.country || "").trim().toLowerCase() === c.toLowerCase()).length})
                  </option>
                ))}
              </select>
            )}
          </div>

      <CollectionStatusFilter value={statusFilter} onChange={setStatusFilter} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const isSelected = selectedIds.includes(item._id);
          return (
            <div
              key={item._id}
              className={`rounded-3xl border bg-sage-card p-5 shadow-soft hover:shadow-editorial transition-all space-y-3 relative ${
                item.active ? "border-sage-border" : "border-rose-200 bg-rose-50/20"
              }`}
            >
              <div className="h-40 w-full rounded-2xl overflow-hidden bg-forest/5 border border-sage-border relative">
                {item.heroImage || item.coverImage ? (
                  <img src={mediaUrl(item.heroImage || item.coverImage)} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-xs text-sage-muted font-semibold">
                    No Campaign Hero Image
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
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  {(item.clientPhoto || item.logo || item.brandLogo) && (
                    <div className="h-10 w-10 rounded-xl border border-sage-border bg-white p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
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
                        {item.category || "Brand Collaboration"}
                      </span>
                      {Number(item.rating) > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          {Number(item.rating).toFixed(1)}/5
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-xl text-forest font-semibold mt-1 truncate">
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
                    {(item.city || item.country) && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-site mt-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {[item.city, item.country].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-1 shrink-0">
                  <CmsOrderControls
                    collection={items}
                    setCollection={setItems}
                    itemId={item._id}
                    endpoint="/api/v1/cms/collaborations"
                    onError={setError}
                  />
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
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item._id)}
                    className="p-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <CollectionPagination page={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} />
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/80 p-3 sm:p-6 backdrop-blur-md">
          <div className="relative max-w-xl w-full max-h-[92vh] rounded-3xl border border-sage-light/40 bg-sage-card shadow-deep flex flex-col overflow-hidden my-auto">
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-sage-border/60 bg-sage-card shrink-0">
              <h2 className="font-serif text-2xl text-forest">
                {editingItem ? "Edit Brand Collaboration" : "Add Brand Collaboration"}
              </h2>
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
                <div className="grid gap-4 sm:grid-cols-3">
                  <MediaUploadDropzone
                    folder="clients"
                    value={formData.clientPhoto}
                    onChange={(url) => setFormData({ ...formData, clientPhoto: url })}
                    label="Client Photo (Thumbnail)"
                    description="Square client portrait shown in the Global Reach showcase panel"
                  />
                  <MediaUploadDropzone
                    folder="brands"
                    value={formData.logo}
                    onChange={(url) => setFormData({ ...formData, logo: url })}
                    label="Company Logo"
                    description="Transparent PNG or square logo shown on the 3D Earth marker"
                  />
                  <MediaUploadDropzone
                    folder="brands"
                    value={formData.heroImage}
                    onChange={(url) => setFormData({ ...formData, heroImage: url })}
                    label="Campaign Hero Image (Optional)"
                    description="Optional campaign banner image for showcase page"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Client Name (For Country Showcase)
                    </label>
                    <input
                      type="text"
                      value={formData.clientName}
                      onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                      placeholder="e.g. Aarav Mehta"
                      className="field-luxury text-sm font-serif"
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
                      onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                      placeholder="e.g. 4.8"
                      className="field-luxury text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                    Client Testimonial / Short Feedback (1–2 lines)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.testimonial}
                    onChange={(e) => setFormData({ ...formData, testimonial: e.target.value })}
                    placeholder="Concise client feedback displayed in the Global Reach side card..."
                    className="field-luxury text-xs"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Company / Studio Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.brandName}
                      onChange={(e) => setFormData({ ...formData, brandName: e.target.value })}
                      placeholder="e.g. North Star Creative"
                      className="field-luxury text-sm font-serif"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Project / Collaboration Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Defaults to Company Name if empty"
                      className="field-luxury text-sm"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-sage-border bg-[#F8FBF7] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest">
                      <MapPin className="h-3.5 w-3.5 text-site" /> Globe Location Assignment
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <select
                        onChange={handleCountryPresetChange}
                        value=""
                        className="rounded-xl border border-sage-border bg-white px-3 py-1.5 text-xs text-forest focus:border-site outline-none"
                      >
                        <option value="" disabled>Select Country...</option>
                        {WORLD_COUNTRIES.map((wc) => (
                          <option key={wc.code} value={wc.name}>
                            {wc.flag} {wc.name}
                          </option>
                        ))}
                      </select>
                      <select
                        onChange={handleHubPresetChange}
                        defaultValue=""
                        className="rounded-xl border border-sage-border bg-white px-3 py-1.5 text-xs text-forest focus:border-site outline-none"
                      >
                        <option value="" disabled>Quick-fill from Globe Hub...</option>
                        {hubLocations.map((hub) => (
                          <option key={hub.id || `${hub.city}-${hub.country}`} value={hub.id || `${hub.city}-${hub.country}`}>
                            {hub.city}, {hub.country} ({Number(hub.lat).toFixed(2)}, {Number(hub.lon).toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Country
                      </label>
                      <input
                        type="text"
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                        placeholder="e.g. Canada"
                        className="field-luxury text-xs py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        City
                      </label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        placeholder="e.g. Toronto"
                        className="field-luxury text-xs py-2"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Latitude (-90 to 90)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.latitude}
                        onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                        placeholder="e.g. 43.6532"
                        className="field-luxury text-xs py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                        Longitude (-180 to 180)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.longitude}
                        onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                        placeholder="e.g. -79.3832"
                        className="field-luxury text-xs py-2 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                      Category / Service Type
                    </label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      placeholder="e.g. Luxury Wedding Cinema"
                      className="field-luxury text-sm"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formData.active}
                        onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                        className="h-4 w-4 accent-[rgb(72,125,72)] rounded cursor-pointer"
                      />
                      <span className="text-xs font-semibold text-forest">
                        Published &amp; Active on 3D Globe
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sage-muted mb-1 uppercase tracking-wider">
                    Related Project / Collaboration Details
                  </label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  {saving ? "Saving..." : "Save Brand Collaboration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
