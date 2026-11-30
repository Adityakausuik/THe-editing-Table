import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import HeroSectionVideo from "./HeroSectionVideo.jsx";
import HeroFloatingGallery from "./HeroFloatingGallery.jsx";
import heroWallTexture from "../../assets/hero-wall-texture.webp";

/**
 * The Editing Table – Editorial Hero Section v2.
 * Exact reproduction of user's reference design (media_1795975280248_39b1882b.jpg):
 * - Light green embossed plaster wall texture background
 * - Top line: "You Shoot" (giant italic serif)
 * - Bottom line: "We Edit" (giant italic serif)
 * - Centered horizontal video frame
 * - Asymmetric editorial photo collage clustered around the video
 * - Initial load: Headline appears first, then photos unfold with staggered depth
 * - Scroll-driven 3D scrub: Scrolling down opens the collage outward in 3D; scrolling up folds it back
 */

const CSS = `@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400;1,500;1,600;1,700&family=Manrope:wght@400;500;600;700&display=swap');
.et-hero{
  --pad:clamp(16px,4vw,48px);
  box-sizing:border-box;
  padding-top:env(safe-area-inset-top,0px);
  padding-bottom:env(safe-area-inset-bottom,0px);
  position:relative;
  margin:0;
  min-height:190svh;
  color:#283C28;
  font-family:'Manrope',system-ui,sans-serif;
  background-color:#d5e2d1;
}
.et-hero *,.et-hero *::before,.et-hero *::after{box-sizing:inherit}

/* Raised plaster wall texture background with authentic light-green editorial tone */
.hero-wall-bg{
  position:absolute;inset:0;
  background-size:cover;background-position:center;background-repeat:no-repeat;
  opacity:0.65;
  mix-blend-mode:luminosity;
  z-index:0;
}
.hero-wall-tint{
  position:absolute;inset:0;
  background:radial-gradient(ellipse 85% 75% at 50% 35%,rgba(226,238,222,0.85) 0%,rgba(210,226,206,0.92) 55%,rgba(196,215,192,0.95) 100%);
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

/* Giant Editorial Typography — "You Shoot" (top) / "We Edit" (bottom) */
.hero-title-slot{
  position:absolute;
  left:0;right:0;width:100%;
  display:flex;
  justify-content:center;
  pointer-events:none;
  user-select:none;
  z-index:2;
}
.hero-title-slot-top{
  top:50%;
  transform:translateY(calc(-50% - clamp(128px, 18vh, 205px)));
}
.hero-title-slot-bottom{
  top:50%;
  transform:translateY(calc(-50% + clamp(128px, 18vh, 205px)));
}

.hero-title-line{
  width:100%;
  text-align:center;
  font-family:'Playfair Display',Georgia,serif;
  font-style:italic;
  font-weight:500;
  font-size:clamp(3.8rem,11.5vw,11.2rem);
  line-height:0.92;
  letter-spacing:-0.015em;
  color:#293F2B;
  text-shadow:0 2px 14px rgba(35,55,37,0.12);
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

@media (max-width:1023px){
  .hero-title-line{
    font-size:clamp(3.4rem,12vw,7.2rem);
  }
  .hero-center-video{
    width:clamp(250px,44vw,400px);
  }
  .hero-title-slot-top{
    transform:translateY(calc(-50% - clamp(120px, 17vh, 180px)));
  }
  .hero-title-slot-bottom{
    transform:translateY(calc(-50% + clamp(115px, 16.5vh, 175px)));
  }
}

@media (max-width:640px){
  .et-hero{
    min-height:170svh;
  }
  .hero{
    height:100svh;
    min-height:560px;
  }
  .hero-title-line{
    font-size:clamp(2.8rem,13.5vw,4.8rem);
  }
  .hero-title-slot-top{
    transform:translateY(calc(-50% - clamp(95px, 15vh, 140px)));
  }
  .hero-title-slot-bottom{
    transform:translateY(calc(-50% + clamp(90px, 14.5vh, 135px)));
  }
  .hero-center-video{
    width:clamp(210px,58vw,280px);
  }
}

@media (max-width:360px){
  .hero-title-line{
    font-size:clamp(2.7rem,14vw,3.6rem);
  }
}

@media (prefers-reduced-motion:reduce){
  .et-hero{min-height:auto}
  .hero{position:relative;height:auto;min-height:74svh}
  .animate-slide-rise,.animate-slide-fade{animation:none}
}`;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function HeroSection() {
  const heroTrackRef = useRef(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [heroSlides, setHeroSlides] = useState([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewportTier, setViewportTier] = useState("desktop");

  // Responsive viewport tier
  useEffect(() => {
    const updateTier = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const next = w < 640 ? "mobile" : w < 1024 ? "tablet" : w < 1360 || h < 800 ? "laptop" : "desktop";
      setViewportTier((prev) => (prev === next ? prev : next));
    };
    updateTier();
    window.addEventListener("resize", updateTier, { passive: true });
    return () => window.removeEventListener("resize", updateTier);
  }, []);

  // Scroll-linked progress driving the scattered photo choreography
  const { scrollYProgress } = useScroll({
    target: heroTrackRef,
    offset: ["start start", "end end"]
  });

  const springProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 28,
    mass: 0.25,
    restDelta: 0.0005
  });

  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  // Parallax subtle scaling on headlines as user scrolls
  const titleTopY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [0, -50]);
  const titleBottomY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [0, 50]);
  const titleOpacity = useTransform(motionProgress, [0, 0.7, 1], shouldReduceMotion ? [1, 1, 1] : [1, 0.8, 0]);

  // Video container transform during scroll
  const videoScale = useTransform(motionProgress, [0, 0.45, 1], shouldReduceMotion ? [1, 1, 1] : [1, 1.05, 0.9]);
  const videoOpacity = useTransform(motionProgress, [0, 0.75, 1], shouldReduceMotion ? [1, 1, 1] : [1, 0.85, 0]);

  // Fetch published hero slides from Neon PostgreSQL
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

  // 5-Second Carousel Auto-Rotation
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
    <div
      ref={heroTrackRef}
      className="et-hero"
    >
      <style>{CSS}</style>

      {/* Raised Plaster Wall Texture Background — covers the entire scroll track */}
      <div
        className="hero-wall-bg"
        style={{ backgroundImage: `url(${heroWallTexture})` }}
        aria-hidden="true"
      />
      <div className="hero-wall-tint" aria-hidden="true" />

      <main className="hero">
        <div className="hero-stage">
          {/* Top Line: "You Shoot" — appears first on page load */}
          {!activeSlide && (
            <div className="hero-title-slot hero-title-slot-top">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: -24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="hero-title-line"
                style={{ y: titleTopY, opacity: titleOpacity }}
              >
                You Shoot
              </motion.div>
            </div>
          )}

          {/* Bottom Line: "We Edit" — appears with slight delay on page load */}
          {!activeSlide && (
            <div className="hero-title-slot hero-title-slot-bottom">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="hero-title-line"
                style={{ y: titleBottomY, opacity: titleOpacity }}
              >
                We Edit
              </motion.div>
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

          {/* Center-Framed Video — anchored dead center in CSS */}
          <div className="hero-center-video-anchor">
            <motion.div
              className="hero-center-video"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              style={{ scale: videoScale, opacity: videoOpacity }}
            >
              <HeroSectionVideo overlayOpacity={0.05} />
            </motion.div>
          </div>

          {/* Scroll-Driven Scattered 3D Editorial Photography Layer */}
          <HeroFloatingGallery
            viewportTier={viewportTier}
            motionProgress={motionProgress}
            heroTrackRef={heroTrackRef}
          />
        </div>
      </main>
    </div>
  );
}
