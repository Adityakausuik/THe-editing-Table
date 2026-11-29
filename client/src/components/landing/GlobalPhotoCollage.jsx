import { useState, useEffect, useMemo } from "react";
import { m } from "framer-motion";
import photo1 from "../../assets/global-showcase/photo-1-veil.jpg";
import photo2 from "../../assets/global-showcase/photo-2-bridal-party.jpg";
import photo3 from "../../assets/global-showcase/photo-3-ceremony.jpg";
import photo4 from "../../assets/global-showcase/photo-4-royal-arch.jpg";

/**
 * Editorial Photography Collage Dataset
 * Matches the 4 photographs provided by the user, ordered to match reference image (media_1795932018473_86b6e653.jpg):
 * - Slot 0: Top-Left: photo1 (Fine-art outdoor wedding portrait with romantic veil)
 * - Slot 1: Top-Right: photo2 (Bridal party celebration in soft champagne/pink tones)
 * - Slot 2: Bottom-Left: photo4 (Royal architectural archway wedding nuptials)
 * - Slot 3: Bottom-Right: photo3 (Traditional Indian royal wedding ceremony with petal bowl)
 */
const DEFAULT_COLLAGE_PHOTOS = [
  {
    id: "p1-veil",
    src: photo1,
    title: "Jashan & Jasdeep",
    country: "Switzerland",
    city: "ZURICH",
    countryCode: "ch",
    alt: "Fine-art outdoor wedding portrait with romantic veil in nature"
  },
  {
    id: "p2-bridal",
    src: photo2,
    title: "The Mayfair Bridal Party",
    country: "United Kingdom",
    city: "LONDON",
    countryCode: "gb",
    alt: "Bridal party celebration in soft champagne, peach and pearl tones"
  },
  {
    id: "p4-archway",
    src: photo4,
    title: "The Royal Archway Nuptials",
    country: "Canada",
    city: "TORONTO",
    countryCode: "ca",
    alt: "Royal architectural archway wedding nuptials with floral adornment"
  },
  {
    id: "p3-ceremony",
    src: photo3,
    title: "Heritage Anand Karaj",
    country: "India",
    city: "CHANDIGARH",
    countryCode: "in",
    alt: "Traditional Indian royal wedding ceremony with petal bowl"
  }
];

/**
 * 4 Slot Layout definitions creating an artistic, overlapping collage
 * exactly matching reference image (media_1795932018473_86b6e653.jpg).
 * Resembles printed photographs naturally pasted onto textured wall with subtle realistic drop shadows.
 */
const COLLAGE_SLOTS = [
  {
    // Slot 0: Top-Left (blurred couple outdoors / veil)
    className: "top-0 left-0 w-[56%] h-[200px] sm:h-[240px] md:h-[265px]",
    rotation: -2.8,
    zIndex: 20,
    shadow: "shadow-[0_16px_36px_-6px_rgba(25,35,22,0.22),0_4px_12px_rgba(25,35,22,0.10)]"
  },
  {
    // Slot 1: Top-Right (reception / bridal party in pink/champagne tones)
    className: "top-1 sm:top-2 right-0 w-[49%] h-[220px] sm:h-[260px] md:h-[285px]",
    rotation: 2.2,
    zIndex: 30,
    shadow: "shadow-[0_18px_38px_-6px_rgba(25,35,22,0.25),0_6px_14px_rgba(25,35,22,0.12)]"
  },
  {
    // Slot 2: Bottom-Left (ceremony under archway)
    className: "bottom-0 left-2 sm:left-3 w-[50%] h-[185px] sm:h-[220px] md:h-[245px]",
    rotation: -0.8,
    zIndex: 10,
    shadow: "shadow-[0_14px_30px_-6px_rgba(25,35,22,0.18),0_4px_10px_rgba(25,35,22,0.08)]"
  },
  {
    // Slot 3: Bottom-Right (ceremony around petal bowl)
    className: "bottom-2 sm:bottom-3 right-1 sm:right-2 w-[54%] h-[195px] sm:h-[230px] md:h-[255px]",
    rotation: 2.4,
    zIndex: 25,
    shadow: "shadow-[0_16px_34px_-6px_rgba(25,35,22,0.22),0_5px_12px_rgba(25,35,22,0.10)]"
  }
];

export default function GlobalPhotoCollage({
  activeLocation,
  onPhotoClick,
  rotationIndex = 0,
  isPaused = false,
  cmsPhotos = null
}) {
  const [internalOffset, setInternalOffset] = useState(0);
  const [hoveredId, setHoveredId] = useState(null);

  // Dynamic photo management: combine CMS photos or fallback to DEFAULT_COLLAGE_PHOTOS
  const basePhotos = useMemo(() => {
    if (Array.isArray(cmsPhotos) && cmsPhotos.length >= 4) {
      return cmsPhotos.slice(0, 4).map((p, idx) => ({
        id: p.id || p._id || `cms-${idx}`,
        src: p.src || p.imageUrl || p.coverImage || p.heroImage || DEFAULT_COLLAGE_PHOTOS[idx].src,
        title: p.title || p.brandName || DEFAULT_COLLAGE_PHOTOS[idx].title,
        country: p.country || DEFAULT_COLLAGE_PHOTOS[idx].country,
        city: p.city || DEFAULT_COLLAGE_PHOTOS[idx].city,
        countryCode: p.countryCode || DEFAULT_COLLAGE_PHOTOS[idx].countryCode,
        alt: p.alt || p.title || DEFAULT_COLLAGE_PHOTOS[idx].alt
      }));
    }
    return DEFAULT_COLLAGE_PHOTOS;
  }, [cmsPhotos]);

  // Reorder photos to highlight active location when changed
  const orderedPhotos = useMemo(() => {
    if (!activeLocation?.country) return basePhotos;

    const countryName = activeLocation.country.toLowerCase();
    const primaryIdx = basePhotos.findIndex(
      (p) =>
        p.country?.toLowerCase() === countryName ||
        p.countryCode?.toLowerCase() === activeLocation.countryCode?.toLowerCase()
    );

    if (primaryIdx === -1) return basePhotos;

    // Shift array so the active country photo sits at index 0 (Top-Left)
    return [
      ...basePhotos.slice(primaryIdx),
      ...basePhotos.slice(0, primaryIdx)
    ];
  }, [activeLocation, basePhotos]);

  // Synchronize internal rotation with parent rotationIndex
  useEffect(() => {
    setInternalOffset(rotationIndex % 4);
  }, [rotationIndex]);

  // Clockwise placement: each photo maps to a slot shifted by internalOffset
  const slotAssignments = useMemo(() => {
    return orderedPhotos.slice(0, 4).map((photo, i) => {
      const slotIndex = (i + internalOffset) % 4;
      return {
        photo,
        slot: COLLAGE_SLOTS[slotIndex],
        slotIndex
      };
    });
  }, [orderedPhotos, internalOffset]);

  return (
    <div className="w-full flex flex-col items-center select-none">
      {/* ================= COLLAGE FRAME ================= */}
      {/* 
        Container sized to hold the overlapping borderless photographs naturally
        with realistic drop shadows and safe clearance from the globe.
        Matches reference mockup (media_1795932018473_86b6e653.jpg).
      */}
      <div className="relative w-full max-w-[500px] sm:max-w-[530px] h-[370px] sm:h-[430px] md:h-[470px] lg:h-[490px] mx-auto">
        {slotAssignments.map(({ photo, slot }) => {
          const isHovered = hoveredId === photo.id;

          return (
            <m.div
              key={photo.id}
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: isHovered ? 1.03 : 1 }}
              transition={{
                layout: { duration: 0.75, ease: [0.25, 1, 0.5, 1] },
                opacity: { duration: 0.5 }
              }}
              onMouseEnter={() => setHoveredId(photo.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onPhotoClick?.(photo)}
              style={{
                rotate: isHovered ? 0 : `${slot.rotation}deg`,
                zIndex: isHovered ? 50 : slot.zIndex
              }}
              className={`absolute cursor-pointer transition-shadow duration-300 ${slot.className} ${slot.shadow} group`}
            >
              {/* Borderless photograph with natural subtle cut edges */}
              <div className="relative w-full h-full overflow-hidden rounded-[1.5px] bg-[#E7E2D8]">
                <img
                  src={photo.src}
                  alt={photo.alt || photo.title || "Showcase collaboration photograph"}
                  loading="lazy"
                  className="w-full h-full object-cover object-center filter saturate-[1.03] contrast-[1.02] transition-transform duration-500 ease-out group-hover:scale-105"
                />

                {/* Subtle photographic emulsion sheen reflection */}
                <div
                  className="absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/10 pointer-events-none opacity-50 group-hover:opacity-20 transition-opacity duration-300"
                  aria-hidden="true"
                />
              </div>
            </m.div>
          );
        })}
      </div>
    </div>
  );
}
