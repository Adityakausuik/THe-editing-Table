/**
 * Subtle architectural paper grain shared across warm editorial 3D showcase sections.
 */
export default function EditorialPaperGrain({ id = "editorial-gallery-grain" }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.20] mix-blend-multiply select-none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.84  0 0 0 0 0.78  0 0 0 0.5 0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}
