import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { m, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import HeroSectionVideo from "./HeroSectionVideo.jsx";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import Container from "../ui/Container.jsx";

const HERO_VIDEO_1 = {
  primarySrc: "/hero-section-video/hero-video-1.mp4",
  fallbackSrc: "/hero-section-video/IMG_2952.MOV"
};

const HERO_VIDEO_2 = {
  primarySrc: "/hero-section-video/hero-video-2.mp4",
  fallbackSrc: "/hero-section-video/IMG_2953.MP4"
};

const HERO_VIDEO_FRAMES = [
  {
    id: "frame-1",
    label: "Hero Showcase Film 1",
    primarySrc: HERO_VIDEO_1.primarySrc,
    mobileSrc: "/hero-section-video/hero-video-1-mobile.mp4",
    poster: "/hero-section-video/hero-video-1-poster-0.webp",
    fallbackSrc: HERO_VIDEO_1.fallbackSrc,
    preload: "none",
    startOffsetSeconds: 0,
    layoutClass:
      "w-[104px] sm:w-[184px] md:w-[206px] lg:w-[258px] xl:w-[308px] -rotate-[4deg] md:-rotate-[3.5deg] translate-y-2 md:translate-y-3 z-10",
    delay: 0.08
  },
  {
    id: "frame-2",
    label: "Hero Showcase Film 2",
    primarySrc: HERO_VIDEO_2.primarySrc,
    mobileSrc: "/hero-section-video/hero-video-2-mobile.mp4",
    poster: "/hero-section-video/hero-video-2-poster-0.webp",
    fallbackSrc: HERO_VIDEO_2.fallbackSrc,
    preload: "none",
    startOffsetSeconds: 0,
    layoutClass:
      "w-[122px] sm:w-[206px] md:w-[224px] lg:w-[278px] xl:w-[330px] rotate-0 -translate-y-1.5 md:-translate-y-2 z-20",
    delay: 0.16
  },
  {
    id: "frame-3",
    label: "Hero Showcase Film 3",
    primarySrc: HERO_VIDEO_1.primarySrc,
    mobileSrc: "/hero-section-video/hero-video-1-mobile.mp4",
    poster: "/hero-section-video/hero-video-1-poster-10.webp",
    fallbackSrc: HERO_VIDEO_1.fallbackSrc,
    preload: "none",
    startOffsetSeconds: 10,
    layoutClass:
      "w-[104px] sm:w-[184px] md:w-[206px] lg:w-[258px] xl:w-[308px] rotate-[4deg] md:rotate-[3.5deg] translate-y-2 md:translate-y-3 z-10",
    delay: 0.24
  }
];

export default function HeroSection() {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      ref={sectionRef}
      id="hero-section"
      data-theme="hero"
      aria-label="Hero Showcase — You Shoot. We Edit."
      className="relative z-10 overflow-x-clip bg-[#F7F4EC] pt-20 sm:pt-24 lg:pt-28 pb-10 sm:pb-12 lg:pb-14 select-none scroll-mt-16 sm:scroll-mt-[72px]"
    >
      <ConnectedSectionBackground
        variant="hero"
        targetRef={sectionRef}
        grainId="hero-plaster-grain"
      />
      <Container className="relative z-10">
        {/* Centered Editorial Headline, Approved Brand Copy & Primary CTA */}
        <m.div
          initial={shouldReduceMotion ? false : { y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl mx-auto text-center"
        >
          <p className="inline-block text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#526B55] mb-3 sm:mb-4">
            Luxury Wedding Post-Production
          </p>

          <h1
            data-testid="hero-headline"
            className="font-heading text-[2.15rem] sm:text-5xl lg:text-[3.75rem] min-[1400px]:text-[4.25rem] font-normal uppercase tracking-[-0.02em] leading-[1.06] text-[#263D2D]"
          >
            <span className="inline-block whitespace-nowrap text-[#487D48]">YOU SHOOT.</span>{" "}
            <span className="inline-block whitespace-nowrap text-[#263D2D]">WE EDIT.</span>
          </h1>

          <p className="mt-3.5 sm:mt-4 max-w-xl mx-auto text-xs sm:text-[15px] lg:text-base text-[#4A584A] leading-relaxed">
            A luxury post-production partner designed to maintain the highest editorial standards without compromising your creative vision.
          </p>

          <div className="mt-5 sm:mt-7 flex justify-center">
            <Link
              to="/contactus"
              data-testid="hero-cta-link"
              className="inline-flex items-center gap-2 rounded-full bg-[#263D2D] px-6 sm:px-7 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#1A2B20] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#487D48] focus-visible:ring-offset-2"
            >
              <span>Start a Project</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </Link>
          </div>
        </m.div>

        {/* Three-Frame Video-Only Arrangement: Proportional 3-Card Staggered Fan Across Every Screen */}
        <div
          data-testid="hero-video-trio"
          className="mt-7 sm:mt-9 lg:mt-11 flex flex-row items-center justify-center -space-x-2.5 sm:space-x-0 sm:gap-3.5 md:gap-5 lg:gap-7 xl:gap-8"
        >
          {HERO_VIDEO_FRAMES.map((frame) => (
            <div
              key={frame.id}
              data-testid={`hero-video-card-${frame.id}`}
              className={`relative shrink-0 ${frame.layoutClass}`}
            >
              <m.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: frame.delay, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full aspect-[4/5] rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#18241A] ring-1 ring-[#263D2D]/[0.07]"
              >
                <HeroSectionVideo
                  frameId={frame.id}
                  primarySrc={frame.primarySrc}
                  mobileSrc={frame.mobileSrc}
                  poster={frame.poster}
                  fallbackSrc={frame.fallbackSrc}
                  preload={frame.preload}
                  startOffsetSeconds={frame.startOffsetSeconds}
                  title={frame.label}
                />
              </m.div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
