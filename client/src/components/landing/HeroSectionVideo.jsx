import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Independent single-frame muted inline video player for the Hero Section.
 * Each frame manages its own DOM ref, autoplay/visibility playback, and fallback
 * cleanly without affecting any sibling video frame.
 */
export default function HeroSectionVideo({
  primarySrc,
  mobileSrc,
  poster,
  fallbackSrc,
  title = "Hero editorial reel",
  preload = "auto",
  startOffsetSeconds = 0,
  frameId,
  className = ""
}) {
  const videoRef = useRef(null);
  const visibleRef = useRef(false);
  const appliedOffsetRef = useRef(false);
  const [currentSrc, setCurrentSrc] = useState(null);
  const selectedSrc = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
    ? mobileSrc || primarySrc
    : primarySrc;

  useEffect(() => {
    setCurrentSrc(null);
    appliedOffsetRef.current = false;
  }, [selectedSrc]);

  const attemptPlay = useCallback(() => {
    const el = videoRef.current;
    if (!el || !visibleRef.current || !el.getAttribute("src")) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.pause();
      return;
    }
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    el.loop = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Autoplay restricted on battery saver / browser policy
      });
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (!appliedOffsetRef.current && startOffsetSeconds > 0 && Number.isFinite(el.duration) && el.duration > startOffsetSeconds + 1) {
      appliedOffsetRef.current = true;
      try {
        el.currentTime = startOffsetSeconds;
      } catch {
        // Ignore seek failure prior to buffer readiness
      }
    }
    attemptPlay();
  }, [attemptPlay, startOffsetSeconds]);

  const handleError = useCallback(() => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    }
  }, [currentSrc, fallbackSrc]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return undefined;

    let idleId;
    let timer;
    let disposed = false;
    const cancelScheduled = () => {
      if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
      window.clearTimeout(timer);
      idleId = undefined;
    };
    const activate = () => {
      if (disposed || !visibleRef.current ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          window.navigator.connection?.saveData) return;
      const start = () => {
        idleId = undefined;
        if (!disposed && visibleRef.current) setCurrentSrc((src) => src || selectedSrc);
      };
      // Posters can paint without competing with the video downloads. Wait for
      // the document, then let the browser schedule decorative playback.
      if (document.readyState !== "complete") return;
      cancelScheduled();
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(start, { timeout: 1500 });
      else timer = window.setTimeout(start, 0);
    };
    window.addEventListener("load", activate);
    if (typeof IntersectionObserver === "undefined") {
      visibleRef.current = true;
      activate();
      return () => {
        disposed = true;
        visibleRef.current = false;
        cancelScheduled();
        window.removeEventListener("load", activate);
        el.pause();
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = Boolean(entries[0]?.isIntersecting);
        if (visibleRef.current) {
          activate();
          attemptPlay();
        } else {
          cancelScheduled();
          el.pause();
        }
      },
      { threshold: 0.05, rootMargin: "160px 0px" }
    );
    observer.observe(el);

    return () => {
      disposed = true;
      visibleRef.current = false;
      cancelScheduled();
      window.removeEventListener("load", activate);
      observer.disconnect();
      el.pause();
    };
  }, [attemptPlay, selectedSrc]);

  useEffect(() => {
    if (currentSrc) attemptPlay();
  }, [currentSrc, attemptPlay]);

  return (
    <div
      data-testid={frameId ? `hero-video-wrapper-${frameId}` : "hero-video-wrapper"}
      className={`relative w-full h-full overflow-hidden bg-[#18241A] ${className}`}
      role="group"
      aria-label={title}
    >
      <video
        ref={videoRef}
        data-testid={frameId ? `hero-video-el-${frameId}` : "hero-video-el"}
        data-primary-src={primarySrc}
        src={currentSrc}
        poster={poster}
        loop
        muted
        playsInline
        preload={preload}
        onLoadedMetadata={handleLoadedMetadata}
        onCanPlay={attemptPlay}
        onError={handleError}
        className="block w-full h-full object-cover object-center pointer-events-none select-none"
      />
    </div>
  );
}
