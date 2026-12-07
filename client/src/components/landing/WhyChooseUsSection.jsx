/* global ResizeObserver */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles, Video } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { mediaUrl } from "../../lib/api.js";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";

/**
 * Editable Why Choose Us service card slots.
 * Replace each `image` value with an imported asset, public path, or CMS media path when ready.
 */
export const WHY_CHOOSE_US_CARDS = [
  {
    id: "video-editing",
    pillLabel: "Video Editing",
    heading: "Cinematic video editing",
    description:
      "Professional storytelling and smooth transitions for reels, promotional videos and long-form content.",
    image: "",
    imageAlt: "Video Editing showcase",
    imagePosition: "object-center"
  },
  {
    id: "photo-editing",
    pillLabel: "Photo Editing",
    heading: "Professional photo enhancement",
    description:
      "Retouching, colour correction and detailed finishing for portrait, wedding and commercial photography.",
    image: "",
    imageAlt: "Photo Editing showcase",
    imagePosition: "object-center"
  },
  {
    id: "post-production",
    pillLabel: "Post-Production",
    heading: "Complete post-production solutions",
    description:
      "Colour grading, sound design and final polish with professional finishing for every project.",
    image: "",
    imageAlt: "Post-Production showcase",
    imagePosition: "object-center"
  },
  {
    id: "creative-brand-content",
    pillLabel: "Creative & Brand Content",
    heading: "Creative content for brands and businesses",
    description:
      "Visual storytelling and brand-focused editing crafted for consistent, engaging and high-quality content.",
    image: "",
    imageAlt: "Creative & Brand Content showcase",
    imagePosition: "object-center"
  }
];

function ServicePillIcon({ id }) {
  const iconStyle = { width: "16px", height: "16px", flexShrink: 0 };

  if (id === "video-editing") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#141714"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
        <rect x="2" y="6" width="14" height="12" rx="2" />
      </svg>
    );
  }

  if (id === "photo-editing") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#141714"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="2.5" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
    );
  }

  if (id === "post-production") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#141714"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
        <path d="m2 12 8.96 4.08a2 2 0 0 0 1.66 0L22 12" />
        <path d="m2 17 8.96 4.08a2 2 0 0 0 1.66 0L22 17" />
      </svg>
    );
  }

  return (
    <Sparkles
      style={iconStyle}
      className="text-[#141714]"
      strokeWidth={2}
      aria-hidden="true"
    />
  );
}

function NeutralImageSlot({ card }) {
  const slotIdx = WHY_CHOOSE_US_CARDS.findIndex((c) => c.id === card.id) + 1;

  return (
    <div
      data-testid={`placeholder-slot-${card.id}`}
      className="relative h-full w-full select-none"
      style={{
        background:
          "linear-gradient(160deg, #ECE8DE 0%, #DFD9CA 54%, #CFC8B8 100%)"
      }}
    >
      {/* Safe-area centered architectural viewfinder slot positioned clearly above the bottom text overlay */}
      <div className="flex h-[calc(100%-108px)] w-full items-center justify-center px-4 pt-5 sm:h-[calc(100%-116px)] sm:pt-6">
        <div
          aria-hidden="true"
          className="flex h-[88px] w-[132px] sm:h-[106px] sm:w-[164px] flex-col items-center justify-center rounded-xl border border-dashed border-[#263D2D]/22 bg-[#F7F4EC]/42"
        >
          <div className="opacity-50">
            <ServicePillIcon id={card.id} />
          </div>
          <span className="mt-1.5 font-sans text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#263D2D]/60">
            {`Visual Slot 0${slotIdx}`}
          </span>
        </div>
      </div>
    </div>
  );
}

function computeCarouselGeometry(width) {
  if (width >= 1200) {
    return {
      mode: "desktop",
      cardW: 292,
      cardH: 332,
      offset: 266,
      // Keep 4-card deck centered around screen midline while highlighted card stands prominent
      trackShiftX: -133,
      tiltMap: { "-1": -3.8, "0": 0, "1": 2.4, "2": 5.2 },
      stageH: 400
    };
  }
  if (width >= 960) {
    return {
      mode: "laptop",
      cardW: 254,
      cardH: 294,
      offset: 230,
      trackShiftX: -115,
      tiltMap: { "-1": -3.6, "0": 0, "1": 2.2, "2": 4.8 },
      stageH: 360
    };
  }
  if (width >= 720) {
    return {
      mode: "tablet",
      cardW: 236,
      cardH: 274,
      offset: 210,
      trackShiftX: 0,
      tiltMap: { "-1": -3.2, "0": 0, "1": 3.2, "2": 5.0 },
      stageH: 340
    };
  }
  return {
    mode: "mobile",
    cardW: 248,
    cardH: 288,
    offset: 228,
    trackShiftX: 0,
    tiltMap: { "-1": -2.6, "0": 0, "1": 2.6, "2": 4.2 },
    stageH: 348
  };
}

export default function WhyChooseUsSection({ cards = WHY_CHOOSE_US_CARDS }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const pointerStartX = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const items = Array.isArray(cards) && cards.length === 4 ? cards : WHY_CHOOSE_US_CARDS;

  // Start with Photo Editing active so Left (-1: Video), Active (0: Photo), Right (+1: Post-Prod), Far (+2: Creative)
  const [activeIdx, setActiveIdx] = useState(1);
  const [navDir, setNavDir] = useState(1);
  const [geo, setGeo] = useState(() => {
    const initialW = typeof window !== "undefined" ? window.innerWidth : 1280;
    return computeCarouselGeometry(initialW);
  });

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;

    const update = () => {
      const vw = typeof window !== "undefined" ? window.innerWidth : el.clientWidth;
      setGeo(computeCarouselGeometry(vw));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const handleNext = () => {
    setNavDir(1);
    setActiveIdx((prev) => (prev + 1) % items.length);
  };

  const handlePrev = () => {
    setNavDir(-1);
    setActiveIdx((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleSelectCard = (idx, slot) => {
    if (slot === 0) return;
    setNavDir(slot > 0 ? 1 : -1);
    setActiveIdx(idx);
  };

  const handlePointerDown = (e) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (dx <= -42) {
      handleNext();
    } else if (dx >= 42) {
      handlePrev();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    }
  };

  // Position prev/next arrows flush with the leftmost and rightmost card borders across desktop, laptop, tablet, and mobile
  const arrowInsetStyle =
    geo.mode === "desktop" || geo.mode === "laptop"
      ? {
          left: `calc(50% + ${geo.trackShiftX - geo.offset - Math.round(geo.cardW * 0.5) - 10}px)`,
          right: `calc(50% - ${geo.trackShiftX + geo.offset * 2 + Math.round(geo.cardW * 0.5) - 6}px)`
        }
      : geo.mode === "tablet"
        ? {
            left: `calc(50% - ${geo.offset + Math.round(geo.cardW * 0.5) - 6}px)`,
            right: `calc(50% - ${geo.offset + Math.round(geo.cardW * 0.5) - 6}px)`
          }
        : {
            left: "max(8px, calc(50% - 144px))",
            right: "max(8px, calc(50% - 144px))"
          };

  return (
    <section
      ref={sectionRef}
      id="why-choose-us"
      aria-label="Why Choose Us — Built for brands, creators and businesses who want to stand out"
      className="relative z-10 overflow-x-clip bg-[#F7F4EC] pt-14 sm:pt-18 lg:pt-20 pb-16 sm:pb-20 lg:pb-24 select-none scroll-mt-16"
    >
      <ConnectedSectionBackground
        variant="why-choose-us"
        targetRef={sectionRef}
        grainId="why-choose-us-plaster-grain"
      />

      <div className="relative z-10 max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Floating Pill + Balanced Editorial Headline */}
        <div className="max-w-[900px] mx-auto text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 sm:px-5 sm:py-2 border border-[#E5E7E0] shadow-[0_6px_18px_rgba(24,32,26,0.08)]">
            <Video
              style={{ width: "15px", height: "15px", flexShrink: 0 }}
              className="fill-[#141714] text-[#141714]"
              aria-hidden="true"
            />
            <span className="font-sans text-[12px] sm:text-[13.5px] font-semibold tracking-[-0.01em] text-[#141714]">
              Why Choose Us
            </span>
          </div>

          <h2 className="mt-4 sm:mt-5 font-sans text-[1.68rem] sm:text-[2.35rem] lg:text-[2.95rem] font-bold tracking-[-0.03em] leading-[1.1] text-[#111512]">
            Built for brands, creators and{" "}
            <br className="hidden md:inline" />
            businesses who want to stand out.
          </h2>
        </div>

        {/* Continuous 4-Card Tilted Overlapping Carousel */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Our Editing Services"
          data-active-service={items[activeIdx].id}
          style={{ height: `${geo.stageH + 26}px` }}
          className="relative mt-7 sm:mt-10 lg:mt-11 w-full flex items-center justify-center touch-pan-y focus:outline-none"
        >
          {items.map((card, idx) => {
            const rawDiff = (idx - activeIdx + items.length) % items.length;
            // Slots: -1 (Left), 0 (Center Prominent), +1 (Right), +2 (Outer Right)
            const slot = rawDiff === 3 ? -1 : rawDiff;
            const isCenter = slot === 0;
            const isFarBack = slot === 2;
            const rotate = geo.tiltMap[String(slot)] ?? 0;
            const x =
              geo.mode === "tablet" && isFarBack
                ? geo.offset + 28
                : geo.trackShiftX + slot * geo.offset;
            const y = isCenter ? -6 : isFarBack ? 14 : 7;
            const scale = isCenter ? 1.04 : isFarBack ? 0.91 : 0.96;

            // Assign layering so wrapping back card glides beneath adjacent front cards smoothly
            let zIndex = 24;
            if (isCenter) {
              zIndex = 36;
            } else if (isFarBack) {
              zIndex = navDir > 0 ? 10 : 14;
            } else if (slot === -1) {
              zIndex = navDir < 0 ? 12 : 25;
            } else {
              zIndex = 25;
            }

            const hasImage = Boolean(card.image && String(card.image).trim());

            return (
              <motion.article
                key={card.id}
                data-testid={`service-card-${card.id}`}
                data-slot={slot}
                onClick={() => handleSelectCard(idx, slot)}
                initial={false}
                animate={{ x, y, rotate, scale }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.01 }
                    : { type: "spring", stiffness: 255, damping: 28, mass: 0.92 }
                }
                style={{
                  width: `${geo.cardW}px`,
                  height: `${geo.cardH}px`,
                  left: "50%",
                  top: "50%",
                  marginLeft: `${-geo.cardW / 2}px`,
                  marginTop: `${-geo.cardH / 2 + 8}px`,
                  zIndex
                }}
                className={`absolute origin-center select-none ${
                  isCenter ? "cursor-default" : "cursor-pointer"
                }`}
              >
                {/* Floating White Service Pill Positioned Above Top Border */}
                <div className="pointer-events-none absolute -top-[18px] left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white px-3.5 py-1.5 sm:px-4 sm:py-1.5 border border-[#E5E7E0] shadow-[0_8px_20px_rgba(17,24,18,0.12)] whitespace-nowrap">
                  <ServicePillIcon id={card.id} />
                  <span className="font-sans text-[11.5px] sm:text-[13.5px] font-bold tracking-[-0.015em] text-[#141714]">
                    {card.pillLabel}
                  </span>
                </div>

                {/* Rounded Visual Container with Crisp Border & Soft Shadow */}
                <div
                  className={`relative h-full w-full overflow-hidden rounded-[22px] sm:rounded-[26px] border-[3px] border-white/95 bg-[#D5D0C5] ring-1 ring-[#1D2B1F]/10 transition-shadow duration-300 ${
                    isCenter
                      ? "shadow-[0_24px_50px_-12px_rgba(17,24,18,0.24)]"
                      : "shadow-[0_18px_38px_-10px_rgba(17,24,18,0.16)]"
                  }`}
                >
                  {hasImage ? (
                    <img
                      src={mediaUrl(card.image)}
                      alt={card.imageAlt || card.pillLabel}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className={`h-full w-full object-cover ${card.imagePosition || "object-center"} select-none`}
                    />
                  ) : (
                    <NeutralImageSlot card={card} />
                  )}

                  {/* Bottom Dark Gradient Overlay Scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black/80 via-black/40 to-transparent"
                  />

                  {/* Dark Semi-Transparent Glass Overlay Card Containing Independent Heading & Description */}
                  <div
                    style={{ backgroundColor: "rgba(20, 24, 21, 0.84)" }}
                    className="absolute inset-x-2.5 bottom-2.5 rounded-[14px] sm:rounded-[16px] backdrop-blur-[10px] border border-white/15 px-3 py-2.5 sm:px-3.5 sm:py-3 text-center"
                  >
                    <h3 className="font-sans text-[12.5px] sm:text-[13.5px] font-semibold leading-[1.2] tracking-[-0.01em] text-white">
                      {card.heading}
                    </h3>
                    <p className="mt-1 font-sans text-[10.5px] sm:text-[11.5px] font-normal leading-[1.35] text-white/90">
                      {card.description}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}

          {/* Previous Arrow Control */}
          <button
            type="button"
            onClick={handlePrev}
            data-testid="why-choose-prev"
            aria-label="Previous service card"
            style={{ left: arrowInsetStyle.left }}
            className="absolute top-1/2 -translate-y-1/2 z-40 flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/95 hover:bg-white text-[#141714] border border-[#E2E5DD] shadow-[0_8px_22px_rgba(17,24,18,0.18)] cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D]"
          >
            <ChevronLeft
              style={{ width: "18px", height: "18px", flexShrink: 0 }}
              strokeWidth={2.4}
              aria-hidden="true"
            />
          </button>

          {/* Primary Orange Next Arrow Control */}
          <button
            type="button"
            onClick={handleNext}
            data-testid="why-choose-next"
            aria-label="Next service card"
            style={{ right: arrowInsetStyle.right }}
            className="absolute top-1/2 -translate-y-1/2 z-40 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-[#F28C1B] hover:bg-[#E07C10] text-white border-2 border-white/90 shadow-[0_10px_24px_rgba(242,140,27,0.42)] cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C1B] focus-visible:ring-offset-2"
          >
            <ChevronRight
              style={{ width: "20px", height: "20px", flexShrink: 0 }}
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
