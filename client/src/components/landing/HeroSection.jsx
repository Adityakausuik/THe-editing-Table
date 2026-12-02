import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import HeroSectionVideo from "./HeroSectionVideo.jsx";
import HeroFloatingGallery, { computeHeroLayout, getHeroScrubDistance } from "./HeroFloatingGallery.jsx";
import heroWallTexture from "../../assets/hero-wall-texture.webp";

gsap.registerPlugin(ScrollTrigger);

/**
 * The Editing Table – Independent Editorial Hero Section.
 * Strictly isolated from Global Reach & Collaborations:
 * - Light green/grey embossed plaster wall texture background
 * - Centered horizontal video frame
 * - 6-photo asymmetric 3D collage (HeroFloatingGallery)
 * - Unified single-line headline "You Shoot. We Edit." directly below collage
 * - Independent one-time page-load reveal & scoped ScrollTrigger scrub timeline
 */

const CSS = `@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400;1,500;1,600;1,700&family=Manrope:wght@400;500;600;700&display=swap');
.et-hero{
  --pad:clamp(16px,4vw,48px);
  box-sizing:border-box;
  padding-top:env(safe-area-inset-top,0px);
  padding-bottom:env(safe-area-inset-bottom,0px);
  position:relative;
  z-index:1;
  margin:0 0 calc(-1 * max(100svh,600px)) 0;
  min-height:calc(148svh + max(100svh,600px));
  overflow-x:clip;
  color:#18221a;
  font-family:'Manrope',system-ui,sans-serif;
  background-color:#eae9e5;
}
.et-hero *,.et-hero *::before,.et-hero *::after{box-sizing:inherit}

/* Light Green/Grey Raised Plaster Wall Texture */
.hero-wall-bg{
  position:absolute;inset:0;
  background-size:cover;background-position:center;background-repeat:no-repeat;
  opacity:0.92;
  z-index:0;
}
.hero-wall-tint{
  position:absolute;inset:0;
  background:radial-gradient(ellipse 90% 80% at 50% 40%,rgba(255,255,255,0.45) 0%,rgba(240,239,235,0.2) 60%,rgba(215,214,208,0.38) 100%);
  pointer-events:none;
  z-index:1;
}

.hero{
  position:sticky;
  top:0;
  overflow:hidden;
  height:100svh;
  min-height:600px;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:0;
  text-align:center;
  z-index:2;
}

/* Container holding the full editorial composition */
.hero-stage{
  position:relative;
  width:100%;
  height:100%;
  max-width:1600px;
  margin:0 auto;
  overflow:hidden;
  display:flex;
  align-items:center;
  justify-content:center;
}

/* Unified Single-Line Editorial Typography — "YOU SHOOT. WE EDIT." directly below collage */
.hero-title-slot{
  position:absolute;
  left:0;right:0;width:100%;
  display:flex;
  justify-content:center;
  pointer-events:none;
  user-select:none;
  z-index:3;
  top:50%;
  transform:translateY(calc(-50% + 286px));
}

.hero-title-line{
  width:100%;
  text-align:center;
  font-family:'Playfair Display',Georgia,serif;
  font-style:italic;
  font-weight:500;
  text-transform:uppercase;
  font-size:clamp(2.4rem,7.6vw,7.75rem);
  line-height:1.02;
  letter-spacing:-0.01em;
  white-space:nowrap;
  padding:0 clamp(14px,3vw,36px);
  perspective:900px;
}

.hero-title-group{
  display:inline;
}

.hero-title-word{
  display:inline-block;
  will-change:transform,opacity;
  transform-origin:50% 65%;
}

.hero-word-shoot{
  color:rgba(255,255,255,0.96);
  text-shadow:0 2px 22px rgba(28,36,30,0.22),0 1px 4px rgba(20,28,22,0.14);
}

.hero-word-edit{
  color:rgba(150,158,151,0.92);
  text-shadow:0 1px 10px rgba(255,255,255,0.34),0 2px 16px rgba(30,38,32,0.10);
}

/* Center Video Anchor — always 100% mathematically centered in stage */
.hero-center-video-anchor{
  position:absolute;
  top:50%;left:50%;
  transform:translate(-50%,-50%);
  z-index:5;
  display:flex;
  align-items:center;
  justify-content:center;
  pointer-events:auto;
}

.hero-center-video{
  position:relative;
  width:clamp(280px,33.4vw,500px);
  aspect-ratio:16/9;
  border-radius:4px;
  overflow:hidden;
  box-shadow:0 22px 52px -10px rgba(18,28,19,0.42),0 8px 22px rgba(18,28,19,0.2);
  background-color:#18241A;
}

/* Multi-Slide Carousel Styles (kept for CMS slides if published) */
.slide-stage {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 0 clamp(8px, 2vw, 24px);
  position: relative;
  z-index: 15;
  max-width: 980px;
}

.slide-eyebrow {
  margin-bottom: clamp(8px, 1.4vw, 16px);
}
.slide-eyebrow span {
  display: inline-block;
  font-family: 'Manrope', system-ui, sans-serif;
  font-size: clamp(0.72rem, 1.1vw, 0.88rem);
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #526B55;
  background: rgba(82, 107, 85, 0.08);
  border: 1px solid rgba(82, 107, 85, 0.2);
  padding: 0.32em 1.25em;
  border-radius: 9999px;
  backdrop-filter: blur(8px);
}

.slide-title-wrapper {
  max-width: 940px;
  margin: 0 auto;
}

.slide-title {
  margin: 0;
  padding: 0;
  font-family: 'Playfair Display', Georgia, serif;
  font-size: clamp(1.9rem, 4.8vw, 4.2rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.015em;
  color: #263D2D;
  text-align: center;
}

.slide-subtitle {
  max-width: 680px;
  margin: clamp(10px, 1.8vw, 18px) auto 0;
}
.slide-subtitle p {
  margin: 0;
  font-family: 'Manrope', system-ui, sans-serif;
  font-size: clamp(0.92rem, 1.6vw, 1.18rem);
  line-height: 1.55;
  font-weight: 500;
  color: #5f6f58;
}

.slide-cta {
  margin-top: clamp(18px, 2.6vw, 28px);
}

.slide-cta-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: 'Manrope', system-ui, sans-serif;
  font-size: clamp(0.85rem, 1.2vw, 0.98rem);
  font-weight: 600;
  color: #ffffff;
  background-color: #263D2D;
  padding: clamp(10px, 1.3vw, 13px) clamp(22px, 2.8vw, 32px);
  border-radius: 9999px;
  text-decoration: none;
  box-shadow: 0 4px 14px rgba(38, 61, 45, 0.25);
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-cta-button:hover {
  background-color: #1a2b20;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(38, 61, 45, 0.35);
}

/* 5s Carousel Indicators */
.slide-indicators {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: clamp(22px, 3.2vw, 36px);
  z-index: 3;
}

.indicator-dot {
  position: relative;
  height: 8px;
  width: 8px;
  border-radius: 9999px;
  background: rgba(38, 61, 45, 0.25);
  border: none;
  padding: 0;
  cursor: pointer;
  transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}
.indicator-dot.active {
  width: 28px;
  background: #263D2D;
}
.indicator-dot:hover:not(.active) {
  background: rgba(38, 61, 45, 0.55);
}

/* Slide Transition Animations */
.animate-slide-rise {
  animation: slideRise 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.animate-slide-fade {
  animation: slideFade 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes slideRise {
  from { opacity: 0; transform: translateY(16px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes slideFade {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width:1360px){
  .hero-title-slot{
    transform:translateY(calc(-50% + 240px));
  }
  .hero-title-line{
    font-size:clamp(2.2rem,6.7vw,5.6rem);
  }
}

@media (max-width:1023px){
  .hero-title-slot{
    transform:translateY(calc(-50% + 188px));
  }
  .hero-title-line{
    font-size:clamp(2.1rem,7.2vw,4.4rem);
  }
  .hero-center-video{
    width:clamp(250px,44vw,400px);
  }
}

@media (max-width:639px){
  .et-hero{
    min-height:calc(142svh + max(100svh,540px));
    margin-bottom:calc(-1 * max(100svh,540px));
  }
  .hero{
    height:100svh;
    min-height:540px;
  }
  .hero-title-line{
    white-space:normal;
    line-height:1.04;
  }
  .hero-title-group{
    display:block;
  }
}

@media (prefers-reduced-motion:reduce){
  .et-hero{min-height:auto;margin-bottom:0}
  .hero{position:relative;height:auto;min-height:85svh}
  .animate-slide-rise,.animate-slide-fade{animation:none}
}`;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const HERO_HEADLINE_WORDS = [
  { text: "YOU", toneClass: "hero-word-shoot" },
  { text: "SHOOT.", toneClass: "hero-word-shoot" },
  { text: "WE", toneClass: "hero-word-edit" },
  { text: "EDIT.", toneClass: "hero-word-edit" }
];

export default function HeroSection() {
  const heroTrackRef = useRef(null);
  const heroHeadlineIntroRef = useRef(null);
  const heroHeadlineWordRefs = useRef([]);
  const heroHeadlineScrollRef = useRef(null);
  const heroVideoIntroRef = useRef(null);
  const heroVideoScrollRef = useRef(null);
  const hasPlayedIntroRef = useRef(false);

  const [heroSlides, setHeroSlides] = useState([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [heroLayout, setHeroLayout] = useState(() =>
    typeof window === "undefined"
      ? computeHeroLayout(1440, 900)
      : computeHeroLayout(window.innerWidth, window.innerHeight)
  );
  const viewportTier = heroLayout.tier;

  // Responsive viewport layout listener (updates smoothly on resize without replaying intro)
  useEffect(() => {
    const updateLayout = () => {
      const next = computeHeroLayout(window.innerWidth, window.innerHeight);
      setHeroLayout((prev) =>
        prev.videoW === next.videoW &&
        prev.centerShiftY === next.centerShiftY &&
        prev.titleFontPx === next.titleFontPx &&
        prev.titleOffsetFromCenter === next.titleOffsetFromCenter &&
        prev.tier === next.tier
          ? prev
          : next
      );
    };
    updateLayout();
    window.addEventListener("resize", updateLayout, { passive: true });
    return () => window.removeEventListener("resize", updateLayout);
  }, []);

  // 1. One-Time Initial Page Load Animation (Word-by-word headline appears FIRST before photos)
  useEffect(() => {
    if (typeof window === "undefined" || !heroTrackRef.current || hasPlayedIntroRef.current) return;
    hasPlayedIntroRef.current = true;

    const wordEls = heroHeadlineWordRefs.current.filter(Boolean);
    const reduced = prefersReducedMotion() || window.scrollY > 120;
    const ctx = gsap.context(() => {
      if (reduced) {
        if (heroHeadlineIntroRef.current) gsap.set(heroHeadlineIntroRef.current, { opacity: 1 });
        if (wordEls.length) gsap.set(wordEls, { opacity: 1, y: 0, z: 0, scale: 1 });
        if (heroVideoIntroRef.current) gsap.set(heroVideoIntroRef.current, { opacity: 1, scale: 1 });
        return;
      }

      if (wordEls.length) {
        gsap.fromTo(
          wordEls,
          { opacity: 0, y: 20, z: -18, scale: 0.965 },
          {
            opacity: 1,
            y: 0,
            z: 0,
            scale: 1,
            duration: 1.0,
            delay: 0.08,
            stagger: 0.14,
            ease: "power3.out",
            clearProps: "transform"
          }
        );
      } else if (heroHeadlineIntroRef.current) {
        gsap.fromTo(
          heroHeadlineIntroRef.current,
          { opacity: 0, y: 18, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.95, delay: 0.08, ease: "power3.out" }
        );
      }
      if (heroVideoIntroRef.current) {
        gsap.fromTo(
          heroVideoIntroRef.current,
          { opacity: 0, scale: 0.94 },
          { opacity: 1, scale: 1, duration: 0.75, delay: 0.22, ease: "power2.out" }
        );
      }
    }, heroTrackRef);

    return () => ctx.revert();
  }, [heroSlides.length]);

  // 2. Independent Scroll-Controlled Exit/Restore Timeline for Headline & Video (strictly scoped to heroTrackRef)
  useEffect(() => {
    if (typeof window === "undefined" || !heroTrackRef.current) return;

    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (reduced) {
        if (heroHeadlineScrollRef.current) gsap.set(heroHeadlineScrollRef.current, { clearProps: "all" });
        if (heroVideoScrollRef.current) gsap.set(heroVideoScrollRef.current, { clearProps: "all" });
        return;
      }

      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroTrackRef.current,
          start: "top top",
          end: () => `+=${getHeroScrubDistance()}`,
          scrub: 0.85,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (heroVideoScrollRef.current) {
              heroVideoScrollRef.current.style.pointerEvents = self.progress > 0.72 ? "none" : "auto";
            }
          }
        }
      });

      // Normalize timeline to full 0..1 Hero track duration
      heroTl.to({}, { duration: 1 }, 0);

      if (heroHeadlineScrollRef.current) {
        // Gentle text-only scroll parallax across Hero travel
        heroTl.fromTo(
          heroHeadlineScrollRef.current,
          { y: 0 },
          { y: -32, duration: 0.78, ease: "none" },
          0
        );
        // Smooth opacity & subtle depth scale fade cleanly reversed on upward scroll
        heroTl.fromTo(
          heroHeadlineScrollRef.current,
          { opacity: 1, scale: 1 },
          { opacity: 0, scale: 0.985, duration: 0.36, ease: "power1.inOut" },
          0.42
        );
      }

      if (heroVideoScrollRef.current) {
        heroTl.fromTo(
          heroVideoScrollRef.current,
          { scale: 1, opacity: 1 },
          { scale: 0.90, opacity: 0, duration: 0.44, ease: "power1.inOut" },
          0.54
        );
      }
    }, heroTrackRef);

    return () => ctx.revert();
  }, [heroSlides.length]);

  // Fetch published hero slides from backend CMS
  const fetchHeroSlides = useCallback(async () => {
    try {
      const res = await apiFetch("/api/v1/cms/hero-slides");
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        setHeroSlides(res.data);
      } else {
        setHeroSlides([]);
      }
    } catch {
      setHeroSlides([]);
    }
  }, []);

  // Initial load and live CMS subscriptions
  useEffect(() => {
    fetchHeroSlides();

    const unsubscribe = subscribeToCmsChanges((data) => {
      const key = data?.key;
      if (key === "hero-slides" || key === "hero") {
        fetchHeroSlides();
      }
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [fetchHeroSlides]);

  // 5-Second Carousel Auto-Rotation for CMS slides when published
  useEffect(() => {
    if (heroSlides.length <= 1 || isPaused || prefersReducedMotion()) return;

    const timer = window.setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [heroSlides.length, isPaused, currentSlideIndex]);

  const activeSlide = heroSlides.length > 0
    ? heroSlides[currentSlideIndex % heroSlides.length]
    : null;

  return (
    <section
      id="hero-section"
      ref={heroTrackRef}
      aria-label="Hero Showcase — You Shoot. We Edit."
      className="et-hero"
    >
      <style>{CSS}</style>

      {/* Raised Plaster Wall Texture Background — covers the entire Hero track */}
      <div
        className="hero-wall-bg"
        style={{ backgroundImage: `url(${heroWallTexture})` }}
        aria-hidden="true"
      />
      <div className="hero-wall-tint" aria-hidden="true" />

      <div className="hero">
        <div className="hero-stage">
          {/* Unified Headline positioned cleanly below the complete collage */}
          {!activeSlide && (
            <div
              className="hero-title-slot"
              style={{
                top: `calc(50% + ${heroLayout.centerShiftY + heroLayout.titleOffsetFromCenter}px)`,
                transform: "translateY(-50%)"
              }}
            >
              <div ref={heroHeadlineScrollRef} className="w-full">
                <div
                  ref={heroHeadlineIntroRef}
                  className="hero-title-line"
                  style={{ fontSize: `${heroLayout.titleFontPx}px` }}
                  aria-label="YOU SHOOT. WE EDIT."
                >
                  <span className="hero-title-group">
                    {HERO_HEADLINE_WORDS.slice(0, 2).map((word, idx) => (
                      <span key={word.text}>
                        {idx > 0 ? " " : null}
                        <span
                          ref={(el) => {
                            heroHeadlineWordRefs.current[idx] = el;
                          }}
                          className={`hero-title-word ${word.toneClass}`}
                        >
                          {word.text}
                        </span>
                      </span>
                    ))}
                  </span>{" "}
                  <span className="hero-title-group">
                    {HERO_HEADLINE_WORDS.slice(2, 4).map((word, idx) => (
                      <span key={word.text}>
                        {idx > 0 ? " " : null}
                        <span
                          ref={(el) => {
                            heroHeadlineWordRefs.current[idx + 2] = el;
                          }}
                          className={`hero-title-word ${word.toneClass}`}
                        >
                          {word.text}
                        </span>
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* CMS Slide Carousel (when slides are published) */}
          {activeSlide && (
            <div
              className="slide-stage"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={() => setIsPaused(true)}
              onTouchEnd={() => setIsPaused(false)}
            >
              {activeSlide.eyebrow && (
                <div className="slide-eyebrow animate-slide-fade" key={`eyebrow-${activeSlide._id || currentSlideIndex}`}>
                  <span>{activeSlide.eyebrow}</span>
                </div>
              )}

              <div className="slide-title-wrapper animate-slide-rise" key={`title-${activeSlide._id || currentSlideIndex}`}>
                <h1 className="slide-title">
                  {activeSlide.title}
                </h1>
              </div>

              {activeSlide.subtitle && (
                <div className="slide-subtitle animate-slide-fade" key={`sub-${activeSlide._id || currentSlideIndex}`}>
                  <p>{activeSlide.subtitle}</p>
                </div>
              )}

              {activeSlide.ctaText && (
                <div className="slide-cta animate-slide-rise" key={`cta-${activeSlide._id || currentSlideIndex}`}>
                  <Link
                    to={activeSlide.ctaLink || "/contact"}
                    className="slide-cta-button"
                  >
                    <span>{activeSlide.ctaText}</span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>
              )}

              {heroSlides.length > 1 && (
                <nav className="slide-indicators" aria-label="Hero Slide Carousel Controls">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={slide._id || idx}
                      type="button"
                      onClick={() => {
                        setCurrentSlideIndex(idx);
                      }}
                      className={`indicator-dot ${idx === currentSlideIndex % heroSlides.length ? "active" : ""}`}
                      aria-label={`Go to slide ${idx + 1}: ${slide.title || "Hero slide"}`}
                      aria-current={idx === currentSlideIndex % heroSlides.length ? "true" : undefined}
                    />
                  ))}
                </nav>
              )}
            </div>
          )}

          {/* Center-Framed Video — anchored proportionally inside Hero composition */}
          <div
            className="hero-center-video-anchor"
            style={{ top: `calc(50% + ${heroLayout.centerShiftY}px)` }}
          >
            <div ref={heroVideoScrollRef}>
              <div
                ref={heroVideoIntroRef}
                className="hero-center-video"
                style={{ width: `${heroLayout.videoW}px` }}
              >
                <HeroSectionVideo overlayOpacity={0.05} />
              </div>
            </div>
          </div>

          {/* Scroll-Driven Scattered 3D Editorial Photography Layer (Strictly Isolated to Hero) */}
          <HeroFloatingGallery
            viewportTier={viewportTier}
            heroTrackRef={heroTrackRef}
            heroLayout={heroLayout}
          />
        </div>
      </div>
    </section>
  );
}
