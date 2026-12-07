/* global ResizeObserver */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Video } from "lucide-react";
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
    pillLabel: "Creative Content",
    heading: "Creative content for brands",
    description:
      "Visual storytelling and brand-focused editing crafted for consistent, engaging content.",
    image: "",
    imageAlt: "Creative Content showcase",
    imagePosition: "object-center"
  }
];

function ServicePillIcon({ id, compact = false }) {
  const dim = compact ? "10px" : "16px";
  const iconStyle = { width: dim, height: dim, flexShrink: 0 };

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

  return null;
}

function NeutralImageSlot({ card, mode = "desktop", compact = false }) {
  const slotIdx = WHY_CHOOSE_US_CARDS.findIndex((c) => c.id === card.id) + 1;
  const hasSlotIcon = card.id !== "creative-brand-content";
  const isTablet = mode === "tablet";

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
      <div
        className={`flex w-full items-center justify-center ${
          compact
            ? "h-[calc(100%-78px)] px-1.5 pt-2.5"
            : isTablet
              ? "h-[calc(100%-128px)] px-3 pt-3"
              : "h-[calc(100%-108px)] px-4 pt-5 sm:h-[calc(100%-116px)] sm:pt-6"
        }`}
      >
        <div
          aria-hidden="true"
          className={`flex flex-col items-center justify-center border border-dashed border-[#263D2D]/22 bg-[#F7F4EC]/42 ${
            compact
              ? "h-[48px] w-[70px] rounded-lg"
              : isTablet
                ? "h-[68px] w-[108px] rounded-xl"
                : "h-[88px] w-[132px] rounded-xl sm:h-[106px] sm:w-[164px]"
          }`}
        >
          {hasSlotIcon && (
            <div className={compact ? "mb-1 opacity-50" : "mb-1.5 opacity-50"}>
              <ServicePillIcon id={card.id} compact={compact} />
            </div>
          )}
          <span
            className={`font-sans font-semibold uppercase text-[#263D2D]/60 ${
              compact
                ? "text-[5.8px] tracking-[0.11em]"
                : isTablet
                  ? "text-[8px] tracking-[0.14em]"
                  : "text-[9.5px] tracking-[0.18em]"
            }`}
          >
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
      isCompact: false,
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
      isCompact: false,
      cardW: 254,
      cardH: 294,
      offset: 230,
      trackShiftX: -115,
      tiltMap: { "-1": -3.6, "0": 0, "1": 2.2, "2": 4.8 },
      stageH: 360
    };
  }
  if (width >= 640) {
    const avail = Math.min(width - 44, 728);
    const cardW = Math.round(avail * 0.27);
    const cardH = Math.round(cardW * 1.28);
    const offset = Math.round((avail - cardW) / 3);
    return {
      mode: "tablet",
      isCompact: false,
      cardW,
      cardH,
      offset,
      trackShiftX: -Math.round(offset * 0.5),
      tiltMap: { "-1": -3.6, "0": 0, "1": 2.4, "2": 4.8 },
      stageH: cardH + 68
    };
  }

  // Proportional mobile scaling so all 4 tilted cards + floating pills stay fully legible side-by-side without horizontal overflow
  const avail = Math.max(296, width - 22);
  const cardW = Math.round(avail * 0.285);
  const cardH = Math.round(cardW * 1.66);
  const offset = Math.round((avail - cardW) / 3);
  return {
    mode: "mobile",
    isCompact: true,
    cardW,
    cardH,
    offset,
    trackShiftX: -Math.round(offset * 0.5),
    tiltMap: { "-1": -3.6, "0": 0, "1": 2.4, "2": 4.8 },
    stageH: cardH + 46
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

  const handleSelectIndex = (idx) => {
    if (idx === activeIdx) return;
    const forwardSteps = (idx - activeIdx + items.length) % items.length;
    const backwardSteps = (activeIdx - idx + items.length) % items.length;
    setNavDir(forwardSteps <= backwardSteps ? 1 : -1);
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

  // Position prev/next arrows flush with the outer left and outer right borders of the 4-card composition across all viewports
  const arrowInsetStyle =
    geo.mode === "mobile"
      ? {
          left: "4px",
          right: "4px"
        }
      : {
          left: `calc(50% + ${geo.trackShiftX - geo.offset - Math.round(geo.cardW * 0.5) - 10}px)`,
          right: `calc(50% - ${geo.trackShiftX + geo.offset * 2 + Math.round(geo.cardW * 0.5) - 6}px)`
        };

  return (
    <section
      ref={sectionRef}
      id="why-choose-us"
      aria-label="Why Choose Us — Built for brands, creators and businesses who want to stand out"
      className="relative z-10 overflow-x-clip bg-[#F7F4EC] pt-14 sm:pt-18 lg:pt-20 pb-14 sm:pb-20 lg:pb-24 select-none scroll-mt-16"
    >
      <ConnectedSectionBackground
        variant="why-choose-us"
        targetRef={sectionRef}
        grainId="why-choose-us-plaster-grain"
      />

      <div className="relative z-10 max-w-[1260px] mx-auto px-2 sm:px-6 lg:px-8">
        {/* Centered Floating Pill + Balanced Editorial Headline */}
        <div className="max-w-[900px] mx-auto px-2 sm:px-0 text-center">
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

        {/* Continuous 4-Card Tilted Overlapping Conveyor Carousel */}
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
          style={{ height: `${geo.stageH + (geo.isCompact ? 16 : 26)}px` }}
          className="relative mt-6 sm:mt-10 lg:mt-11 w-full flex items-center justify-center touch-pan-y focus:outline-none"
        >
          {items.map((card, idx) => {
            const rawDiff = (idx - activeIdx + items.length) % items.length;
            // Slots: -1 (Left), 0 (Center Prominent), +1 (Right), +2 (Outer Right)
            const slot = rawDiff === 3 ? -1 : rawDiff;
            const isCenter = slot === 0;
            const isFarBack = slot === 2;
            const rotate = geo.tiltMap[String(slot)] ?? 0;
            const x = geo.trackShiftX + slot * geo.offset;
            const y = isCenter ? (geo.isCompact ? -8 : -9) : isFarBack ? (geo.isCompact ? 12 : 15) : (geo.isCompact ? 5 : 6);
            const scale = isCenter ? 1.05 : isFarBack ? 0.9 : 0.96;
            const opacity = isCenter ? 1 : isFarBack ? 0.94 : 0.98;

            // Layer depth so cards flow smoothly across the conveyor behind active prominence without flickering
            let zIndex = 24;
            if (isCenter) {
              zIndex = 36;
            } else if (isFarBack) {
              zIndex = navDir > 0 ? 8 : 14;
            } else if (slot === -1) {
              zIndex = navDir < 0 ? 10 : 25;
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
                animate={{ x, y, rotate, scale, opacity }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.01 }
                    : { duration: 0.58, ease: [0.22, 1, 0.36, 1] }
                }
                style={{
                  width: `${geo.cardW}px`,
                  height: `${geo.cardH}px`,
                  left: "50%",
                  top: "50%",
                  marginLeft: `${-geo.cardW / 2}px`,
                  marginTop: `${-geo.cardH / 2 + (geo.isCompact ? 6 : 8)}px`,
                  zIndex
                }}
                className={`absolute origin-center select-none ${
                  isCenter ? "cursor-default" : "cursor-pointer"
                }`}
              >
                {/* Floating White Service Pill Positioned Above Top Border */}
                <div
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 inline-flex items-center rounded-full bg-white border border-[#E5E7E0] whitespace-nowrap ${
                    geo.isCompact
                      ? "-top-[10px] gap-0.5 px-1.5 py-[2px] shadow-[0_4px_10px_rgba(17,24,18,0.12)]"
                      : "-top-[18px] gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-4 sm:py-1.5 shadow-[0_8px_20px_rgba(17,24,18,0.12)]"
                  }`}
                >
                  <ServicePillIcon id={card.id} compact={geo.isCompact} />
                  <span
                    className={`font-sans font-bold tracking-[-0.015em] text-[#141714] ${
                      geo.isCompact ? "text-[6.8px]" : "text-[11.5px] sm:text-[13.5px]"
                    }`}
                  >
                    {card.pillLabel}
                  </span>
                </div>

                {/* Rounded Visual Container with Crisp Border & Soft Shadow */}
                <div
                  className={`relative h-full w-full overflow-hidden bg-[#D5D0C5] ring-1 ring-[#1D2B1F]/10 transition-shadow duration-300 ${
                    geo.isCompact
                      ? "rounded-[13px] border-[2px] border-white/95"
                      : "rounded-[22px] sm:rounded-[26px] border-[3px] border-white/95"
                  } ${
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
                    <NeutralImageSlot card={card} mode={geo.mode} compact={geo.isCompact} />
                  )}

                  {/* Bottom Dark Gradient Overlay Scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black/80 via-black/40 to-transparent"
                  />

                  {/* Dark Semi-Transparent Glass Overlay Card Containing Independent Heading & Description */}
                  <div
                    style={{ backgroundColor: "rgba(20, 24, 21, 0.84)" }}
                    className={`absolute backdrop-blur-[10px] border border-white/15 text-center ${
                      geo.isCompact
                        ? "inset-x-1 bottom-1 rounded-[8px] px-1.5 py-1.5"
                        : "inset-x-2.5 bottom-2.5 rounded-[14px] sm:rounded-[16px] px-3 py-2.5 sm:px-3.5 sm:py-3"
                    }`}
                  >
                    <h3
                      className={`font-sans font-semibold tracking-[-0.01em] text-white ${
                        geo.isCompact
                          ? "text-[7.2px] leading-[1.12]"
                          : "text-[12.5px] sm:text-[13.5px] leading-[1.2]"
                      }`}
                    >
                      {card.heading}
                    </h3>
                    <p
                      className={`font-sans font-normal text-white/90 ${
                        geo.isCompact
                          ? "mt-0.5 text-[5.7px] leading-[1.2]"
                          : "mt-1 text-[10.5px] sm:text-[11.5px] leading-[1.35]"
                      }`}
                    >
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
            className={`absolute top-1/2 -translate-y-1/2 z-40 flex items-center justify-center rounded-full bg-white/95 hover:bg-white text-[#141714] border border-[#E2E5DD] shadow-[0_8px_22px_rgba(17,24,18,0.18)] cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D] ${
              geo.isCompact ? "h-7 w-7" : "h-9 w-9 sm:h-11 sm:w-11"
            }`}
          >
            <ChevronLeft
              style={{
                width: geo.isCompact ? "14px" : "18px",
                height: geo.isCompact ? "14px" : "18px",
                flexShrink: 0
              }}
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
            className={`absolute top-1/2 -translate-y-1/2 z-40 flex items-center justify-center rounded-full bg-[#F28C1B] hover:bg-[#E07C10] text-white border-2 border-white/90 shadow-[0_10px_24px_rgba(242,140,27,0.42)] cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C1B] focus-visible:ring-offset-2 ${
              geo.isCompact ? "h-8 w-8" : "h-10 w-10 sm:h-12 sm:w-12"
            }`}
          >
            <ChevronRight
              style={{
                width: geo.isCompact ? "16px" : "20px",
                height: geo.isCompact ? "16px" : "20px",
                flexShrink: 0
              }}
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Pagination Indicators Synchronized Across Desktop & Mobile */}
        <div
          data-testid="why-choose-pagination"
          role="tablist"
          aria-label="Service cards pagination"
          className="mt-3 sm:mt-4 flex items-center justify-center gap-2"
        >
          {items.map((card, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={`dot-${card.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View ${card.pillLabel}`}
                data-testid={`why-choose-dot-${card.id}`}
                onClick={() => handleSelectIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263D2D] ${
                  isActive
                    ? "w-6 bg-[#263D2D]"
                    : "w-2 bg-[#263D2D]/25 hover:bg-[#263D2D]/45"
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
