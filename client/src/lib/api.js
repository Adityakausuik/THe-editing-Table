/* global BroadcastChannel, CustomEvent, FormData, Headers, fetch, sessionStorage */

import fallbackMedia from "../assets/the-editing-table-logo.png";
import { sanitizeStudio } from "./sanitizeStudio.js";
import { getApiConfigurationError } from "./apiConfiguration.js";
import { createInFlightRequests } from "./inFlightRequests.js";

const isVercelPreview = import.meta.env.VERCEL_ENV === "preview";
const previewApiUrl = typeof import.meta.env.VITE_PREVIEW_API_URL === "string"
  ? import.meta.env.VITE_PREVIEW_API_URL.trim()
  : "";
const configuredApiRoot = isVercelPreview ? previewApiUrl : import.meta.env.VITE_API_URL;

export const API_CONFIGURATION_ERROR = getApiConfigurationError({
  vercelEnv: import.meta.env.VERCEL_ENV,
  previewApiUrl,
  productionApiUrl: import.meta.env.VITE_API_URL
});

export const API_ROOT = (() => {
  const configured = typeof configuredApiRoot === "string" ? configuredApiRoot.trim() : "";
  let configuredHostname = "";
  if (/^https?:\/\//i.test(configured)) {
    try {
      configuredHostname = new URL(configured).hostname.toLowerCase();
    } catch {
      configuredHostname = "";
    }
  }

  // The frontend and API are deployed as separate Vercel projects. Allow an
  // explicitly configured URL for this backend project (especially its
  // isolated Preview deployment), while refusing arbitrary Vercel hosts.
  const isEditingTableBackend =
    configuredHostname.startsWith("t-he-editing-table-server") &&
    configuredHostname.endsWith(".vercel.app");

  // Ignore stale local URLs and unrelated Vercel URLs. The configured backend
  // project is the only Vercel host that may be called cross-origin.
  if (
    !configured ||
    (configured.includes(".vercel.app") && !isEditingTableBackend) ||
    (configured.includes("t-he-editing-table-server") && !isEditingTableBackend) ||
    configured.includes("localhost") ||
    configured.includes("127.0.0.1")
  ) {
    return "/api";
  }

  // If running in browser, always default to same-origin /api unless an explicit custom domain HTTPS backend is set
  if (typeof window !== "undefined") {
    if (/^https?:\/\//i.test(configured)) {
      return configured.replace(/\/+$/, "");
    }
    return "/api";
  }

  return configured.replace(/\/+$/, "");
})();

export const API_ORIGIN = (() => {
  if (/^https?:\/\//i.test(API_ROOT)) {
    try {
      return new URL(API_ROOT).origin;
    } catch {
      // fallback
    }
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
})();
const cmsChannel = typeof BroadcastChannel === "function" ? new BroadcastChannel("editing-table-cms") : null;
const sharePublicRead = createInFlightRequests();
export const AUTH_SESSION_EXPIRED_EVENT = "auth:session-expired";
export const FALLBACK_MEDIA_URL = fallbackMedia;

function notifyAuthSessionExpired(path) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT, {
    detail: { path, at: Date.now() }
  }));
}

function cmsEventKey(rawUrl = "") {
  if (rawUrl.includes("/services")) return "services";
  if (rawUrl.includes("/portfolio")) return "portfolio";
  if (rawUrl.includes("/video-showcase")) return "video-showcase";
  if (rawUrl.includes("/careers")) return "careers";
  if (rawUrl.includes("/contact")) return "contact";
  if (rawUrl.includes("/collaborations")) return "collaborations";
  if (rawUrl.includes("/blog")) return "blogs";
  if (rawUrl.includes("/about-me")) return "about-me";
  if (rawUrl.includes("/team")) return "team";
  if (rawUrl.includes("/settings")) return "settings";
  if (rawUrl.includes("/reviews")) return "reviews";
  return "";
}

export function apiUrl(path) {
  if (API_CONFIGURATION_ERROR) throw new Error(API_CONFIGURATION_ERROR);
  if (/^https?:\/\//i.test(path)) return path;
  let normalizedPath = path.startsWith("/") ? path : `/${path}`;

  // If API_ROOT ends with /api (e.g. "/api" or "https://domain.com/api")
  if (API_ROOT.endsWith("/api")) {
    // If path also starts with /api/, strip one /api to prevent /api/api/
    if (normalizedPath.startsWith("/api/")) {
      normalizedPath = normalizedPath.slice(4);
    }
    return `${API_ROOT}${normalizedPath}`;
  }

  // If API_ROOT does not end with /api (e.g. "https://domain.com")
  if (!normalizedPath.startsWith("/api/") && normalizedPath !== "/api" && !normalizedPath.startsWith("/uploads")) {
    normalizedPath = `/api${normalizedPath}`;
  }
  return `${API_ROOT}${normalizedPath}`;
}

export function mediaUrl(src) {
  if (!src) return FALLBACK_MEDIA_URL;
  const normalizedSrc = String(src).replace(/\\/g, "/");
  if (normalizedSrc.startsWith("data:") || normalizedSrc.startsWith("blob:") || normalizedSrc.startsWith("/assets/") || normalizedSrc.startsWith("/src/")) return normalizedSrc;
  if (/^https?:\/\//i.test(normalizedSrc)) {
    try {
      const parsed = new URL(normalizedSrc);
      if (parsed.pathname.startsWith("/api/uploads/")) {
        return `${parsed.origin}${parsed.pathname.slice(4)}${parsed.search}`;
      }
      return normalizedSrc;
    } catch {
      return FALLBACK_MEDIA_URL;
    }
  }
  if (API_CONFIGURATION_ERROR) return FALLBACK_MEDIA_URL;
  const cleaned = normalizedSrc.startsWith("/api/uploads/") ? normalizedSrc.slice(4) : normalizedSrc;
  const path = cleaned.startsWith("/uploads/") ? cleaned : `/uploads/${cleaned.replace(/^\/+/, "")}`;
  return `${API_ORIGIN}${path}`;
}

export function apiFetch(path, options = {}) {
  // Only share identical, unauthenticated public reads with no custom options.
  // Requests with credentials, signals or custom headers retain independent lifecycles.
  const isPublicRead = /^(?:\/api)?\/v1\/(?:cms\/(?:settings|collaborations(?:\/global-reach)?)|reviews(?:\?limit=100)?)$/.test(path);
  if (isPublicRead && Object.keys(options).length === 0 &&
      typeof sessionStorage !== "undefined" && !sessionStorage.getItem("accessToken")) {
    return sharePublicRead(path, () => executeApiFetch(path, options));
  }
  return executeApiFetch(path, options);
}

async function executeApiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const method = String(options.method || "GET").toUpperCase();
  const csrfToken = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("csrfToken") : null;
  const authToken = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("accessToken") : null;

  if (authToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrfToken && !headers.has("X-CSRF-Token")) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  const url = apiUrl(path);
  let response;
  try {
    response = await fetch(url, {
      credentials: "include",
      cache: "no-store",
      ...options,
      headers
    });
  } catch (netErr) {
    const isNetworkError =
      netErr instanceof TypeError ||
      netErr.name === "TypeError" ||
      /failed to fetch/i.test(netErr.message) ||
      /network\s?error/i.test(netErr.message);

    const err = new Error(
      isNetworkError
        ? `Unable to connect to the backend server (${netErr.message}). Please verify the server is running and accessible at ${url}.`
        : (netErr.message || "Network request failed")
    );
    err.isNetworkError = isNetworkError;
    err.originalError = netErr;
    throw err;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok || !payload || payload?.success === false) {
    if (response.status === 401) notifyAuthSessionExpired(path);
    let errMsg = payload?.message;
    if (!errMsg) {
      if (!isJson) {
        errMsg = `API endpoint returned non-JSON (${contentType || "text/html"}). The backend API is not accessible at ${url}.`;
      } else {
        errMsg = `API request failed with status ${response.status}`;
      }
    }
    const error = new Error(errMsg);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  const result = sanitizeStudio(payload);
  if (method !== "GET" && method !== "HEAD") {
    const key = cmsEventKey(path);
    if (key) notifyCmsChanged(key);
  }
  return result;
}

export function isPlaceholderPhone(value) {
  return /x{4,}/i.test(String(value || ""));
}

export function isDemoContentItem(item) {
  if (!item || typeof item !== "object") return false;
  if (item.isDemo === true) return true;
  const explicitlyNonDemo = item.isDemo === false;
  if (!explicitlyNonDemo && String(item.slug || "").toLowerCase().startsWith("demo-")) return true;
  const copy = String(
    item.testimonial || item.feedback || item.shortDescription || item.description || ""
  );
  if (/^\s*sample demo\s+(feedback|project)\s*:/i.test(copy)) return true;
  return !explicitlyNonDemo && /^\s*sample demo\b/i.test(copy);
}

export async function getCmsData(path) {
  try {
    const payload = await apiFetch(path);
    return Array.isArray(payload.data) ? payload.data : [];
  } catch {
    return [];
  }
}

export async function apiFetchBlob(path) {
  const headers = new Headers();
  const authToken = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("accessToken") : null;
  if (authToken) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }
  const response = await fetch(apiUrl(path), {
    headers,
    credentials: "include",
    cache: "no-store"
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    if (response.status === 401) notifyAuthSessionExpired(path);
    const error = new Error(payload?.message || `Download failed with status ${response.status}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return response.blob();
}

export function notifyCmsChanged(key) {
  const detail = { key, at: Date.now() };
  window.dispatchEvent(new CustomEvent("cms:changed", { detail }));
  cmsChannel?.postMessage(detail);
}

export function subscribeToCmsChanges(listener) {
  const handleWindow = (event) => listener(event.detail);
  const handleBroadcast = (event) => listener(event.data);
  window.addEventListener("cms:changed", handleWindow);
  cmsChannel?.addEventListener("message", handleBroadcast);
  return () => {
    window.removeEventListener("cms:changed", handleWindow);
    cmsChannel?.removeEventListener("message", handleBroadcast);
  };
}
