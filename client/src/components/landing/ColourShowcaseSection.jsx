/* global ResizeObserver */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronRight, Maximize2, SlidersHorizontal, Sparkles, X } from "lucide-react";
import Container from "../ui/Container.jsx";
import EditorialPaperGrain from "../ui/EditorialPaperGrain.jsx";
import { mediaUrl } from "../../lib/api.js";
import { useCmsCollection } from "../../lib/useCmsCollection.js";

// Existing studio assets strictly partitioned across the 5 independent scenes (zero overlap)
import hero01MeadowPhoto from "../../assets/hero-collage/hero-01-couple-meadow.webp";
import hero02JuttiPhoto from "../../assets/hero-collage/hero-02-jutti-smile.webp";
import hero03BridesmaidsPhoto from "../../assets/hero-collage/hero-03-bridesmaids-candid.webp";
import hero04GoldPhoto from "../../assets/hero-collage/hero-04-gold-celebration.webp";
import hero05ShoesPhoto from "../../assets/hero-collage/hero-05-shoes-cream.webp";
import veilStudyPhoto from "../../assets/global-showcase/photo-1-veil.jpg";
import bridalPartyPhoto from "../../assets/global-showcase/photo-2-bridal-party.jpg";
import ceremonyRingPhoto from "../../assets/global-showcase/photo-3-ceremony.jpg";
import royalArchDetailPhoto from "../../assets/global-showcase/photo-4-royal-arch.jpg";
import royalCeremonyPhoto from "../../assets/colour-showcase/colour-grade-royal-ceremony.jpg";
import champagnePeachPhoto from "../../assets/colour-showcase/colour-grade-champagne-peach.jpg";
import royalColorGradePhoto from "../../assets/editorial-3d/09-royal-color-grade.webp";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Five independent Color Science & Signature Grading photography scenes.
 * Every scene maintains unique main photography, aligned RAW vs GRADED comparison
 * calibration profiles, unique supporting frames, and distinct editorial metadata.
 */
const BASE_COLOUR_SCENES = [
  {
    id: "bride-portrait",
    number: "01",
    title: "Bride Portrait",
    shortTitle: "Bride",
    caption: "Natural skin luminance & silk zari micro-contrast",
    description:
      "Natural tones, rich skin detail, and our signature warm filmic grade calibrated to preserve fine bridal jewellery and vibrant handwoven silk without clipping highlights.",
    mainImage: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1200&q=85",
    mainFallback: hero04GoldPhoto,
    thumbnail: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85",
    thumbnailFallback: hero04GoldPhoto,
    cardObjectPos: "object-[50%_20%]",
    sliderObjectPos: "object-[50%_28%]",
    thumbObjectPos: "object-[50%_22%]",
    rawFilter: "saturate(0.18) contrast(0.86) brightness(0.96)",
    gradedFilter: "saturate(1.12) contrast(1.05) brightness(1.02)",
    rawNote: "Flat Log C camera negative",
    gradedNote: "Kodak 2383 Warm Bridal LUT",
    supportingImages: [
      {
        id: "bride-supp-1",
        src: hero04GoldPhoto,
        fallbackSrc: hero04GoldPhoto,
        title: "Golden Zari Silk Speculars",
        note: "Warm tungsten highlight control across gold embroidery"
      },
      {
        id: "bride-supp-2",
        src: hero03BridesmaidsPhoto,
        fallbackSrc: hero03BridesmaidsPhoto,
        title: "Crimson Silk Separation",
        note: "Preserved facial tones beside deep magenta & vermilion drapes"
      }
    ],
    palette: ["#C82332", "#C69850", "#DFB195", "#261E1B"]
  },
  {
    id: "couple-portrait",
    number: "02",
    title: "Couple Portrait",
    shortTitle: "Couple",
    caption: "Atmospheric sky latitude & ivory couture harmony",
    description:
      "Filmic dual-subject exposure balancing delicate ivory lace beadwork against soft meadow greens and overcast coastal skies with natural romantic depth.",
    mainImage: hero01MeadowPhoto,
    mainFallback: hero01MeadowPhoto,
    thumbnail: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=85",
    thumbnailFallback: veilStudyPhoto,
    cardObjectPos: "object-[50%_26%]",
    sliderObjectPos: "object-[50%_30%]",
    thumbObjectPos: "object-[50%_24%]",
    rawFilter: "saturate(0.24) contrast(0.84) brightness(0.95)",
    gradedFilter: "saturate(1.08) contrast(1.04) brightness(1.02)",
    rawNote: "Neutral S-Log3 daytime capture",
    gradedNote: "Airy Editorial Romance Curve",
    supportingImages: [
      {
        id: "couple-supp-1",
        src: veilStudyPhoto,
        fallbackSrc: veilStudyPhoto,
        title: "Veil Halation & Mist",
        note: "Smooth highlight roll-off through translucent bridal veil"
      },
      {
        id: "couple-supp-2",
        src: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=85",
        fallbackSrc: veilStudyPhoto,
        title: "Outdoor Confetti Vows",
        note: "Balanced deep navy suiting and crisp floral whites"
      }
    ],
    palette: ["#7E8B63", "#EAE7E0", "#A88F59", "#3B4A38"]
  },
  {
    id: "wedding-ceremony",
    number: "03",
    title: "Wedding Ceremony",
    shortTitle: "Ceremony",
    caption: "Regal crimson, sage & sandstone architectural calibration",
    description:
      "Multi-palette ceremonial grading separating rich bridal scarlet, pistachio silk, and warm sandstone arches under challenging ambient mandap illumination.",
    mainImage: royalCeremonyPhoto,
    mainFallback: royalCeremonyPhoto,
    thumbnail: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=85",
    thumbnailFallback: ceremonyRingPhoto,
    cardObjectPos: "object-[50%_42%]",
    sliderObjectPos: "object-[50%_44%]",
    thumbObjectPos: "object-[50%_30%]",
    rawFilter: "saturate(0.22) contrast(0.85) brightness(0.94)",
    gradedFilter: "saturate(1.10) contrast(1.04) brightness(1.01)",
    rawNote: "Uncalibrated indoor raw exposure",
    gradedNote: "Regal Heritage Chromatic Pass",
    supportingImages: [
      {
        id: "ceremony-supp-1",
        src: ceremonyRingPhoto,
        fallbackSrc: ceremonyRingPhoto,
        title: "Sacred Ritual Exchange",
        note: "True skin warmth across multi-generational family portraits"
      },
      {
        id: "ceremony-supp-2",
        src: royalArchDetailPhoto,
        fallbackSrc: royalArchDetailPhoto,
        title: "Rose Petal Brass Thali",
        note: "Rich contrast in floral centerpieces and gold zardozi hems"
      }
    ],
    palette: ["#B22222", "#8FA876", "#C59B73", "#E4C582"]
  },
  {
    id: "jewellery-details",
    number: "04",
    title: "Jewellery & Details",
    shortTitle: "Details",
    caption: "Precious metal specular recovery & fine-art texture",
    description:
      "Precision micro-contrast shaping for brushed yellow gold bands, heritage Kundan craftsmanship, hand-stitched juttis, and heirloom Chantilly lace textures.",
    mainImage: "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=1200&q=85",
    mainFallback: hero02JuttiPhoto,
    thumbnail: hero02JuttiPhoto,
    thumbnailFallback: hero02JuttiPhoto,
    cardObjectPos: "object-center",
    sliderObjectPos: "object-center",
    thumbObjectPos: "object-[50%_24%]",
    rawFilter: "saturate(0.20) contrast(0.86) brightness(0.96)",
    gradedFilter: "saturate(1.12) contrast(1.06) brightness(1.02)",
    rawNote: "Low-contrast macro raw capture",
    gradedNote: "Metallic Luster & Texture Finish",
    supportingImages: [
      {
        id: "jewellery-supp-1",
        src: "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=85",
        fallbackSrc: hero05ShoesPhoto,
        title: "Diamond Ring & Lace Sleeve",
        note: "Crisp white lace detail beside sunlit botanical foliage"
      },
      {
        id: "jewellery-supp-2",
        src: hero05ShoesPhoto,
        fallbackSrc: hero05ShoesPhoto,
        title: "Embroidered Heirloom Craft",
        note: "Warm metallic thread definition without highlight blowout"
      }
    ],
    palette: ["#D4AF37", "#E6D9C7", "#7D6A52", "#2D2926"]
  },
  {
    id: "reception-decor",
    number: "05",
    title: "Reception & Decor",
    shortTitle: "Decor",
    caption: "Champagne silk radiance & evening floral ambiance",
    description:
      "Luminous high-key reception grading unifying champagne drapery, blush-peach ensembles, candlelit floral arches, and twilight lantern reflections.",
    mainImage: champagnePeachPhoto,
    mainFallback: champagnePeachPhoto,
    thumbnail: royalColorGradePhoto,
    thumbnailFallback: royalColorGradePhoto,
    cardObjectPos: "object-[50%_20%]",
    sliderObjectPos: "object-[50%_18%]",
    thumbObjectPos: "object-[50%_22%]",
    rawFilter: "saturate(0.22) contrast(0.85) brightness(0.95)",
    gradedFilter: "saturate(1.10) contrast(1.04) brightness(1.02)",
    rawNote: "Mixed stage spotlight raw frame",
    gradedNote: "Champagne Velvet Master Grade",
    supportingImages: [
      {
        id: "reception-supp-1",
        src: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=85",
        fallbackSrc: bridalPartyPhoto,
        title: "Poolside Lantern Dusk",
        note: "Balanced water reflections and festive evening sky tones"
      },
      {
        id: "reception-supp-2",
        src: bridalPartyPhoto,
        fallbackSrc: bridalPartyPhoto,
        title: "Chiffon Stage Luminance",
        note: "Clean white drapery whites paired with warm peach silk"
      }
    ],
    palette: ["#E8BEAC", "#D8D2C6", "#CF7539", "#3D4C3E"]
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getReelGeometry(tier) {
  if (tier === "mobile") {
    return {
      upStep1: 38,
      upStep2: 60,
      downStep1: 38,
      downStep2: 60,
      xShift: 7,
      zActive: 70,
      zDepthStep: 68
    };
  }
  if (tier === "tablet") {
    return {
      upStep1: 64,
      upStep2: 100,
      downStep1: 64,
      downStep2: 100,
      xShift: 11,
      zActive: 95,
      zDepthStep: 84
    };
  }
  return {
    upStep1: 112,
    upStep2: 168,
    downStep1: 128,
    downStep2: 192,
    xShift: 16,
    zActive: 115,
    zDepthStep: 96
  };
}

export default function ColourShowcaseSection() {
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const glowRefs = useRef([]);
  const progressRailRef = useRef(null);
  const activeIndexRef = useRef(0);
  const scrubProgressRef = useRef(0);
  const sliderId = useId();

  const [viewportTier, setViewportTier] = useState("desktop");
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState(50);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [lightboxData, setLightboxData] = useState(null);

  // Pull live CMS portfolio items safely to enrich Scene 02 supporting reel if present
  const { items: cmsPortfolio } = useCmsCollection("/api/v1/cms/portfolio", "portfolio");

  const scenes = useMemo(() => {
    const firstValidCmsPhoto = Array.isArray(cmsPortfolio)
      ? cmsPortfolio.find(
          (item) =>
            item &&
            (item.coverImage || item.image) &&
            !/^https?:\/\/images\.unsplash\.com/.test(item.coverImage || item.image)
        )
      : null;

    if (!firstValidCmsPhoto) return BASE_COLOUR_SCENES;

    const cmsUrl = mediaUrl(firstValidCmsPhoto.coverImage || firstValidCmsPhoto.image);
    return BASE_COLOUR_SCENES.map((scene) => {
      if (scene.id !== "couple-portrait") return scene;
      return {
        ...scene,
        thumbnail: cmsUrl,
        supportingImages: [
          scene.supportingImages[0],
          {
            id: "couple-cms-featured",
            src: cmsUrl,
            fallbackSrc: scene.supportingImages[1].src,
            title: firstValidCmsPhoto.title || "Editorial Couple Study",
            note: "Live portfolio highlight calibrated for natural skin balance"
          }
        ]
      };
    });
  }, [cmsPortfolio]);

  const activeScene = scenes[activeSceneIndex] || scenes[0];

  // Reset RAW vs GRADED slider cleanly whenever active scene switches
  useEffect(() => {
    setSliderPos(50);
  }, [activeSceneIndex]);

  // Responsive viewport tier listener (fires state update only when tier flips)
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

  // Core vertical 3D card reel solver driven purely via GSAP transforms (zero React re-renders per frame)
  const applyReelProgress = useCallback(
    (rawProgress, reducedMotion = false) => {
      const p = clamp(rawProgress, 0, 1);
      scrubProgressRef.current = p;

      const totalTransitions = scenes.length - 1;
      const activeFloat = p * totalTransitions;
      const nextIdx = Math.round(activeFloat);

      if (nextIdx !== activeIndexRef.current && nextIdx >= 0 && nextIdx < scenes.length) {
        activeIndexRef.current = nextIdx;
        setActiveSceneIndex(nextIdx);
      }

      if (progressRailRef.current) {
        gsap.set(progressRailRef.current, {
          scaleY: clamp(0.18 + p * 0.82, 0.18, 1),
          transformOrigin: "top center"
        });
      }

      const geom = getReelGeometry(viewportTier);
      const fracBetweenStops = Math.abs(activeFloat - Math.round(activeFloat));
      const transitionMotionBlur = reducedMotion ? 0 : Math.sin(fracBetweenStops * Math.PI) * 0.9;

      cardRefs.current.forEach((cardEl, i) => {
        if (!cardEl) return;
        const glowEl = glowRefs.current[i];

        if (reducedMotion) {
          const isCurrent = i === nextIdx;
          const offset = i - nextIdx;
          gsap.set(cardEl, {
            x: 0,
            y: offset * (viewportTier === "mobile" ? 52 : 96),
            z: isCurrent ? geom.zActive : -60,
            scale: isCurrent ? 1 : 0.82,
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            opacity: Math.abs(offset) <= 1 ? (isCurrent ? 1 : 0.65) : 0,
            zIndex: isCurrent ? 50 : 25 - Math.abs(offset) * 5,
            filter: isCurrent ? "blur(0px) brightness(1)" : "blur(1.2px) brightness(0.84)"
          });
          if (glowEl) gsap.set(glowEl, { opacity: isCurrent ? 1 : 0 });
          return;
        }

        const d = i - activeFloat;
        const absD = Math.abs(d);

        // Compute progressive vertical staircase with receding upper/lower stack depth
        let y = 0;
        if (d < 0) {
          const upMag = absD <= 1 ? absD * geom.upStep1 : geom.upStep1 + (absD - 1) * (geom.upStep2 - geom.upStep1);
          y = -upMag;
        } else if (d > 0) {
          const downMag =
            absD <= 1 ? absD * geom.downStep1 : geom.downStep1 + (absD - 1) * (geom.downStep2 - geom.downStep1);
          y = downMag;
        }

        const x = d * geom.xShift;
        const z = geom.zActive - absD * geom.zDepthStep;
        const scale = clamp(1 - absD * 0.145, 0.56, 1.0);
        const rotationY = 8.5 + (d < 0 ? Math.min(4.5, absD * 3) : Math.min(3.5, absD * 2));
        const rotationX = d < 0 ? clamp(absD * 6.5, 0, 12) : -clamp(absD * 5.5, 0, 10);
        const rotationZ = -1.2 + d * 2.1;

        let opacity = 1;
        if (absD > 0.6) {
          opacity = clamp(1 - (absD - 0.6) * 0.42, 0, 0.92);
        }
        if (absD > 2.35) {
          opacity = clamp(opacity * (1 - (absD - 2.35) * 1.4), 0, 1);
        }

        const blurPx = absD < 0.08 ? 0 : clamp(absD * 1.65 + transitionMotionBlur * (1 - Math.min(1, absD)), 0, 4.2);
        const brightness = clamp(1 - absD * 0.16, 0.62, 1.02);
        const zIndex = Math.round(60 - absD * 12);

        gsap.set(cardEl, {
          x: Number(x.toFixed(1)),
          y: Number(y.toFixed(1)),
          z: Number(z.toFixed(1)),
          scale: Number(scale.toFixed(3)),
          rotationX: Number(rotationX.toFixed(2)),
          rotationY: Number(rotationY.toFixed(2)),
          rotationZ: Number(rotationZ.toFixed(2)),
          opacity: Number(opacity.toFixed(3)),
          zIndex,
          filter: `blur(${blurPx.toFixed(2)}px) brightness(${brightness.toFixed(2)})`
        });

        if (glowEl) {
          const glowOpacity = clamp(1 - absD * 1.75, 0, 1);
          gsap.set(glowEl, { opacity: Number(glowOpacity.toFixed(3)) });
        }
      });
    },
    [scenes.length, viewportTier]
  );

  // Scoped GSAP + ScrollTrigger timeline attached strictly to #colour-grading-showcase
  useEffect(() => {
    if (typeof window === "undefined" || !trackRef.current) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = motionQuery.matches;

    const ctx = gsap.context(() => {
      if (reduced) {
        applyReelProgress(0, true);
        return;
      }

      const smoothState = { progress: 0 };

      const getExactSectionProgress = () => {
        const el = trackRef.current;
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        const travel = Math.max(1, el.offsetHeight - window.innerHeight);
        return clamp(-rect.top / travel, 0, 1);
      };

      const tweenToExact = (targetP, immediate = false) => {
        if (immediate) {
          gsap.killTweensOf(smoothState);
          smoothState.progress = targetP;
          applyReelProgress(targetP, false);
          return;
        }
        gsap.to(smoothState, {
          progress: targetP,
          duration: 0.28,
          ease: "power2.out",
          overwrite: "auto",
          onUpdate: () => {
            applyReelProgress(smoothState.progress, false);
          }
        });
      };

      let lastKnownTop = trackRef.current.offsetTop;

      ScrollTrigger.create({
        trigger: trackRef.current,
        start: "top-=80 top",
        end: "bottom+=80 bottom",
        onRefresh: () => {
          lastKnownTop = trackRef.current?.offsetTop ?? lastKnownTop;
          tweenToExact(getExactSectionProgress(), true);
        },
        onUpdate: () => {
          const curTop = trackRef.current?.offsetTop ?? lastKnownTop;
          if (Math.abs(curTop - lastKnownTop) > 2) {
            lastKnownTop = curTop;
            ScrollTrigger.refresh();
          }
          tweenToExact(getExactSectionProgress(), false);
        },
        onLeave: () => tweenToExact(1, false),
        onLeaveBack: () => tweenToExact(0, false)
      });

      // Immediately hydrate exact frame for initial scroll position
      ScrollTrigger.refresh();
      tweenToExact(getExactSectionProgress(), true);
    }, trackRef);

    // Keep ScrollTrigger bounds synced if async CMS/sections above shift layout
    let lastObservedTop = trackRef.current.offsetTop;
    let lastObservedDocH = document.documentElement.scrollHeight;
    let refreshRaf = 0;
    const syncLayoutRefresh = () => {
      cancelAnimationFrame(refreshRaf);
      refreshRaf = requestAnimationFrame(() => {
        const nextTop = trackRef.current?.offsetTop ?? 0;
        const nextDocH = document.documentElement.scrollHeight;
        if (Math.abs(nextTop - lastObservedTop) > 2 || Math.abs(nextDocH - lastObservedDocH) > 2) {
          lastObservedTop = nextTop;
          lastObservedDocH = nextDocH;
          ScrollTrigger.refresh();
        }
      });
    };

    const rootTarget = document.getElementById("root") || document.body;
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncLayoutRefresh) : null;
    observer?.observe(rootTarget);
    observer?.observe(document.body);
    window.addEventListener("load", syncLayoutRefresh);

    return () => {
      cancelAnimationFrame(refreshRaf);
      window.removeEventListener("load", syncLayoutRefresh);
      observer?.disconnect();
      ctx.revert();
    };
  }, [applyReelProgress]);

  // Lightbox keyboard handlers (Escape + Left/Right browsing within scene assets)
  useEffect(() => {
    if (!lightboxData) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxData(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxData]);

  // Direct right-side scene navigation synchronized smoothly with scroll position
  const scrollToScene = useCallback(
    (idx) => {
      const clamped = clamp(idx, 0, scenes.length - 1);
      const trackNode = trackRef.current;
      if (!trackNode) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const targetFraction = clamped / Math.max(1, scenes.length - 1);
      const trackTop = window.scrollY + trackNode.getBoundingClientRect().top;
      const travel = Math.max(0, trackNode.offsetHeight - window.innerHeight);
      const targetY = Math.round(trackTop + targetFraction * travel);

      if (reduced) {
        applyReelProgress(targetFraction, true);
      }

      window.scrollTo({
        top: targetY,
        behavior: reduced ? "auto" : "smooth"
      });
    },
    [scenes.length, applyReelProgress]
  );

  // Keyboard arrow navigation when user focuses inside comparison slider handle or scene list
  const handleSliderContainerPointerDown = (e) => {
    e.stopPropagation();
    setIsDraggingSlider(true);
  };

  useEffect(() => {
    if (!isDraggingSlider) return undefined;
    const endDrag = () => setIsDraggingSlider(false);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    return () => {
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
  }, [isDraggingSlider]);

  return (
    <section
      ref={trackRef}
      id="colour-grading-showcase"
      data-section="colour-grading"
      data-active-scene={activeScene.id}
      aria-label="Color Science & Signature Grading"
      className="relative z-10 h-[355vh] sm:h-[385vh] lg:h-[420vh] bg-[#F7F4EC] text-[#263D2D] select-none scroll-mt-16 border-t border-sage-border/60"
    >
      {/* Sticky full-viewport editorial stage scoped cleanly inside this section */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-center pt-[72px] pb-3 sm:pt-20 sm:pb-4 lg:pt-[76px] min-[1400px]:pt-20 min-[1400px]:pb-6">
        <EditorialPaperGrain id="colour-showcase-grain" />

        <Container className="relative z-10 max-w-[1260px] w-full my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-2.5 sm:gap-4 lg:gap-8 min-[1400px]:gap-10">
            {/* LEFT COLUMN: Vertical 3D Layered Photography Reel */}
            <div className="lg:col-span-6 relative flex items-center justify-center order-1">
              {/* Warm ambient backdrop aura subtly echoing the active scene glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-[260px] sm:w-[360px] lg:w-[410px] min-[1400px]:w-[440px] h-[220px] sm:h-[310px] lg:h-[340px] min-[1400px]:h-[380px] rounded-full bg-[radial-gradient(circle,rgba(226,152,68,0.16)_0%,rgba(226,152,68,0)_72%)] blur-2xl"
              />

              <div
                className="relative w-full h-[228px] sm:h-[316px] lg:h-[430px] min-[1400px]:h-[530px] flex items-center justify-center overflow-visible"
                style={{ perspective: "1350px", transformStyle: "preserve-3d" }}
              >
                {scenes.map((scene, idx) => {
                  const isActive = idx === activeSceneIndex;
                  return (
                    <div
                      key={scene.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      data-colour-reel-card={scene.id}
                      data-active={isActive ? "true" : "false"}
                      role="button"
                      tabIndex={0}
                      aria-label={`View scene ${scene.number}: ${scene.title}`}
                      onClick={() => scrollToScene(idx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          scrollToScene(idx);
                        }
                      }}
                      style={{
                        transformStyle: "preserve-3d",
                        backfaceVisibility: "hidden",
                        willChange: "transform, opacity, filter"
                      }}
                      className="absolute origin-center w-[216px] sm:w-[310px] lg:w-[375px] min-[1400px]:w-[445px] aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-[#1D241E] shadow-[0_24px_54px_-12px_rgba(24,34,20,0.42)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9883A]"
                    >
                      <img
                        src={scene.mainImage}
                        alt={`${scene.title} — ${scene.caption}`}
                        loading="eager"
                        decoding="async"
                        draggable={false}
                        onError={(e) => {
                          if (scene.mainFallback && e.currentTarget.src !== scene.mainFallback) {
                            e.currentTarget.src = scene.mainFallback;
                          }
                        }}
                        className={`w-full h-full object-cover ${scene.cardObjectPos || "object-[50%_24%]"}`}
                      />

                      {/* Warm cinematic glowing perimeter edge active on foreground frame */}
                      <div
                        ref={(el) => {
                          glowRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl"
                        style={{
                          boxShadow:
                            "inset 0 0 0 2px rgba(242, 179, 102, 0.92), inset 0 0 22px rgba(229, 146, 56, 0.35), 0 0 28px rgba(229, 146, 56, 0.45)"
                        }}
                      />

                      {/* Subtle top-left scene pill & high-res inspect action on active frame */}
                      <div
                        className={`absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between transition-opacity duration-300 ${
                          isActive ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#162118]/80 backdrop-blur-md border border-[#F2B366]/45 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-white shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#F2B366]" />
                          {scene.number} · {scene.title}
                        </span>
                        <button
                          type="button"
                          aria-label={`Expand ${scene.title} photograph`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxData({
                              src: scene.mainImage,
                              fallbackSrc: scene.mainFallback,
                              title: scene.title,
                              subtitle: `${scene.number} · ${scene.caption}`,
                              note: scene.description,
                              palette: scene.palette
                            });
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#162118]/75 backdrop-blur-md border border-white/25 text-white hover:bg-[#162118] transition-colors"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: Synchronized Scene Details, RAW/GRADED Slider & Timeline */}
            <div className="lg:col-span-6 order-2 relative z-20 flex flex-col gap-2 min-[1400px]:gap-3.5 min-w-0 mt-1 sm:mt-2 lg:mt-0">
              {/* Section Heading & Subtitle matching design reference & brand typography */}
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-sage-border/70 pb-1.5 min-[1400px]:pb-2.5">
                <div>
                  <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.22em] text-[#78866A] mb-0.5">
                    CINEMATIC COLOUR, CONSISTENT STORYTELLING.
                  </p>
                  <h2 className="font-heading text-lg sm:text-2xl lg:text-[1.68rem] min-[1400px]:text-[2.15rem] font-normal leading-[1.06] tracking-tight text-[#263D2D] uppercase">
                    COLOR SCIENCE &amp;
                    <span className="italic font-normal text-[#3C6647] block">
                      SIGNATURE GRADING
                    </span>
                  </h2>
                </div>

                {/* Live Scroll / Scene Progress Pill */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D9883A]/35 bg-white/80 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#263D2D] shadow-2xs">
                    <Sparkles className="h-3 w-3 text-[#D9883A]" />
                    <span data-testid="colour-active-counter">
                      {activeScene.number} / 0{scenes.length}
                    </span>
                  </span>
                </div>
              </div>

              {/* Mobile Compact Horizontal Scene Navigation Bar (< lg) showing all 5 scenes cleanly */}
              <div className="grid lg:hidden grid-cols-5 gap-1 sm:gap-1.5 py-0.5">
                {scenes.map((scene, idx) => {
                  const isCurrent = idx === activeSceneIndex;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      data-scene-nav={scene.id}
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() => scrollToScene(idx)}
                      className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-lg sm:rounded-full px-1 sm:px-2.5 py-1 text-[9px] sm:text-[10px] font-semibold transition-all duration-200 border min-w-0 ${
                        isCurrent
                          ? "bg-[#263D2D] text-white border-[#D9883A] shadow-sm"
                          : "bg-white/80 text-[#343A35] border-sage-border hover:border-[#263D2D]/40"
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full text-[8px] sm:text-[9px] font-bold shrink-0 ${
                          isCurrent ? "bg-[#D9883A] text-white" : "bg-[#E9EFE5] text-[#263D2D]"
                        }`}
                      >
                        {scene.number}
                      </span>
                      <span className="truncate max-w-full">{scene.shortTitle}</span>
                    </button>
                  );
                })}
              </div>

              {/* Main Right-Side Editorial Timeline + Synchronized Active Scene Panel */}
              <div className="relative pl-0 lg:pl-7">
                {/* Vertical Progress Rail (desktop timeline) */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute left-2.5 top-3 bottom-3 w-[2px] bg-[#263D2D]/12 rounded-full overflow-hidden"
                >
                  <div
                    ref={progressRailRef}
                    className="w-full h-full bg-gradient-to-b from-[#D9883A] via-[#E5A35A] to-[#3C6647]"
                    style={{ transformOrigin: "top center", transform: "scaleY(0.18)" }}
                  />
                </div>

                {/* Desktop 5-Scene Interactive Timeline List; Mobile displays active panel directly above thumbnails */}
                <div className="space-y-1 min-[1400px]:space-y-2">
                  {scenes.map((scene, idx) => {
                    const isCurrent = idx === activeSceneIndex;
                    const isVisited = idx < activeSceneIndex;

                    return (
                      <div key={scene.id} className={isCurrent ? "block" : "hidden lg:block"}>
                        {/* Scene Header Row / Timeline Step Trigger */}
                        <div className="relative flex items-center">
                          {/* Timeline Circle Badge aligned with vertical rail on desktop */}
                          <button
                            type="button"
                            data-scene-trigger={scene.id}
                            aria-expanded={isCurrent}
                            onClick={() => scrollToScene(idx)}
                            className={`w-full group flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-1 min-[1400px]:py-1.5 sm:px-3 transition-all duration-300 text-left ${
                              isCurrent
                                ? "bg-white/95 border border-[#D9883A]/45 shadow-[0_8px_24px_-6px_rgba(38,61,45,0.12)]"
                                : "bg-white/50 hover:bg-white/85 border border-sage-border/70"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`inline-flex h-6 w-6 min-[1400px]:h-7 min-[1400px]:w-7 shrink-0 items-center justify-center rounded-full text-[10px] min-[1400px]:text-[11px] font-bold transition-all duration-300 ${
                                  isCurrent
                                    ? "bg-[#D9883A] text-white ring-4 ring-[#D9883A]/20"
                                    : isVisited
                                    ? "bg-[#3C6647] text-white"
                                    : "bg-[#EFECE3] text-[#263D2D] border border-[#263D2D]/15"
                                }`}
                              >
                                {scene.number}
                              </span>
                              <div className="min-w-0">
                                <span
                                  className={`block font-heading tracking-tight truncate ${
                                    isCurrent
                                      ? "text-sm sm:text-base min-[1400px]:text-lg italic text-[#263D2D]"
                                      : "text-xs sm:text-sm text-[#343A35] group-hover:text-[#263D2D]"
                                  }`}
                                >
                                  {scene.title}
                                </span>
                              </div>
                            </div>

                            {!isCurrent ? (
                              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-sage-border text-[#263D2D]/70 group-hover:bg-[#263D2D] group-hover:text-white transition-colors">
                                <ChevronRight className="h-3 w-3" />
                              </span>
                            ) : (
                              <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider text-[#D9883A] shrink-0">
                                Active Grade
                              </span>
                            )}
                          </button>
                        </div>

                        {/* Active Scene Expanded Body: Caption, Interactive RAW/GRADED Slider, & Unique Thumbnails */}
                        {isCurrent && (
                          <div
                            key={`panel-${scene.id}`}
                            data-testid={`scene-panel-${scene.id}`}
                            className="mt-1.5 min-[1400px]:mt-2 rounded-2xl bg-white/95 border border-sage-border/80 p-2 sm:p-2.5 min-[1400px]:p-3.5 shadow-sm space-y-1.5 min-[1400px]:space-y-2.5 transition-all duration-300"
                          >
                            {/* Short Editorial Description & Caption */}
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#3C6647]">
                                {scene.caption}
                              </span>
                              <p className="text-[11px] min-[1400px]:text-xs text-[#343A35] leading-snug line-clamp-2">
                                {scene.description}
                              </p>
                            </div>

                            {/* Interactive Draggable RAW vs GRADED Comparison Slider */}
                            <div
                              className="relative w-full h-[132px] sm:h-[158px] lg:h-[138px] min-[1400px]:h-[186px] rounded-xl overflow-hidden border border-[#263D2D]/15 bg-[#1D241E] select-none shadow-sm"
                              onPointerDown={handleSliderContainerPointerDown}
                            >
                              {/* LEFT LAYER: Original Uncalibrated RAW Look */}
                              <img
                                src={scene.mainImage}
                                alt={`${scene.title} RAW footage before color grading`}
                                draggable={false}
                                onError={(e) => {
                                  if (scene.mainFallback && e.currentTarget.src !== scene.mainFallback) {
                                    e.currentTarget.src = scene.mainFallback;
                                  }
                                }}
                                style={{ filter: scene.rawFilter }}
                                className={`h-full w-full object-cover ${scene.sliderObjectPos || "object-[50%_26%]"}`}
                              />

                              {/* RIGHT LAYER: Matched GRADED Signature Output clipped from sliderPos% to 100% */}
                              <div
                                className="absolute inset-0 overflow-hidden pointer-events-none"
                                style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                              >
                                <img
                                  src={scene.mainImage}
                                  alt={`${scene.title} Signature Graded master color output`}
                                  draggable={false}
                                  onError={(e) => {
                                    if (scene.mainFallback && e.currentTarget.src !== scene.mainFallback) {
                                      e.currentTarget.src = scene.mainFallback;
                                    }
                                  }}
                                  style={{ filter: scene.gradedFilter }}
                                  className={`h-full w-full object-cover ${scene.sliderObjectPos || "object-[50%_26%]"}`}
                                />
                              </div>

                              {/* RAW (Left) & GRADED (Right) corner badges */}
                              <div className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/65 border border-white/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm z-10">
                                RAW
                              </div>
                              <div className="pointer-events-none absolute top-2 right-2 rounded-full bg-[#D9883A]/95 border border-white/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm shadow-sm z-10">
                                GRADED
                              </div>

                              {/* Draggable Vertical Center Divider Line & Circular Knob */}
                              <div
                                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#F2B366] shadow-[0_0_10px_rgba(229,146,56,0.9)] z-10"
                                style={{ left: `${sliderPos}%` }}
                              >
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F2B366] bg-white text-[#263D2D] shadow-md">
                                  <SlidersHorizontal className="h-3.5 w-3.5" />
                                </div>
                              </div>

                              {/* Accessible Full-Area Interactive Range Input */}
                              <input
                                id={`${sliderId}-${scene.id}`}
                                data-testid="colour-comparison-slider"
                                type="range"
                                min="0"
                                max="100"
                                value={sliderPos}
                                aria-label={`Compare RAW and GRADED for ${scene.title}`}
                                onPointerDown={(e) => e.stopPropagation()}
                                onTouchStart={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => setSliderPos(Number(e.target.value))}
                                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 z-20"
                              />
                            </div>

                            {/* Supporting RAW / GRADED Preview Tiles + Scene Supporting Photography */}
                            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                              {/* Quick-Snap RAW Thumbnail of Active Scene */}
                              <button
                                type="button"
                                onClick={() => setSliderPos(84)}
                                title={scene.rawNote}
                                className="group relative h-11 sm:h-12 rounded-lg overflow-hidden border border-sage-border bg-[#1D241E] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9883A]"
                              >
                                <img
                                  src={scene.mainImage}
                                  alt={`${scene.title} RAW thumbnail`}
                                  onError={(e) => {
                                    if (scene.mainFallback && e.currentTarget.src !== scene.mainFallback) {
                                      e.currentTarget.src = scene.mainFallback;
                                    }
                                  }}
                                  style={{ filter: scene.rawFilter }}
                                  className={`h-full w-full object-cover ${scene.sliderObjectPos || "object-[50%_26%]"} group-hover:scale-105 transition-transform duration-300`}
                                />
                                <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white text-center">
                                  RAW
                                </span>
                              </button>

                              {/* Quick-Snap GRADED Thumbnail of Active Scene */}
                              <button
                                type="button"
                                onClick={() => setSliderPos(16)}
                                title={scene.gradedNote}
                                className="group relative h-11 sm:h-12 rounded-lg overflow-hidden border border-[#D9883A]/70 bg-[#1D241E] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9883A]"
                              >
                                <img
                                  src={scene.mainImage}
                                  alt={`${scene.title} GRADED thumbnail`}
                                  onError={(e) => {
                                    if (scene.mainFallback && e.currentTarget.src !== scene.mainFallback) {
                                      e.currentTarget.src = scene.mainFallback;
                                    }
                                  }}
                                  style={{ filter: scene.gradedFilter }}
                                  className={`h-full w-full object-cover ${scene.sliderObjectPos || "object-[50%_26%]"} group-hover:scale-105 transition-transform duration-300`}
                                />
                                <span className="absolute inset-x-0 bottom-0 bg-[#D9883A]/95 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white text-center">
                                  GRADED
                                </span>
                              </button>

                              {/* Scene Signature Thumbnail Preview */}
                              <button
                                type="button"
                                title={`${scene.title} signature study`}
                                aria-label={`Inspect ${scene.title} study photograph`}
                                onClick={() =>
                                  setLightboxData({
                                    src: scene.thumbnail,
                                    fallbackSrc: scene.thumbnailFallback,
                                    title: `${scene.title} Study`,
                                    subtitle: `${scene.number} · ${scene.caption}`,
                                    note: scene.gradedNote,
                                    palette: scene.palette
                                  })
                                }
                                className="group relative h-11 sm:h-12 rounded-lg overflow-hidden border border-sage-border bg-[#1D241E] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3C6647]"
                              >
                                <img
                                  src={scene.thumbnail}
                                  alt={`${scene.title} study preview`}
                                  onError={(e) => {
                                    if (scene.thumbnailFallback && e.currentTarget.src !== scene.thumbnailFallback) {
                                      e.currentTarget.src = scene.thumbnailFallback;
                                    }
                                  }}
                                  className={`h-full w-full object-cover ${scene.thumbObjectPos || "object-[50%_24%]"} group-hover:scale-105 transition-transform duration-300`}
                                />
                              </button>

                              {/* Scene Supporting Unique Photography Previews */}
                              {scene.supportingImages.map((supp) => (
                                <button
                                  key={supp.id}
                                  type="button"
                                  title={`${supp.title} — ${supp.note}`}
                                  aria-label={`Inspect ${supp.title}`}
                                  onClick={() =>
                                    setLightboxData({
                                      src: supp.src,
                                      fallbackSrc: supp.fallbackSrc,
                                      title: supp.title,
                                      subtitle: `${scene.number} · ${scene.title}`,
                                      note: supp.note,
                                      palette: scene.palette
                                    })
                                  }
                                  className="group relative h-11 sm:h-12 rounded-lg overflow-hidden border border-sage-border bg-[#1D241E] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3C6647]"
                                >
                                  <img
                                    src={supp.src}
                                    alt={supp.title}
                                    onError={(e) => {
                                      if (supp.fallbackSrc && e.currentTarget.src !== supp.fallbackSrc) {
                                        e.currentTarget.src = supp.fallbackSrc;
                                      }
                                    }}
                                    className={`h-full w-full object-cover ${scene.thumbObjectPos || "object-[50%_24%]"} group-hover:scale-105 transition-transform duration-300`}
                                  />
                                  <span className="sr-only">{supp.title}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </div>

      {/* Portal High-Resolution Supporting / Active Photo Lightbox Modal */}
      {typeof document !== "undefined" &&
        lightboxData &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setLightboxData(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${lightboxData.title} full color inspection`}
          >
            <div
              className="relative max-w-3xl w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-white/20 bg-[#162118] text-white shadow-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLightboxData(null)}
                aria-label="Close photograph viewer"
                className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative rounded-2xl overflow-hidden bg-black/60 flex items-center justify-center max-h-[58vh]">
                <img
                  src={lightboxData.src}
                  alt={lightboxData.title}
                  onError={(e) => {
                    if (lightboxData.fallbackSrc && e.currentTarget.src !== lightboxData.fallbackSrc) {
                      e.currentTarget.src = lightboxData.fallbackSrc;
                    }
                  }}
                  className="max-h-[58vh] w-auto max-w-full object-contain mx-auto"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-white/10 pt-3">
                <div>
                  <span className="text-[10px] font-semibold tracking-widest uppercase text-[#F2B366]">
                    {lightboxData.subtitle}
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-normal text-white">
                    {lightboxData.title}
                  </h3>
                  <p className="text-xs text-white/80 mt-0.5">{lightboxData.note}</p>
                </div>

                {Array.isArray(lightboxData.palette) && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {lightboxData.palette.map((hex) => (
                      <span
                        key={hex}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/90"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        {hex}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
