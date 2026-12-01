import { AnimatePresence, m, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Maximize2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import Container from "../ui/Container.jsx";

// Import exact uploaded showcase images
import champagnePeachPhoto from "../../assets/colour-showcase/colour-grade-champagne-peach.jpg";
import royalCeremonyPhoto from "../../assets/colour-showcase/colour-grade-royal-ceremony.jpg";

const SHOWCASE_ITEMS = [
  {
    id: "champagne-peach",
    title: "Heritage Bridal Reception",
    subtitle: "Soft Pastel Champagne & Pearl Tones",
    cardPosition: "left", // Card on Left, Photo on Right
    cardBg: "#F7F4F0",
    photo: champagnePeachPhoto,
    fullCardImage: champagnePeachPhoto,
    aspectRatio: "aspect-[2/3]",
    palette: [
      { name: "Pastel Peach", hex: "#E8BEAC" },
      { name: "Silver Pearl", hex: "#D8D2C6" },
      { name: "Champagne Silk", hex: "#F4EAE2" },
      { name: "Muted Shadow", hex: "#2C2B29" }
    ],
    editorialNote:
      "A delicate, high-key celebration captured with luminous champagne hues. Our color timing unified contrasting blush and peach bridesmaid ensembles against intricate silver bridal zardozi work. By preserving organic highlight roll-off and silky skin tones, the final grade captures the radiant, airy emotion of the celebration.",
    colorScience:
      "High-key luxury bridal grading balancing multi-subject pastel silk attire, ambient white drapery highlight recovery, fine silver embroidery sparkle, and authentic luminous skin tones.",
    linkText: "View full grade"
  },
  {
    id: "royal-ceremony",
    title: "Traditional Royal Ceremony",
    subtitle: "Regal Warmth & Multi-Tone Archway",
    cardPosition: "right", // Photo on Left, Card on Right
    cardBg: "#FAF4EE",
    photo: royalCeremonyPhoto,
    fullCardImage: royalCeremonyPhoto,
    aspectRatio: "aspect-[3/2]",
    palette: [
      { name: "Ceremonial Red", hex: "#B22222" },
      { name: "Pistachio Sage", hex: "#8FA876" },
      { name: "Terracotta Arch", hex: "#C59B73" },
      { name: "Ivory Gold", hex: "#E4C582" }
    ],
    editorialNote:
      "An intricate ceremony under an earthen terracotta archway celebrating generational family traditions. Our color grading engineered distinct chromatic separation between rich bridal crimson, pistachio green, and golden silk, while maintaining authentic warmth across varying complexions in ambient room illumination.",
    colorScience:
      "Complex multi-palette calibration balancing contrasting bridal red, pistachio sage, and sandy architectural arches under warm ceremony lighting with cinematic color separation.",
    linkText: "View ceremony grade"
  }
];

export default function ColourShowcaseSection() {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeModalItem, setActiveModalItem] = useState(null);

  const activeItem = SHOWCASE_ITEMS[currentIndex];

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"]
  });

  const springProgress = useSpring(scrollYProgress, {
    stiffness: 185,
    damping: 30,
    mass: 0.25,
    restDelta: 0.0005
  });

  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;
  const bgWordmarkY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [22, -22]);
  const bgWordmarkX = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-14, 14]);
  const bgWordmarkOpacity = useTransform(
    motionProgress,
    [0.05, 0.26, 0.78, 0.96],
    shouldReduceMotion ? [1, 1, 1, 1] : [0, 1, 1, 0]
  );
  const bgWordmarkScale = useTransform(
    motionProgress,
    [0.05, 0.26, 0.80, 0.96],
    shouldReduceMotion ? [1, 1, 1, 1] : [0.96, 1, 1, 0.985]
  );

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? SHOWCASE_ITEMS.length - 1 : prev - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev === SHOWCASE_ITEMS.length - 1 ? 0 : prev + 1));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeModalItem) {
        if (e.key === "Escape") setActiveModalItem(null);
        return;
      }
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrev, handleNext, activeModalItem]);

  return (
    <section
      ref={sectionRef}
      id="colour-grading-showcase"
      data-section="colour-grading"
      aria-label="Color Grading & Colour Showcase"
      className="pt-32 pb-20 sm:pt-40 sm:pb-28 lg:pt-44 lg:pb-32 bg-[#FAF8F5] text-[#263D2D] relative overflow-hidden border-b border-sage-border/80"
    >
      {/* Monumental Scroll-Driven Backdrop Wordmark matching The Creators */}
      <m.div
        style={{
          x: bgWordmarkX,
          y: bgWordmarkY,
          opacity: bgWordmarkOpacity,
          scale: bgWordmarkScale
        }}
        className="pointer-events-none absolute inset-x-0 top-14 sm:top-16 lg:top-16 flex flex-col items-center justify-start overflow-hidden z-0 select-none"
      >
        <span className="font-heading text-[1.95rem] sm:text-[3.4rem] md:text-[4.2rem] lg:text-[5.5rem] xl:text-[6.8rem] font-normal uppercase tracking-[-0.03em] leading-[0.86] text-[#1D2B1F]/[0.085] text-center whitespace-nowrap">
          COLOR SCIENCE &amp;
        </span>
        <span className="font-heading text-[1.95rem] sm:text-[3.4rem] md:text-[4.2rem] lg:text-[5.5rem] xl:text-[6.8rem] font-normal uppercase tracking-[-0.03em] leading-[0.86] text-[#1D2B1F]/[0.085] text-center whitespace-nowrap">
          SIGNATURE GRADING
        </span>
      </m.div>

      <Container className="relative z-10 space-y-8 sm:space-y-12">
        {/* Quick Style Filter Pills */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          {SHOWCASE_ITEMS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
              }}
              className={`filter-pill text-xs sm:text-[13px] px-4 py-1.5 transition-all duration-300 cursor-pointer ${
                currentIndex === idx ? "is-active" : ""
              }`}
            >
              <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ backgroundColor: item.palette[0].hex }} />
              {item.title}
            </button>
          ))}
        </div>

        {/* Featured Showcase Stage (Faithfully reproducing the reference layout) */}
        <div className="relative min-h-[440px] sm:min-h-[500px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <m.div
              key={activeItem.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <div
                className={`flex flex-col ${
                  activeItem.cardPosition === "left" ? "lg:flex-row" : "lg:flex-row-reverse"
                } items-center justify-center gap-6 lg:gap-0 max-w-6xl mx-auto relative`}
              >
                {/* Editorial Overlapping Card */}
                <div
                  className={`w-full max-w-xl lg:max-w-none lg:w-[58%] z-20 rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-14 shadow-lg border border-[#F0E6DF] transition-all duration-500 text-center ${
                    activeItem.cardPosition === "left"
                      ? "lg:-mr-16 lg:text-left"
                      : "lg:-ml-16 lg:text-left"
                  }`}
                  style={{ backgroundColor: activeItem.cardBg }}
                >
                  {/* Circular Quote Emblem Badge: ( ” ) */}
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-[#263D2D]/30 flex items-center justify-center mx-auto lg:mx-0 mb-6 bg-white/40">
                    <span className="font-serif text-2xl sm:text-3xl text-[#263D2D] leading-none select-none">
                      &#8221;
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-[#263D2D] tracking-tight mb-2">
                    {activeItem.title}
                  </h3>

                  {/* Subtitle / Tonal Palette Tag */}
                  <p className="text-xs sm:text-[13px] font-sans font-semibold tracking-wider uppercase text-[#78866A] mb-5">
                    {activeItem.subtitle}
                  </p>

                  {/* Editorial Body Text */}
                  <p className="font-sans text-xs sm:text-sm text-[#263D2D]/80 leading-relaxed max-w-xl mx-auto lg:mx-0 mb-6">
                    {activeItem.editorialNote}
                  </p>

                  {/* Color Palette Swatch Strip */}
                  <div className="pt-2 pb-5 border-t border-[#263D2D]/10">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#78866A] block mb-2">
                      Engineered Color Palette
                    </span>
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3">
                      {activeItem.palette.map((swatch) => (
                        <div
                          key={swatch.name}
                          className="flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1 border border-[#263D2D]/10 shadow-2xs"
                          title={`${swatch.name} (${swatch.hex})`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <span className="text-[11px] font-medium text-[#263D2D]/90 whitespace-nowrap">{swatch.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Action Link */}
                  <button
                    type="button"
                    onClick={() => setActiveModalItem(activeItem)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-sans font-medium tracking-wide text-[#263D2D]/70 hover:text-[#263D2D] transition-colors cursor-pointer group"
                  >
                    <span>{activeItem.linkText}</span>
                    <span className="transition-transform duration-300 group-hover:translate-x-1">&gt;</span>
                  </button>
                </div>

                {/* Prominent Photo Showcase */}
                <div
                  className="w-full lg:w-[48%] relative group cursor-pointer z-10"
                  onClick={() => setActiveModalItem(activeItem)}
                  role="button"
                  tabIndex={0}
                  aria-label={`View full ${activeItem.title} color grade`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setActiveModalItem(activeItem);
                  }}
                >
                  <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-xl border border-white/60 bg-white">
                    <img
                      src={activeItem.photo}
                      alt={`${activeItem.title} color grading showcase`}
                      className="w-full h-auto max-h-[500px] lg:max-h-[520px] object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      loading="lazy"
                    />

                    {/* Subtle Overlay Badge on Hover */}
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <div className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-[#263D2D] shadow-lg backdrop-blur-sm">
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Inspect Full Color Grade</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </Container>

      {/* High-Resolution Inspection Lightbox Modal */}
      <AnimatePresence>
        {activeModalItem && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setActiveModalItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeModalItem.title} full color grade`}
          >
            <div
              className="relative max-w-4xl w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-white/20 bg-[#162118] text-white shadow-2xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto no-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setActiveModalItem(null)}
                aria-label="Close color grade viewer"
                className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Full Image Presentation */}
              <div className="relative rounded-2xl overflow-hidden bg-black/60 flex items-center justify-center max-h-[60vh]">
                <img
                  src={activeModalItem.fullCardImage || activeModalItem.photo}
                  alt={`${activeModalItem.title} full color grade inspection`}
                  className="max-h-[60vh] w-auto max-w-full object-contain mx-auto"
                />
              </div>

              {/* Color Science & Palette Breakdown */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <span className="text-[10px] font-semibold tracking-widest uppercase text-emerald-400">
                      Signature Grade Palette
                    </span>
                    <h3 className="font-serif text-2xl font-normal text-white">
                      {activeModalItem.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeModalItem.palette.map((swatch) => (
                      <div
                        key={swatch.name}
                        className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <span className="text-[11px] text-white/90">{swatch.hex}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs text-white/80 leading-relaxed">
                  <div className="rounded-xl bg-white/5 p-3.5 border border-white/10">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300 block mb-1">
                      Color Science Approach
                    </span>
                    <p>{activeModalItem.colorScience}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3.5 border border-white/10">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300 block mb-1">
                      Client Review
                    </span>
                    <p className="italic">&ldquo;{activeModalItem.editorialNote.slice(0, 220)}...&rdquo;</p>
                  </div>
                </div>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
