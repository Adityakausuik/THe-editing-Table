import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform
} from "framer-motion";
import { X } from "lucide-react";
import Container from "../ui/Container.jsx";
import EditorialPaperGrain from "../ui/EditorialPaperGrain.jsx";
import {
  EDITORIAL_CARD_FRAME_CLASS,
  EDITORIAL_PERSPECTIVE,
  EDITORIAL_PROGRESS_STOPS,
  EDITORIAL_SPRING,
  buildInitialHorizontalRow,
  computeEditorialOrbitSamples,
  getResponsiveCardSize
} from "../../lib/editorial3DMotion.js";

// Existing studio colour-grading & portfolio photography assets (unfiltered natural grades)
import champagnePeachPhoto from "../../assets/colour-showcase/colour-grade-champagne-peach.jpg";
import royalCeremonyPhoto from "../../assets/colour-showcase/colour-grade-royal-ceremony.jpg";
import meadowCouplePhoto from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import bridesmaidsCandidPhoto from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import goldCelebrationPhoto from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import veilStudyPhoto from "../../assets/global-showcase/photo-1-veil.jpg";
import bridalPartyPhoto from "../../assets/global-showcase/photo-2-bridal-party.jpg";
import royalColorGradePhoto from "../../assets/editorial-3d/09-royal-color-grade.webp";

/**
 * Curated 8-frame Signature Colour Grading showcase using the studio's actual
 * colour-graded photographs at their exact natural pixel ratios and true colours.
 */
const COLOUR_SHOWCASE_FRAMES = [
  {
    id: "meadow-pastel",
    index: "01",
    src: meadowCouplePhoto,
    width: 682,
    height: 1024,
    title: "Outdoor Pastel & Ivory Balance",
    subtitle: "Natural Daylight Highlight Roll-Off",
    alt: "Bride and groom in wildflower meadow with preserved sky and gown highlights",
    palette: [
      { name: "Meadow Sage", hex: "#7E8B63" },
      { name: "Ivory Lace", hex: "#EAE7E0" },
      { name: "Wheat Ochre", hex: "#A88F59" },
      { name: "Cloud Mist", hex: "#D6D8DC" }
    ],
    editorialNote:
      "Balanced open-sky latitude and soft overcast skin luminance while separating delicate ivory beading against muted meadow greens.",
    colorScience:
      "Soft highlight roll-off curve preserving fine veil texture in daylight without introducing artificial cyan or magenta sky shifts."
  },
  {
    id: "bridesmaids-candid",
    index: "02",
    src: bridesmaidsCandidPhoto,
    width: 682,
    height: 1024,
    title: "Crimson & Candlelight Separation",
    subtitle: "Mixed Tungsten Skin Precision",
    alt: "Warm indoor bridal ceremony reaction preserving natural skin and gold embroidery",
    palette: [
      { name: "Royal Vermilion", hex: "#C82332" },
      { name: "Champagne Zari", hex: "#D9C39A" },
      { name: "Warm Amber", hex: "#B7835E" },
      { name: "Deep Espresso", hex: "#2A1F1D" }
    ],
    editorialNote:
      "Calibrated complex interior tungsten lighting so saturated bridal crimson and warm complexions remain vibrant yet true to life.",
    colorScience:
      "Localized hue-vs-saturation control protecting delicate skin undertones from crimson spill and ambient hall cast."
  },
  {
    id: "champagne-peach",
    index: "03",
    src: champagnePeachPhoto,
    width: 682,
    height: 1024,
    title: "Heritage Bridal Reception",
    subtitle: "Soft Pastel Champagne & Pearl Tones",
    alt: "Heritage Bridal Reception color grading showcase",
    palette: [
      { name: "Pastel Peach", hex: "#E8BEAC" },
      { name: "Silver Pearl", hex: "#D8D2C6" },
      { name: "Champagne Silk", hex: "#F4EAE2" },
      { name: "Muted Shadow", hex: "#2C2B29" }
    ],
    editorialNote:
      "A delicate, high-key celebration captured with luminous champagne hues. Our color timing unified contrasting blush and peach bridesmaid ensembles against intricate silver bridal zardozi work. By preserving organic highlight roll-off and silky skin tones, the final grade captures the radiant, airy emotion of the celebration.",
    colorScience:
      "High-key luxury bridal grading balancing multi-subject pastel silk attire, ambient white drapery highlight recovery, fine silver embroidery sparkle, and authentic luminous skin tones."
  },
  {
    id: "gold-celebration",
    index: "04",
    src: goldCelebrationPhoto,
    width: 682,
    height: 1024,
    title: "Burnished Gold & Silk Specular",
    subtitle: "Metallic Texture & Warm Contrast",
    alt: "Golden embroidered silk celebration portrait with natural complexion highlights",
    palette: [
      { name: "Burnished Gold", hex: "#C69850" },
      { name: "Teal Satin", hex: "#385869" },
      { name: "Sandstone Cream", hex: "#E6D9C7" },
      { name: "Velvet Onyx", hex: "#231D1A" }
    ],
    editorialNote:
      "Preserved metallic brocade sheen alongside cool slate-blue accents, anchoring natural skin radiance across indoor celebration lights.",
    colorScience:
      "Split-tone highlight shaping holding intricate gold weave detail while keeping neutral ivory walls clean."
  },
  {
    id: "royal-color-grade",
    index: "05",
    src: royalColorGradePhoto,
    width: 682,
    height: 1024,
    title: "Sage, Marigold & Blush Film Curve",
    subtitle: "Multi-Hue Wardrobe Harmony",
    alt: "Full-color royal wedding bridal family portrait with sage green and marigold backdrop",
    palette: [
      { name: "Pistachio Sage", hex: "#B5BE97" },
      { name: "Marigold Ochre", hex: "#CF7539" },
      { name: "Forest Emerald", hex: "#3D4C3E" },
      { name: "Blush Coral", hex: "#D5897E" }
    ],
    editorialNote:
      "Filmic color calibration letting sage kurta tones, emerald embroidery, blush bridal silk, and vibrant floral arches sit in effortless harmony.",
    colorScience:
      "Custom 3D LUT print curve balancing high-chroma background florals so multi-generational skin tones remain balanced and natural."
  },
  {
    id: "bridal-party",
    index: "06",
    src: bridalPartyPhoto,
    width: 682,
    height: 1024,
    title: "Silver Zardozi & Peach Silk",
    subtitle: "High-Key Luminous Editorial Grade",
    alt: "Candid laughter surrounded by peach bridal silk and white floral stage lighting",
    palette: [
      { name: "Peach Silk", hex: "#E2AA91" },
      { name: "Ice Drapery", hex: "#DDE1EB" },
      { name: "Sage Floral", hex: "#8FA06D" },
      { name: "Cocoa Shadow", hex: "#282220" }
    ],
    editorialNote:
      "Refined balance between cool silk stage drapery and warm foreground blush sarees without sacrificing shadow depth.",
    colorScience:
      "White-point neutral alignment preserving cool sheen in background chiffon while maintaining rich skin contrast."
  },
  {
    id: "veil-study",
    index: "07",
    src: veilStudyPhoto,
    width: 682,
    height: 1024,
    title: "Filmic Halation & Atmospheric Mist",
    subtitle: "Soft-Focus Depth & Sky Tonal Transition",
    alt: "Impressionistic couple silhouette through wedding veil against overcast lakeside marsh",
    palette: [
      { name: "Dove Sky", hex: "#C8C8C8" },
      { name: "Golden Marsh", hex: "#CDB38B" },
      { name: "Moss Reed", hex: "#4D5540" },
      { name: "Espresso Silhouette", hex: "#2D231C" }
    ],
    editorialNote:
      "Delicate atmospheric contrast curve elevating shallow-depth veil bloom and golden shoreline reflections.",
    colorScience:
      "Gentle toe-lift and highlight compression preserving painterly cloud texture and optical halation."
  },
  {
    id: "royal-ceremony",
    index: "08",
    src: royalCeremonyPhoto,
    width: 1024,
    height: 683,
    title: "Traditional Royal Ceremony",
    subtitle: "Regal Warmth & Multi-Tone Archway",
    alt: "Traditional Royal Ceremony color grading showcase",
    palette: [
      { name: "Ceremonial Red", hex: "#B22222" },
      { name: "Pistachio Sage", hex: "#8FA876" },
      { name: "Terracotta Arch", hex: "#C59B73" },
      { name: "Ivory Gold", hex: "#E4C582" }
    ],
    editorialNote:
      "An intricate ceremony under an earthen terracotta archway celebrating generational family traditions. Our color grading engineered distinct chromatic separation between rich bridal crimson, pistachio green, and golden silk, while maintaining authentic warmth across varying complexions in ambient room illumination.",
    colorScience:
      "Complex multi-palette calibration balancing contrasting bridal red, pistachio sage, and sandy architectural arches under warm ceremony lighting with cinematic color separation."
  }
];

const TOTAL_FRAMES = COLOUR_SHOWCASE_FRAMES.length;
const ORBIT_START = 0.13;
const ORBIT_END = 0.85;
const ORBIT_SPAN = ORBIT_END - ORBIT_START;

/**
 * Pure GPU-accelerated MotionValue card mirroring The Creators section 1:1.
 * Displays unmodified authentic color-graded photographs with zero artificial filters.
 */
function ColourScrollCard3D({
  frame,
  idx,
  size,
  initPos,
  tier,
  motionProgress,
  shouldReduceMotion,
  onSelect
}) {
  const curves = useMemo(
    () =>
      computeEditorialOrbitSamples({
        idx,
        totalFrames: TOTAL_FRAMES,
        initPos,
        tier,
        shouldReduceMotion,
        orbitStart: ORBIT_START,
        orbitEnd: ORBIT_END,
        focalIdx: TOTAL_FRAMES - 1
      }),
    [idx, initPos, tier, shouldReduceMotion]
  );

  const x = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.xs);
  const y = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.ys);
  const z = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.zs);
  const scale = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.scales);
  const rotateY = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.rotateYs);
  const rotateX = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.rotateXs);
  const rotateZ = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.rotateZs);
  const opacity = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.opacities);
  const zIndex = useTransform(motionProgress, EDITORIAL_PROGRESS_STOPS, curves.zIndexes);

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`Focus or inspect color grade ${frame.index}: ${frame.title}`}
      onClick={() => onSelect(idx)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(idx);
        }
      }}
      style={{
        x,
        y,
        z,
        scale,
        rotateY,
        rotateX,
        rotateZ,
        opacity,
        zIndex,
        width: `${size.width}px`,
        height: `${size.height}px`,
        aspectRatio: `${frame.width} / ${frame.height}`,
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        outline: "1px solid transparent",
        willChange: "transform, opacity"
      }}
      className={`absolute origin-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D] ${EDITORIAL_CARD_FRAME_CLASS}`}
    >
      <img
        src={frame.src}
        alt={frame.alt}
        width={frame.width}
        height={frame.height}
        loading="eager"
        decoding="async"
        draggable={false}
        className="w-full h-full object-cover object-top"
      />
    </motion.div>
  );
}

export default function ColourShowcaseSection() {
  const trackRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [viewportTier, setViewportTier] = useState("desktop");
  const [activeModalIndex, setActiveModalIndex] = useState(null);

  const activeModalItem =
    activeModalIndex !== null ? COLOUR_SHOWCASE_FRAMES[activeModalIndex] : null;

  useEffect(() => {
    const updateTier = () => {
      const w = window.innerWidth;
      const next = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
      setViewportTier((prev) => (prev === next ? prev : next));
    };
    updateTier();
    window.addEventListener("resize", updateTier, { passive: true });
    return () => window.removeEventListener("resize", updateTier);
  }, []);

  // Keyboard navigation inside the full-resolution color grade inspection modal
  useEffect(() => {
    if (activeModalIndex === null) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setActiveModalIndex(null);
      } else if (e.key === "ArrowLeft") {
        setActiveModalIndex((prev) => (prev === 0 ? TOTAL_FRAMES - 1 : prev - 1));
      } else if (e.key === "ArrowRight") {
        setActiveModalIndex((prev) => (prev === TOTAL_FRAMES - 1 ? 0 : prev + 1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeModalIndex]);

  // Independent scroll timeline scoped strictly to #colour-grading-showcase
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"]
  });

  const springProgress = useSpring(scrollYProgress, EDITORIAL_SPRING);
  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  // Parallax drift matching The Creators section
  const bgWordmarkY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [18, -22]);
  const bgWordmarkX = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-14, 14]);

  const cardSizes = useMemo(
    () =>
      COLOUR_SHOWCASE_FRAMES.map((frame) =>
        getResponsiveCardSize(frame.width, frame.height, viewportTier)
      ),
    [viewportTier]
  );

  const initialPositions = useMemo(
    () => buildInitialHorizontalRow(cardSizes, viewportTier),
    [cardSizes, viewportTier]
  );

  // Clicking an off-center print scrolls smoothly to focus it in 3D; clicking a centered print opens full inspection
  const handleSelectFrame = useCallback(
    (idx) => {
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, idx));
      const targetP = ORBIT_START + (clamped / (TOTAL_FRAMES - 1)) * ORBIT_SPAN;
      const currentP = scrollYProgress.get();
      const isClosingFocal = clamped === TOTAL_FRAMES - 1 && currentP >= ORBIT_END - 0.065;

      if (Math.abs(currentP - targetP) <= 0.065 || isClosingFocal) {
        setActiveModalIndex(clamped);
        return;
      }

      const node = trackRef.current;
      if (!node) return;
      const trackTop = window.scrollY + node.getBoundingClientRect().top;
      const travel = Math.max(0, node.offsetHeight - window.innerHeight);
      window.scrollTo({
        top: Math.round(trackTop + targetP * travel),
        behavior: shouldReduceMotion ? "auto" : "smooth"
      });
    },
    [scrollYProgress, shouldReduceMotion]
  );

  return (
    <section
      ref={trackRef}
      id="colour-grading-showcase"
      data-section="colour-grading"
      aria-label="Color Science & Signature Grading"
      className="relative z-10 h-[340vh] sm:h-[360vh] lg:h-[380vh] bg-[#F7F4EC] text-[#263D2D] select-none scroll-mt-16 border-t border-sage-border/50"
    >
      {/* Semantic section heading matching visible monumental backdrop typography */}
      <h2 className="sr-only">COLOR SCIENCE &amp; SIGNATURE GRADING</h2>

      {/* Pinned sticky viewport stage mirroring The Creators 3D showcase */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-center pt-16 pb-6 sm:pt-20 sm:pb-10">
        <EditorialPaperGrain id="colour-showcase-grain" />

        <Container className="relative flex-1 min-h-0 max-w-[1320px] flex items-center justify-center">
          {/* Isolated z-0 monumental backdrop heading matching The Creators font, treatment & parallax */}
          <motion.div
            style={{ x: bgWordmarkX, y: bgWordmarkY }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-8 flex flex-col items-center justify-end overflow-hidden z-0"
          >
            <span className="font-heading text-[1.85rem] sm:text-[3.7rem] md:text-[4.6rem] lg:text-[6.1rem] xl:text-[7.2rem] font-normal uppercase tracking-[-0.03em] leading-[0.88] text-[#1D2B1F]/[0.09] text-center whitespace-nowrap">
              COLOR SCIENCE &amp;
            </span>
            <span className="font-heading text-[1.85rem] sm:text-[3.7rem] md:text-[4.6rem] lg:text-[6.1rem] xl:text-[7.2rem] font-normal uppercase tracking-[-0.03em] leading-[0.88] text-[#1D2B1F]/[0.09] text-center whitespace-nowrap">
              SIGNATURE GRADING
            </span>
          </motion.div>

          {/* True CSS 3D Perspective Stage */}
          <div
            className="relative z-10 w-full h-full flex items-center justify-center overflow-visible"
            style={{ perspective: EDITORIAL_PERSPECTIVE, transformStyle: "preserve-3d" }}
          >
            {COLOUR_SHOWCASE_FRAMES.map((frame, idx) => (
              <ColourScrollCard3D
                key={frame.id}
                frame={frame}
                idx={idx}
                size={cardSizes[idx]}
                initPos={initialPositions[idx]}
                tier={viewportTier}
                motionProgress={motionProgress}
                shouldReduceMotion={Boolean(shouldReduceMotion)}
                onSelect={handleSelectFrame}
              />
            ))}
          </div>
        </Container>
      </div>

      {/* Preserved High-Resolution Color Grade Inspection Lightbox Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeModalItem && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4 sm:p-6 backdrop-blur-md"
                onClick={() => setActiveModalIndex(null)}
                role="dialog"
                aria-modal="true"
                aria-label={`${activeModalItem.title} full color grade`}
              >
                <div
                  className="relative max-w-4xl w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-white/20 bg-[#162118] text-white shadow-2xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto no-scrollbar"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setActiveModalIndex(null)}
                    aria-label="Close color grade viewer"
                    className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>

                  <div className="relative rounded-2xl overflow-hidden bg-black/60 flex items-center justify-center max-h-[60vh]">
                    <img
                      src={activeModalItem.src}
                      alt={`${activeModalItem.title} full color grade inspection`}
                      className="max-h-[60vh] w-auto max-w-full object-contain mx-auto"
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <span className="text-[10px] font-semibold tracking-widest uppercase text-emerald-400">
                          {activeModalItem.subtitle}
                        </span>
                        <h3 className="font-serif text-2xl font-normal text-white">
                          {activeModalItem.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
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
                        <p className="text-white/85">{activeModalItem.colorScience}</p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-3.5 border border-white/10">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300 block mb-1">
                          Editorial Calibration
                        </span>
                        <p className="text-white/85">{activeModalItem.editorialNote}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
