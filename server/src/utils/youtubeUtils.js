/**
 * Backend YouTube utility functions for validating YouTube URLs and extracting video IDs.
 */

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be"
]);

export function extractYouTubeId(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  let parsed;
  try {
    parsed = new URL(trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) return null;

  if (host === "youtu.be") {
    const seg = parsed.pathname.replace(/^\/+/, "").split("/")[0];
    return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
  }

  const vParam = parsed.searchParams.get("v");
  if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

  const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|v|live)\/([a-zA-Z0-9_-]{11})(?:[/?#]|$)/i);
  if (pathMatch) return pathMatch[1];

  return null;
}

export function isValidYouTubeUrl(url) {
  return Boolean(extractYouTubeId(url));
}
