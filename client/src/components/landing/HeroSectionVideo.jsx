import { useCallback, useEffect, useRef, useState } from "react";
import heroVideoPoster from "../../assets/hero-collage/hero-01-couple-meadow.webp";

/**
 * HeroSectionVideo.jsx
 *
 * Center-framed video player for the Hero Section editorial composition.
 * Plays Video 1 (hero-video-1.mp4 / IMG_2952.MOV) -> Video 2 (IMG_2953.MP4) -> Repeat infinitely.
 * Renders immediately with a crisp poster image so there is never a black or blurred initial frame.
 */

const LOCAL_HERO_VIDEOS = [
  {
    id: "hero-video-1",
    name: "Hero Video 1",
    primarySrc: "/hero-section-video/hero-video-1.mp4",
    fallbackSrc: "/hero-section-video/IMG_2952.MOV",
    type: "video/mp4"
  },
  {
    id: "hero-video-2",
    name: "Hero Video 2",
    primarySrc: "/hero-section-video/IMG_2953.MP4",
    fallbackSrc: "/hero-section-video/hero-video-2.mp4",
    type: "video/mp4"
  }
];

export default function HeroSectionVideo({
  overlayOpacity = 0.08,
  className = ""
}) {
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const videoRef0 = useRef(null);
  const videoRef1 = useRef(null);
  const videoRefs = [videoRef0, videoRef1];

  // Advance to next video sequentially: 0 -> 1 -> 0 -> 1...
  const handleVideoEnded = useCallback((endedIndex) => {
    const nextIndex = (endedIndex + 1) % LOCAL_HERO_VIDEOS.length;
    const nextVideoEl = videoRefs[nextIndex]?.current;

    if (nextVideoEl) {
      try {
        nextVideoEl.currentTime = 0;
        const playPromise = nextVideoEl.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay prevented by browser policy
          });
        }
      } catch {
        // Video switch error — will advance
      }
    }

    setActiveVideoIndex(nextIndex);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle video error gracefully
  const handleVideoError = useCallback((failedIndex) => {
    const videoEl = videoRefs[failedIndex]?.current;
    const fallback = LOCAL_HERO_VIDEOS[failedIndex]?.fallbackSrc;

    if (videoEl && fallback && !videoEl.src.includes(fallback)) {
      videoEl.src = fallback;
      videoEl.load();
      videoEl.play().catch(() => handleVideoEnded(failedIndex));
    } else {
      handleVideoEnded(failedIndex);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleVideoEnded]);

  // Initial autoplay and metadata preloading
  useEffect(() => {
    const currentEl = videoRefs[activeVideoIndex]?.current;
    if (currentEl) {
      currentEl.muted = true;
      currentEl.playsInline = true;
      const playPromise = currentEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    }

    const nextIndex = (activeVideoIndex + 1) % LOCAL_HERO_VIDEOS.length;
    const nextEl = videoRefs[nextIndex]?.current;
    if (nextEl) {
      nextEl.muted = true;
      nextEl.playsInline = true;
      nextEl.preload = "metadata";
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVideoIndex]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        borderRadius: "inherit",
        backgroundColor: "#263D2D"
      }}
      aria-hidden="true"
    >
      {LOCAL_HERO_VIDEOS.map((item, index) => {
        const isActive = activeVideoIndex === index;
        return (
          <video
            key={item.id}
            ref={videoRefs[index]}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
              opacity: isActive ? 1 : 0,
              zIndex: isActive ? 1 : 0,
              pointerEvents: "none",
              transition: "opacity 0.6s ease-in-out"
            }}
            src={item.primarySrc}
            poster={index === 0 ? heroVideoPoster : undefined}
            autoPlay={index === 0}
            muted
            playsInline
            preload={index === 0 ? "auto" : "metadata"}
            onEnded={() => handleVideoEnded(index)}
            onError={() => handleVideoError(index)}
          >
            <source src={item.primarySrc} type={item.type} />
            <source src={item.fallbackSrc} type="video/mp4" />
          </video>
        );
      })}

      {/* Very subtle overlay */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(0, 0, 0, 1)",
          opacity: overlayOpacity,
          pointerEvents: "none",
          zIndex: 10
        }}
      />
    </div>
  );
}
