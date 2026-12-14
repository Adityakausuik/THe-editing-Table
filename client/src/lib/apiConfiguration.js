function normalizeEndpoint(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const parsed = new URL(value.trim());
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`.toLowerCase();
  } catch {
    return "";
  }
}

const KNOWN_PRODUCTION_API_HOSTS = new Set([
  "t-he-editing-table-server.vercel.app",
  "t-he-editing-table-server-aditya-e619.vercel.app",
  "t-he-editing-table-server-git-main-aditya-e619.vercel.app"
]);

export function getApiConfigurationError({ vercelEnv, previewApiUrl, productionApiUrl } = {}) {
  if (vercelEnv !== "preview") return "";

  const previewUrl = typeof previewApiUrl === "string" ? previewApiUrl.trim() : "";
  if (!previewUrl) {
    return "Preview API is not configured. Set VITE_PREVIEW_API_URL to an isolated Preview backend.";
  }

  let previewHost = "";
  try {
    previewHost = new URL(previewUrl).hostname.toLowerCase();
  } catch {
    return "Preview API URL is invalid. Set VITE_PREVIEW_API_URL to an isolated Preview backend.";
  }

  const sameAsProduction = normalizeEndpoint(previewUrl) !== ""
    && normalizeEndpoint(previewUrl) === normalizeEndpoint(productionApiUrl);
  if (sameAsProduction || KNOWN_PRODUCTION_API_HOSTS.has(previewHost)) {
    return "Preview API must not point to the Production backend.";
  }

  return "";
}
