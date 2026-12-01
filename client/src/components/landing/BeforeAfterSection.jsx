import { m } from "framer-motion";
import { useId, useRef, useState } from "react";
import { CheckCircle2, SlidersHorizontal } from "lucide-react";
import { mediaUrl } from "../../lib/api.js";
import { useSiteSettings } from "../../lib/useSiteSettings.js";
import Container from "../ui/Container.jsx";
import MonumentalBackdropWordmark from "../ui/MonumentalBackdropWordmark.jsx";
import SectionHeading from "../ui/SectionHeading.jsx";

const DEFAULT_BEFORE_AFTER_IMPROVEMENTS = [
  "Custom Kodak 2383 Film Stock Emulation",
  "Highlight & Shadow Roll-off Recovery",
  "High-Fashion Skin Tone Preservation",
  "4K Master Grain & Sharpness Calibration"
];

const DEFAULT_BEFORE_AFTER_IMAGE =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=85";

const WORDMARK_LINES = ["INTERACTIVE", "COMPARISON"];

export default function BeforeAfterSection() {
  const [position, setPosition] = useState(54);
  const sliderId = useId();
  const sectionRef = useRef(null);
  const { settings } = useSiteSettings();
  const content = settings.publicContent?.beforeAfter || {};
  const cmsImprovements = content.improvements;
  const improvements = Array.isArray(cmsImprovements) && cmsImprovements.length > 0
    ? cmsImprovements
    : DEFAULT_BEFORE_AFTER_IMPROVEMENTS;

  const rawImage = content.image || content.beforeImage || "";
  const beforeImage = rawImage ? mediaUrl(rawImage) : DEFAULT_BEFORE_AFTER_IMAGE;
  const afterImage = content.afterImage ? mediaUrl(content.afterImage) : beforeImage;

  return (
    <section
      ref={sectionRef}
      id="interactive-comparison"
      data-theme="gallery"
      aria-label="Interactive Comparison"
      className="relative overflow-hidden pt-36 pb-16 sm:pt-52 sm:pb-20 md:pt-60 lg:pt-[18rem] lg:pb-24 xl:pt-[20rem]"
    >
      {/* Monumental Scroll-Driven Backdrop Wordmark matching The Creators */}
      <MonumentalBackdropWordmark
        targetRef={sectionRef}
        lines={WORDMARK_LINES}
      />

      <Container className="relative z-10 grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <SectionHeading
            align="left"
            title="Raw Footage vs. Editorial Master Grade"
            text="Drag the interactive slider to experience the dramatic depth, skin-tone precision, and color refinement delivered by our master suites."
          />

          <div className="grid gap-2.5 sm:grid-cols-2 pt-2">
            {improvements.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 py-2.5 border-b border-sage-border/70 text-xs sm:text-[13px] font-medium text-forest"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#487D48] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Before / After Slider Frame */}
        <m.div
          className="relative overflow-hidden rounded-2xl border border-sage-border bg-forest select-none shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-forest select-none">
            {/* RAW BEFORE image */}
            <img
              src={beforeImage}
              alt="Raw unedited wedding footage preview"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_BEFORE_AFTER_IMAGE;
              }}
              className="h-full w-full object-cover filter saturate-[0.35] contrast-[0.85] brightness-[0.95]"
            />

            {/* REFINED AFTER image overlay */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                src={afterImage}
                alt="Master graded editorial wedding preview"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = DEFAULT_BEFORE_AFTER_IMAGE;
                }}
                className="h-full w-full object-cover filter saturate-[1.15] contrast-[1.05] brightness-[1.02]"
              />
            </div>

            {/* Badges */}
            <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 rounded-full border border-sage-light/40 bg-sage-card/90 px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-site backdrop-blur-md shadow-soft z-10">
              Graded Master
            </div>
            <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 rounded-full border border-white/30 bg-forest/80 px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md z-10">
              Raw Neutral
            </div>

            {/* Divider Line & Control Thumb */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-sage-light shadow-[0_0_12px_rgb(72,125,72)] pointer-events-none z-10"
              style={{ left: `${position}%` }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 border-sage-light bg-sage-card text-site shadow-sage">
                <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>

            {/* Range Slider Control Input */}
            <input
              id={sliderId}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 z-20"
              type="range"
              min="0"
              max="100"
              value={position}
              aria-label="Compare raw vs edited master grade"
              onChange={(event) => setPosition(Number(event.target.value))}
            />
          </div>
        </m.div>
      </Container>
    </section>
  );
}
