/* global ResizeObserver */
import { useEffect, useRef, useState } from "react";
import { Video } from "lucide-react";
import { m, useReducedMotion } from "framer-motion";
import { mediaUrl } from "../../lib/api.js";
import videoEditingImg from "../../assets/why-choose-us/01-video-editing.jpg";
import photoEditingImg from "../../assets/why-choose-us/02-photo-editing.jpg";
import postProductionImg from "../../assets/why-choose-us/03-post-production.jpg";
import creativeContentImg from "../../assets/why-choose-us/04-creative-content.jpg";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import Container, { SECTION_PAD_CLASS } from "../ui/Container.jsx";

/**
 * Editable Why Choose Us service card slots.
 * Each card maps to its corresponding bespoke studio photograph.
 */
export const WHY_CHOOSE_US_CARDS = [
  {
    id: "video-editing",
    pillLabel: "Video Editing",
    heading: "Cinematic video editing",
    description:
      "Professional storytelling and smooth transitions for reels, promotional videos and long-form content.",
    image: videoEditingImg,
    imageAlt: "Video editor working on a multi-track timeline and colour wheels at a studio workstation",
    imagePosition: "object-center"
  },
  {
    id: "photo-editing",
    pillLabel: "Photo Editing",
    heading: "Professional photo enhancement",
    description:
      "Retouching, colour correction and detailed finishing for portrait, wedding and commercial photography.",
    image: photoEditingImg,
    imageAlt: "Photo editor retouching a portrait with a stylus tablet and calibrated monitor",
    imagePosition: "object-[56%_center]"
  },
  {
    id: "post-production",
    pillLabel: "Post-Production",
    heading: "Complete post-production solutions",
    description:
      "Colour grading, sound design and final polish with professional finishing for every project.",
    image: postProductionImg,
    imageAlt: "Creative team reviewing captured portraits together on camera in the studio",
    imagePosition: "object-center"
  },
  {
    id: "creative-brand-content",
    pillLabel: "Creative Content",
    heading: "Creative content for brands",
    description:
      "Visual storytelling and brand-focused editing crafted for consistent, engaging content.",
    image: creativeContentImg,
    imageAlt: "Creative workspace with photographer reviewing printed shots alongside laptop and colour swatches",
    imagePosition: "object-center"
  }
];

function ServicePillIcon({ id, compact = false }) {
  const dim = compact ? "13px" : "16px";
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

function computeCarouselGeometry(viewportW, stageW = viewportW) {
  if (viewportW >= 1260 && stageW >= 1120) {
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
  if (viewportW >= 1024) {
    const avail = Math.min(Math.max(760, stageW - 36), 920);
    const cardW = Math.round(avail * 0.258);
    const cardH = Math.round(cardW * 1.16);
    const offset = Math.round((avail - cardW) / 3);
    return {
      mode: "laptop",
      isCompact: false,
      cardW,
      cardH,
      offset,
      trackShiftX: -Math.round(offset * 0.5),
      tiltMap: { "-1": -3.6, "0": 0, "1": 2.2, "2": 4.8 },
      stageH: cardH + 64
    };
  }
  if (viewportW >= 640) {
    const avail = Math.min(Math.max(540, stageW - 24), 728);
    const cardW = Math.round(avail * 0.268);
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

  // Prominent overlapping mobile tilted 4-card deck using full container width safely
  const avail = Math.max(296, stageW - 8);
  const cardW = Math.round(Math.min(238, avail * 0.62));
  const cardH = Math.round(cardW * 1.24);
  const offset = Math.round(Math.min(68, Math.max(46, (avail - cardW) * 0.40)));
  return {
    mode: "mobile",
    isCompact: true,
    cardW,
    cardH,
    offset,
    trackShiftX: -Math.round(offset * 0.45),
    tiltMap: { "-1": -6.5, "0": 0, "1": 4.2, "2": 7.5 },
    stageH: cardH + 54
  };
}

export default function WhyChooseUsSection({ cards = WHY_CHOOSE_US_CARDS }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const pointerStartPos = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const items = Array.isArray(cards) && cards.length === 4 ? cards : WHY_CHOOSE_US_CARDS;

  // Start with Photo Editing active so Left (-1: Video), Active (0: Photo), Right (+1: Post-Prod), Far (+2: Creative)
  const [activeIdx, setActiveIdx] = useState(1);
  const [navDir, setNavDir] = useState(1);
  const [geo, setGeo] = useState(() => {
    const initialW = typeof window !== "undefined" ? window.innerWidth : 1280;
    const initialStage =
      initialW < 640
        ? initialW - 32
        : initialW < 1024
          ? initialW - 48
          : Math.min(initialW, 1280) - 80;
    return computeCarouselGeometry(initialW, initialStage);
  });

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;

    const update = () => {
      const vw = typeof window !== "undefined" ? window.innerWidth : el.clientWidth;
      const sw = el.clientWidth || vw;
      setGeo(computeCarouselGeometry(vw, sw));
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
    pointerStartPos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    if (!pointerStartPos.current) return;
    const dx = e.clientX - pointerStartPos.current.x;
    const dy = e.clientY - pointerStartPos.current.y;
    pointerStartPos.current = null;
    if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.15) return;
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

  return (
    <section
      ref={sectionRef}
      id="why-choose-us"
      aria-label="Why Choose Us — Built for brands, creators and businesses who want to stand out"
      className={`relative z-10 overflow-x-clip bg-[#F7F4EC] ${SECTION_PAD_CLASS} select-none`}
    >
      <ConnectedSectionBackground
        variant="why-choose-us"
        targetRef={sectionRef}
        grainId="why-choose-us-plaster-grain"
      />

      <Container className="relative z-10">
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

        {/* Continuous 4-Card Tilted Overlapping Conveyor Carousel */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Our Editing Services"
          data-active-service={items[activeIdx].id}
          style={{ height: `${geo.stageH + (geo.isCompact ? 14 : 22)}px` }}
          className="relative mt-5 sm:mt-7 lg:mt-8 w-full flex items-center justify-center touch-pan-y focus:outline-none"
        >
          {items.map((card, idx) => {
            const rawDiff = (idx - activeIdx + items.length) % items.length;
            // Slots: -1 (Left), 0 (Center Prominent), +1 (Right), +2 (Outer Right)
            const slot = rawDiff === 3 ? -1 : rawDiff;
            const isCenter = slot === 0;
            const isFarBack = slot === 2;
            const rotate = geo.tiltMap[String(slot)] ?? 0;
            const x = geo.trackShiftX + slot * geo.offset;
            const y = isCenter
              ? geo.isCompact
                ? -10
                : -9
              : isFarBack
                ? geo.isCompact
                  ? 18
                  : 15
                : geo.isCompact
                  ? 8
                  : 6;
            const scale = isCenter
              ? geo.isCompact
                ? 1.02
                : 1.05
              : isFarBack
                ? geo.isCompact
                  ? 0.78
                  : 0.9
                : geo.isCompact
                  ? 0.86
                  : 0.96;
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
              <m.article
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
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 inline-flex items-center rounded-full bg-white border border-[#E5E7E0] whitespace-nowrap transition-opacity duration-300 ${
                    geo.isCompact
                      ? "-top-[14px] gap-1 px-2.5 py-1 shadow-[0_6px_14px_rgba(17,24,18,0.14)]"
                      : "-top-[18px] gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-4 sm:py-1.5 shadow-[0_8px_20px_rgba(17,24,18,0.12)]"
                  } ${geo.isCompact && !isCenter ? "opacity-90 scale-[0.88]" : "opacity-100"}`}
                >
                  <ServicePillIcon id={card.id} compact={geo.isCompact} />
                  <span
                    className={`font-sans font-bold tracking-[-0.015em] text-[#141714] ${
                      geo.isCompact ? "text-[11px]" : "text-[11.5px] sm:text-[13.5px]"
                    }`}
                  >
                    {card.pillLabel}
                  </span>
                </div>

                {/* Rounded Visual Container with Crisp Border & Soft Shadow */}
                <div
                  className={`relative h-full w-full overflow-hidden bg-[#D5D0C5] ring-1 ring-[#1D2B1F]/10 transition-shadow duration-300 ${
                    geo.isCompact
                      ? "rounded-[18px] border-[2.5px] border-white/95"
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
                        ? "inset-x-2 bottom-2 rounded-[12px] px-2.5 py-2"
                        : "inset-x-2.5 bottom-2.5 rounded-[14px] sm:rounded-[16px] px-3 py-2.5 sm:px-3.5 sm:py-3"
                    }`}
                  >
                    <h3
                      className={`font-sans font-semibold tracking-[-0.01em] text-white ${
                        geo.isCompact
                          ? "text-[12.5px] leading-[1.18]"
                          : "text-[12.5px] sm:text-[13.5px] leading-[1.2]"
                      }`}
                    >
                      {card.heading}
                    </h3>
                    <p
                      className={`font-sans font-normal text-white/90 ${
                        geo.isCompact
                          ? "mt-0.5 text-[10.5px] leading-[1.3]"
                          : "mt-1 text-[10.5px] sm:text-[11.5px] leading-[1.35]"
                      }`}
                    >
                      {card.description}
                    </p>
                  </div>
                </div>
              </m.article>
            );
          })}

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
      </Container>
    </section>
  );
}
