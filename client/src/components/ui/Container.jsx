const CONTAINER_WIDTHS = {
  default: "max-w-[1280px]",
  wide: "max-w-[1280px]",
  medium: "max-w-4xl",
  reading: "max-w-3xl",
  compact: "max-w-2xl",
  narrow: "max-w-xl"
};

export const PAGE_GUTTER_CLASS = "px-4 sm:px-6 lg:px-10";
export const SECTION_PAD_CLASS = "py-16 sm:py-20 lg:py-24 scroll-mt-16 sm:scroll-mt-[72px]";
export const STICKY_STAGE_PAD_CLASS = "pt-20 pb-8 sm:pt-24 sm:pb-10";
export const PAGE_TOP_OFFSET_CLASS = "pt-24 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-24";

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
