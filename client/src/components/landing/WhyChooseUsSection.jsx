/* global ResizeObserver */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Video } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import videoEditingVisual from "../../assets/hero-video-poster.jpg";
import photoEditingVisual from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import postProductionVisual from "../../assets/cinematic-editing-suite.png";

function ServicePillIcon({ id }) {
  const iconStyle = { width: "17px", height: "17px", flexShrink: 0 };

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

const SERVICE_CARDS = [
  {
    id: "video-editing",
    title: "Video Editing",
    description: "Cinematic and story-driven edits for brands, creators and businesses.",
    image: videoEditingVisual,
    imagePosition: "object-[52%_24%]"
  },
  {
    id: "photo-editing",
    title: "Photo Editing",
    description: "Professional photo editing with colour, detail and a creative touch.",
    image: photoEditingVisual,
    imagePosition: "object-[50%_24%]"
  },
  {
    id: "post-production",
    title: "Post-Production",
    description: "Complete post-production with colour grading, sound and final polish.",
    image: postProductionVisual,
    imagePosition: "object-center"
  }
];

function computeCarouselGeometry(width) {
  if (width >= 1200) {
    return {
      mode: "desktop",
      cardW: 344,
      cardH: 368,
      offset: 314,
      tiltDeg: 3.6,
      stageH: 432
    };
  }
  if (width >= 960) {
    return {
      mode: "laptop",
      cardW: 292,
      cardH: 314,
      offset: 268,
      tiltDeg: 3.4,
      stageH: 378
    };
  }
  if (width >= 720) {
    return {
      mode: "tablet",
      cardW: 242,
      cardH: 264,
      offset: 218,
      tiltDeg: 3.0,
      stageH: 326
    };
  }
  return {
    mode: "mobile",
    cardW: 258,
    cardH: 278,
    offset: 244,
    tiltDeg: 2.2,
    stageH: 336
  };
}

export default function WhyChooseUsSection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const pointerStartX = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  // Start with Photo Editing centered so initial render shows Video | Photo | Post-Production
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
    setActiveIdx((prev) => (prev + 1) % SERVICE_CARDS.length);
  };

  const handlePrev = () => {
    setNavDir(-1);
    setActiveIdx((prev) => (prev - 1 + SERVICE_CARDS.length) % SERVICE_CARDS.length);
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

  // Centering via explicit negative margin prevents Framer Motion transform from overriding Tailwind translate
  // Arrow buttons sit cleanly over the outer side card borders on desktop/tablet and over center card edges on mobile
  const arrowInsetStyle =
    geo.mode === "mobile"
      ? { left: "max(10px, calc(50% - 148px))", right: "max(10px, calc(50% - 148px))" }
      : {
          left: `calc(50% - ${geo.offset + Math.round(geo.cardW * 0.5) - 6}px)`,
          right: `calc(50% - ${geo.offset + Math.round(geo.cardW * 0.5) - 6}px)`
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
        {/* Centered Floating Pill + Balanced Two-Line Editorial Headline */}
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

        {/* Interactive Tilted Service Cards Carousel */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Our Editing Services"
          data-active-service={SERVICE_CARDS[activeIdx].id}
          style={{ height: `${geo.stageH + 28}px` }}
          className="relative mt-7 sm:mt-10 lg:mt-11 w-full flex items-center justify-center touch-pan-y focus:outline-none"
        >
          {SERVICE_CARDS.map((card, idx) => {
            const rawDiff = (idx - activeIdx + SERVICE_CARDS.length) % SERVICE_CARDS.length;
            const slot = rawDiff === 2 ? -1 : rawDiff; // -1 (left), 0 (center), +1 (right)
            const isCenter = slot === 0;
            const rotate = slot === 0 ? 0 : slot < 0 ? -geo.tiltDeg : geo.tiltDeg;
            const x = slot * geo.offset;
            const y = isCenter ? -4 : 8;
            const scale = isCenter ? 1.03 : 0.965;

            // Keep incoming center on top and wrap-around back card underneath to avoid mid-flight z-flicker
            let zIndex = 20;
            if (isCenter) {
              zIndex = 30;
            } else if ((navDir > 0 && slot === 1) || (navDir < 0 && slot === -1)) {
              zIndex = 12;
            } else {
              zIndex = 22;
            }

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
                    : { type: "spring", stiffness: 260, damping: 28, mass: 0.9 }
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
                {/* Floating Service Title White Pill Centered Along Top Card Border */}
                <div className="pointer-events-none absolute -top-[18px] sm:-top-[20px] left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 sm:px-5 sm:py-2 border border-[#E5E7E0] shadow-[0_8px_20px_rgba(17,24,18,0.12)] whitespace-nowrap">
                  <ServicePillIcon id={card.id} />
                  <span className="font-sans text-[12.5px] sm:text-[15px] font-bold tracking-[-0.015em] text-[#141714]">
                    {card.title}
                  </span>
                </div>

                {/* Rounded Visual Container with Crisp Off-White Frame & Subtle Shadow */}
                <div
                  className={`relative h-full w-full overflow-hidden rounded-[22px] sm:rounded-[26px] border-[3px] border-white/95 bg-[#1B221D] ring-1 ring-[#1D2B1F]/10 transition-shadow duration-300 ${
                    isCenter
                      ? "shadow-[0_24px_50px_-12px_rgba(17,24,18,0.24)]"
                      : "shadow-[0_18px_38px_-10px_rgba(17,24,18,0.18)]"
                  }`}
                >
                  <img
                    src={card.image}
                    alt={`${card.title} showcase`}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className={`h-full w-full object-cover ${card.imagePosition} select-none`}
                  />

                  {/* Soft bottom gradient backing for cohesive dark transition */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
                  />

                  {/* Dark Translucent Description Overlay Panel at Card Bottom */}
                  <div className="absolute inset-x-2.5 bottom-2.5 sm:inset-x-3 sm:bottom-3 rounded-[15px] sm:rounded-[17px] bg-[#161816]/72 backdrop-blur-[10px] border border-white/15 px-3.5 py-2.5 sm:px-4 sm:py-3.5 text-center">
                    <p className="font-sans text-[11px] sm:text-[12.5px] lg:text-[13.5px] font-medium leading-[1.36] text-white/95">
                      {card.description}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}

          {/* Previous Navigation Control */}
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

          {/* Primary Orange Next Navigation Control (matches reference image) */}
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
