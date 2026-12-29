import lightGrain from "../../assets/plaster-grain-light.webp";
import darkGrain from "../../assets/plaster-grain-dark.webp";

// Pre-rendered deterministic tiles avoid canvas generation during first paint.
export default function EditorialPaperGrain({ id = "editorial-gallery-grain", variant = "light" }) {
  return (
    <div
      data-grain-id={id}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
      style={{
        backgroundImage: `url(${variant === "dark" ? darkGrain : lightGrain})`,
        backgroundRepeat: "repeat",
        backgroundSize: "256px 256px"
      }}
    />
  );
}
