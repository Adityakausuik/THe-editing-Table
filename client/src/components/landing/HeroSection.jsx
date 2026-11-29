import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { apiFetch, subscribeToCmsChanges } from "../../lib/api.js";
import HeroSectionVideo from "./HeroSectionVideo.jsx";
import HeroFloatingGallery from "./HeroFloatingGallery.jsx";
import heroWallTexture from "../../assets/hero-wall-texture.webp";

/**
 * The Editing Table – Editorial Hero Section v2.
 * Embossed plaster wall-texture background with centered editorial typography,
 * center-framed video, and asymmetric scroll-driven editorial photo collage.
 */

const CSS = `@import url('https://fonts.googleapis.com/css2?family=Alex+Brush&family=Playfair+Display:ital,wght@0,700;0,800;0,900;1,700;1,800&family=Cormorant+Garamond:wght@600;700&family=Manrope:wght@400;500;600;700&display=swap');
.et-hero{
  --ink:#263D2D; --muted:#5f6f58; --moss:#526B55;
  --pad:clamp(12px,3vw,32px);
  box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);
  position:relative;
}
.et-hero *,.et-hero *::before,.et-hero *::after{box-sizing:inherit}
.et-hero{
  margin:0;min-height:190svh;position:relative;
  color:var(--ink);font-family:'Manrope',system-ui,sans-serif;
  background-color:#dfe6dc;
}

/* Raised plaster wall texture background covering entire scroll track */
.hero-wall-bg{
  position:absolute;inset:0;
  background-size:cover;background-position:center;background-repeat:no-repeat;
  z-index:0;
}
/* Subtle light-green atmospheric tint preserving full embossed plaster relief */
.hero-wall-tint{
  position:absolute;inset:0;
  background:radial-gradient(ellipse 80% 70% at 50% 35%,rgba(232,240,228,0.28) 0%,rgba(204,220,198,0.34) 100%);
  mix-blend-mode:multiply;
  pointer-events:none;
  z-index:1;
}

.hero{
  position:sticky;
  top:0;
  overflow:hidden;
  height:100svh;
  min-height:620px;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:calc(64px + clamp(10px,2vh,22px)) 0 clamp(16px,2.5vh,32px) 0;
  text-align:center;
  z-index:2;
}

/* Container holding the full editorial composition */
.hero-composition{
  position:relative;
  width:100%;
  max-width:1280px;
  height:100%;
  display:flex;
  align-items:center;
  justify-content:center;
  margin:0 auto;
}

/* Editorial typography — cleanly centered above the central video, never clipped */
.hero-editorial-text{
  position:absolute;
  top:clamp(74px,11vh,112px);
  left:0;
  right:0;
  margin:0 auto;
  z-index:12;
  text-align:center;
  pointer-events:none;
  width:100%;
  max-width:1080px;
  padding:0 var(--pad);
}

h1.fallback-h1{
  margin:0;
  padding:0;
  display:flex;
  align-items:baseline;
  justify-content:center;
  flex-wrap:wrap;
  gap:0 clamp(0.14em,1.4vw,0.28em);
  font-weight:400;
  line-height:1.06;
  text-align:center;
}

.script{
  font-family:'Alex Brush',cursive;
  font-size:clamp(2.5rem,6.4vw,5.4rem);
  font-weight:400;
  display:inline-block;
  transform:rotate(-3deg);
  transform-origin:85% 65%;
  margin-right:-0.05em;
  line-height:0.92;
  color:#4b644e;
  text-shadow:0 .03em .1em rgba(38,61,45,.15);
}

.bold{
  font-family:'Playfair Display','Cormorant Garamond',Georgia,serif;
  font-size:clamp(2rem,5.2vw,4.4rem);
  font-weight:800;
  letter-spacing:.025em;
  text-transform:uppercase;
  line-height:1;
  color:#263D2D;
  background:linear-gradient(180deg,#3C5A42 0%,#263D2D 55%,#1A2B20 100%);
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
  filter:drop-shadow(0 .04em .08em rgba(38,61,45,.2));
}

.brand{
  text-align:center;
  width:100%;
  max-width:880px;
  margin:0 auto;
}

.brand h2{
  margin:clamp(4px,0.5vw,8px) 0 0;
  font-family:'Cormorant Garamond',Georgia,serif;
  font-weight:600;
  font-size:clamp(1.25rem,2.6vw,2.05rem);
  letter-spacing:.07em;
  line-height:1.2;
  color:#263D2D;
  text-align:center;
}

/* Intro animations */
.script{animation:pop .9s .2s cubic-bezier(.34,1.56,.64,1) backwards}
.bold{animation:slam .7s .45s cubic-bezier(.2,1.6,.4,1) backwards}
.brand h2{animation:rise .7s .7s cubic-bezier(.34,1.56,.64,1) backwards}

@keyframes pop{from{scale:.4;rotate:-8deg;opacity:0}}
@keyframes slam{from{scale:1.7;translate:0 -.25em;opacity:0}}
@keyframes rise{from{translate:0 20px;scale:.94;opacity:0}}

/* Center video frame — centered in lower-middle stage below heading */
.hero-center-video{
  position:absolute;
  top:57%;left:50%;
  transform:translate(-50%,-50%);
  z-index:5;
  width:clamp(320px,43vw,600px);
  aspect-ratio:16/9;
  border-radius:4px;
  overflow:hidden;
  box-shadow:0 22px 52px -12px rgba(12,18,14,0.36),0 8px 20px rgba(12,18,14,0.18);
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
  font-family: 'Playfair Display', 'Cormorant Garamond', Georgia, serif;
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
  .hero-editorial-text{
    top:clamp(76px,12vh,120px);
  }
  .hero-center-video{
    top:56%;
    width:clamp(280px,54vw,460px);
  }
}

@media (max-width:640px){
  .et-hero{
    min-height:170svh;
  }
  .hero{
    padding-top:calc(64px + clamp(8px,2vh,16px));
    padding-bottom:clamp(16px,3vh,28px);
    height:100svh;
    min-height:580px;
  }
  .hero-editorial-text{
    top:clamp(74px,11vh,98px);
    padding:0 16px;
  }
  .script{font-size:clamp(2rem,9.2vw,3.1rem);transform:rotate(-2deg);margin-right:-0.02em}
  .bold{font-size:clamp(1.65rem,7.5vw,2.6rem)}
  .brand h2{font-size:clamp(1.15rem,4.6vw,1.6rem);letter-spacing:.05em}
  .slide-title{font-size:clamp(1.6rem,6.5vw,2.4rem)}
  .hero-center-video{
    top:57%;
    width:clamp(215px,62vw,290px);
  }
}

@media (max-width:360px){
  .script{font-size:clamp(1.75rem,8vw,2.2rem)}
  .bold{font-size:clamp(1.4rem,6.4vw,1.8rem)}
  .brand h2{font-size:clamp(1.05rem,4.2vw,1.35rem)}
  .slide-title{font-size:clamp(1.4rem,6vw,1.8rem)}
}

@media (prefers-reduced-motion:reduce){
  .et-hero{min-height:auto}
  .hero{position:relative;height:auto;min-height:74svh}
  .script,.bold,.brand h2,.animate-slide-rise,.animate-slide-fade{animation:none}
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
  const textScale = useTransform(motionProgress, [0, 0.5, 1], shouldReduceMotion ? [1, 1, 1] : [1, 1.02, 0.96]);
  const textOpacity = useTransform(motionProgress, [0, 0.65, 1], shouldReduceMotion ? [1, 1, 1] : [1, 0.92, 0.45]);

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
        {/* Editorial Typography — centered above collage, completely unobstructed */}
        {!activeSlide && (
          <motion.div
            className="hero-editorial-text"
            style={{ scale: textScale, opacity: textOpacity }}
          >
            <div className="title">
              <h1 className="fallback-h1">
                <span className="script">You Shoot.</span>
                <span className="bold">WE EDIT.</span>
              </h1>
            </div>
            <div className="brand">
              <h2>The Editing Table</h2>
            </div>
          </motion.div>
        )}

        <div className="hero-composition">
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

          {/* Center-Framed Video — centered in lower-middle stage */}
          <div className="hero-center-video">
            <HeroSectionVideo overlayOpacity={0.08} />
          </div>

          {/* Scroll-Driven Scattered 3D Editorial Photography Layer */}
          <HeroFloatingGallery viewportTier={viewportTier} motionProgress={motionProgress} />
        </div>
      </main>
    </div>
  );
}
