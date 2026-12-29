import sharp from "sharp";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

for (const variant of ["light", "dark"]) {
  const random = mulberry32(variant === "dark" ? 2027 : 11);
  const pixels = Buffer.alloc(256 * 256 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const n = (random() + random()) * 0.5;
    const shade = n > 0.5 ? 204 : 186;
    pixels.set(variant === "dark"
      ? [199, 214, 194, Math.round(n * 11)]
      : [shade, shade - 4, shade - 18, Math.round(Math.abs(n - 0.5) * 2 * 38)], i);
  }
  await sharp(pixels, { raw: { width: 256, height: 256, channels: 4 } })
    .webp({ lossless: true, effort: 6 }).toFile(`client/src/assets/plaster-grain-${variant}.webp`);
}
