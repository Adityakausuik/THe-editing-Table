import { useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import Container from "../ui/Container.jsx";

/**
 * ContactSection — Cinematic Full-Width Inquiry Hero
 * - Full-bleed HTML5 wedding video covering the section edge-to-edge
 * - Subtle dark olive / forest-green overlay for cinematic depth & contrast
 * - Centered luxury editorial typography in warm ivory / cream
 * - Exact text hierarchy:
 *     1. "get in touch" (handwritten script font)
 *     2. "LET’S CAPTURE THE MAGIC OF YOUR SPECIAL DAY" (luxury serif all-caps)
 *     3. "INQUIRE NOW →" (uppercase tracked CTA button linking to /contactus)
 * - Optimized with IntersectionObserver and prefers-reduced-motion support
 */
export default function ContactSection() {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    let hasTriggeredLoad = false;
    const ensureVideoLoadedAndPlaying = () => {
      if (!hasTriggeredLoad) {
        hasTriggeredLoad = true;
        video.preload = "auto";
        video.load();
      }
      if (video.paused) {
        video.play().catch(() => {});
      }
    };

    // Defer 10 MB background video download until user nears the Contact section
    let observer;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry.isIntersecting) {
            ensureVideoLoadedAndPlaying();
          } else {
            video.pause();
          }
        },
        { threshold: 0.01, rootMargin: "600px 0px" }
      );
      observer.observe(video);
    } else {
      ensureVideoLoadedAndPlaying();
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="contact"
      data-theme="contact"
      aria-label="Inquiry Hero Section"
      className="relative z-10 w-full min-h-[340px] sm:min-h-[420px] lg:min-h-[500px] flex items-center justify-center overflow-hidden py-14 sm:py-16 lg:py-20 select-none scroll-mt-16 sm:scroll-mt-[72px]"
    >
      {/* 1. Full-Width Edge-to-Edge Background Video (poster displays immediately; video loads near viewport) */}
      <div
        className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none bg-cover bg-center"
        style={{ backgroundImage: "url('/videos/inquiry-poster.jpg')" }}
      >
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          poster="/videos/inquiry-poster.jpg"
          className="w-full h-full object-cover object-center"
        >
          <source src="/videos/inquiry-showcase.mp4" type="video/mp4" />
          <source src="/videos/inquiry-showcase.mov" type="video/quicktime" />
        </video>
      </div>

      {/* 2. Cinematic Dark Olive / Forest-Green Transparent Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(16, 30, 16, 0.65) 0%, rgba(16, 30, 16, 0.48) 50%, rgba(16, 30, 16, 0.70) 100%)"
        }}
      />

      <ConnectedSectionBackground
        variant="contact"
        targetRef={sectionRef}
        grainId="contact-plaster-grain"
      />

      {/* 3. Centered Luxury Editorial Content */}
      <Container className="relative z-10 text-center flex flex-col items-center justify-center">
        {/* Handwritten Script Heading */}
        <h2 className="font-lavishly text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-[5rem] text-[#FAF7F2] font-normal lowercase tracking-wide mb-6 sm:mb-8 drop-shadow-md select-none">
          get in touch
        </h2>

        {/* CTA Button */}
        <Link
          to="/contactus"
          className="inline-flex items-center gap-2.5 px-8 sm:px-10 py-3.5 sm:py-4 rounded-full border border-[#FAF7F2]/60 hover:border-[#FAF7F2] bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/25 text-[#FAF7F2] text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] backdrop-blur-md shadow-lg hover:shadow-2xl transition-all duration-300 group cursor-pointer"
          aria-label="Inquire Now for your special day"
        >
          <span>INQUIRE NOW</span>
          <span className="text-base sm:text-lg transition-transform duration-300 group-hover:translate-x-1.5">
            →
          </span>
        </Link>
      </Container>
    </section>
  );
}
