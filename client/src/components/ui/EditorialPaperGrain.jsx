/**
 * Subtle matte rough plaster / limewash wall grain shared seamlessly across sections.
 * Uses uniform fine mineral grain without height-dependent radial washes so adjacent
 * section boundaries remain imperceptible.
 */
export default function EditorialPaperGrain({
  id = "editorial-gallery-grain",
  variant = "light"
}) {
  const isDarkSurface = variant === "dark";

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        className={`absolute inset-0 h-full w-full ${
          isDarkSurface ? "opacity-[0.11] mix-blend-screen" : "opacity-[0.25] mix-blend-multiply"
        }`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id={id}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.58"
            numOctaves="4"
            seed="11"
            stitchTiles="stitch"
          />
          <feColorMatrix
            type="matrix"
            values={
              isDarkSurface
                ? "0 0 0 0 0.78  0 0 0 0 0.84  0 0 0 0 0.76  0 0 0 0.34 0"
                : "0 0 0 0 0.78  0 0 0 0 0.76  0 0 0 0 0.69  0 0 0 0.60 0"
            }
          />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
    </div>
  );
}
