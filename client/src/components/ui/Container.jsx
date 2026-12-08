const CONTAINER_WIDTHS = {
  default: "max-w-[1280px]",
  wide: "max-w-[1280px]",
  medium: "max-w-4xl",
  reading: "max-w-3xl",
  compact: "max-w-2xl",
  narrow: "max-w-xl"
};

export const PAGE_GUTTER_CLASS = "px-4 sm:px-6 lg:px-10";
export const SECTION_PAD_CLASS = "py-10 sm:py-12 lg:py-14 scroll-mt-16 sm:scroll-mt-[72px]";
export const STICKY_STAGE_PAD_CLASS = "py-10 sm:py-12 lg:py-12";
export const PAGE_TOP_OFFSET_CLASS = "pt-20 sm:pt-24 lg:pt-28 pb-12 sm:pb-14 lg:pb-16";

export default function Container({
  children,
  className = "",
  as: Component = "div",
  size = "default"
}) {
  const widthClass = CONTAINER_WIDTHS[size] || CONTAINER_WIDTHS.default;
  return (
    <Component className={`mx-auto w-full ${widthClass} ${PAGE_GUTTER_CLASS} ${className}`}>
      {children}
    </Component>
  );
}
