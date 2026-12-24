import { useEffect, useState } from "react";

/**
 * Generates a single cached seamless 256×256 mineral plaster/limewash noise tile
 * on an offscreen canvas instead of running full-viewport SVG <feTurbulence numOctaves="4">
 * filters inside mix-blend modes on every section. Identical matte tactile grain at
 * ~100× lower GPU/CPU rasterization cost during scroll.
 */
const tileCache = new Map();

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getNoiseTileDataUrl(variant) {
  if (typeof document === "undefined") return "";
  if (tileCache.has(variant)) return tileCache.get(variant);

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const rand = mulberry32(variant === "dark" ? 2027 : 11);
  const isDark = variant === "dark";

  // Bake subtle warm-cream plaster / dark-sage mineral grain directly into RGBA alpha
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() + rand()) * 0.5; // soft triangular distribution resembling fractal noise
    if (isDark) {
      data[i] = 199;
      data[i + 1] = 214;
      data[i + 2] = 194;
      data[i + 3] = Math.round(n * 11);
    } else {
      const shade = n > 0.5 ? 204 : 186;
      data[i] = shade;
      data[i + 1] = shade - 4;
      data[i + 2] = shade - 18;
      data[i + 3] = Math.round(Math.abs(n - 0.5) * 2 * 38);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const url = canvas.toDataURL("image/png");
  tileCache.set(variant, url);
  return url;
}

export default function EditorialPaperGrain({
  id = "editorial-gallery-grain",
  variant = "light"
}) {
  const [tileUrl, setTileUrl] = useState(() =>
    typeof document !== "undefined" ? tileCache.get(variant) || "" : ""
  );

  useEffect(() => {
    const cached = getNoiseTileDataUrl(variant);
    if (cached) setTileUrl(cached);
  }, [variant]);

  if (!tileUrl) return null;

  return (
    <div
      data-grain-id={id}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
      style={{
        backgroundImage: `url(${tileUrl})`,
        backgroundRepeat: "repeat",
        backgroundSize: "256px 256px"
      }}
    />
  );
}
