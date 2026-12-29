/**
 * Caches and hydrates SVG markup inline inside the detached `.tet-xmas-root` layer
 * so every inner element (pine twigs, holly berries, fairy bulbs, hat pom-pom,
 * gift ribbons, bauble reflections, and stars) animates independently via CSS.
 */
const svgTextCache = new Map();
const svgTemplateCache = new Map();
let uniqueIdCounter = 0;

function decodeDataUriSvg(url) {
  if (typeof url !== "string") return null;
  if (url.startsWith("data:image/svg+xml")) {
    const commaIdx = url.indexOf(",");
    if (commaIdx === -1) return null;
    const raw = url.slice(commaIdx + 1);
    const meta = url.slice(0, commaIdx);
    try {
      return meta.includes(";base64") ? atob(raw) : decodeURIComponent(raw);
    } catch {
      return null;
    }
  }
  return null;
}

async function loadSvgText(url) {
  if (svgTextCache.has(url)) {
    return svgTextCache.get(url);
  }

  const inlineDecoded = decodeDataUriSvg(url);
  if (inlineDecoded) {
    svgTextCache.set(url, inlineDecoded);
    return inlineDecoded;
  }

  const pending = fetch(url)
    .then((res) => (res.ok ? res.text() : ""))
    .catch(() => "");

  svgTextCache.set(url, pending);
  const resolved = await pending;
  svgTextCache.set(url, resolved);
  return resolved;
}

/**
 * Populates `containerEl` cleanly with an animated inline SVG matching `url`,
 * preserving any child ornament slots (`replaceWith` instead of `replaceChildren`)
 * and automatically avoiding gradient/filter `<defs>` ID collisions across sections.
 */
export function mountAnimatedSvg(containerEl, url, { className = "tet-xmas-svg-block", preserveAspectRatio } = {}) {
  if (!containerEl || !url) return;

  const prevMedia = containerEl.querySelector(":scope > [data-tet-xmas-svg-media]");
  if (prevMedia) prevMedia.remove();

  // Render instant non-blocking image placeholder while inline SVG hydrates asynchronously
  const fallbackImg = containerEl.ownerDocument.createElement("img");
  fallbackImg.src = url;
  fallbackImg.alt = "";
  fallbackImg.className = className;
  fallbackImg.setAttribute("data-tet-xmas-svg-media", "true");
  containerEl.prepend(fallbackImg);

  const instanceId = `s${++uniqueIdCounter}`;
  containerEl.dataset.tetSvgTarget = url;

  loadSvgText(url).then((rawMarkup) => {
    if (!rawMarkup || !containerEl.isConnected || containerEl.dataset.tetSvgTarget !== url) return;
    const doc = containerEl.ownerDocument;
    let template = svgTemplateCache.get(url);
    if (!template) {
      const DocWindow = doc.defaultView || window;
      template = new DocWindow.DOMParser().parseFromString(rawMarkup, "image/svg+xml").documentElement;
      if (template?.tagName.toLowerCase() !== "svg") return;
      svgTemplateCache.set(url, template);
    }
    const svgEl = template.cloneNode(true);
    // Namespace only attributes in this clone; avoid reparsing the asset.
    const ids = new Set([svgEl, ...svgEl.querySelectorAll("[id]")].map((el) => el.id).filter(Boolean));
    for (const el of [svgEl, ...svgEl.querySelectorAll("*")]) {
      for (const attr of Array.from(el.attributes)) {
        if (attr.name === "id" && ids.has(attr.value)) {
          el.setAttribute("id", `${attr.value}-${instanceId}`);
        } else if (attr.value.includes("url(#") || attr.value.startsWith("#")) {
          const value = attr.value.replace(/url\(#([^)]+)\)|^#(.+)$/g, (match, urlId, hrefId) => {
            const id = urlId || hrefId;
            return ids.has(id) ? (urlId ? `url(#${id}-${instanceId})` : `#${id}-${instanceId}`) : match;
          });
          if (value !== attr.value) el.setAttributeNS(attr.namespaceURI, attr.name, value);
        }
      }
    }
    if (!svgEl || svgEl.tagName.toLowerCase() !== "svg") return;

    svgEl.classList.add(...className.split(" ").filter(Boolean));
    svgEl.setAttribute("aria-hidden", "true");
    svgEl.setAttribute("data-tet-xmas-svg-media", "true");
    if (preserveAspectRatio) {
      svgEl.setAttribute("preserveAspectRatio", preserveAspectRatio);
    }

    const imported = containerEl.ownerDocument.importNode(svgEl, true);
    if (fallbackImg.isConnected) {
      fallbackImg.replaceWith(imported);
    } else {
      containerEl.prepend(imported);
    }
  });
}
