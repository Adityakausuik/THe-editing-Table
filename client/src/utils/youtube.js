/* global URLSearchParams */
/**
 * Shared YouTube utility functions for parsing, validating, and generating embed URLs.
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

export function getYouTubeId(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();

  // If it's already an 11-character alphanumeric YouTube ID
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
  return Boolean(getYouTubeId(url));
}

export function getYouTubeEmbedUrl(urlOrId, options = {}) {
  const id = getYouTubeId(urlOrId);
  if (!id) return "";

  const {
    autoplay = 1,
    mute = 1,
    loop = 1,
    controls = 0,
    showinfo = 0,
    rel = 0,
    modestbranding = 1,
    playsinline = 1
  } = options;

  const params = new URLSearchParams({
    autoplay: String(autoplay),
    mute: String(mute),
    loop: String(loop),
    playlist: id,
    controls: String(controls),
    showinfo: String(showinfo),
    rel: String(rel),
    iv_load_policy: "3",
    disablekb: "1",
    modestbranding: String(modestbranding),
    playsinline: String(playsinline)
  });

  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function getYouTubeThumbnail(urlOrId, quality = "hqdefault") {
  const id = getYouTubeId(urlOrId);
  if (!id) return "";
  return `https://img.youtube.com/vi/${id}/${quality}.jpg`;
}
