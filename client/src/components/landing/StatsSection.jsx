import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import founderPortrait from "../../assets/achievement-founder-portrait.jpg";
import Container from "../ui/Container.jsx";
import EditorialPaperGrain from "../ui/EditorialPaperGrain.jsx";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const ACHIEVEMENTS = [
  {
    id: "films-mastered",
    value: "500+",
    label: "Films Mastered",
    caption: "Verified Metric"
  },
  {
    id: "global-clients",
    value: "45+",
    label: "Global Clients",
    caption: "Verified Metric"
  },
  {
    id: "awards-won",
    value: "18",
    label: "Awards Won",
    caption: "Verified Metric"
  },
  {
    id: "client-satisfaction",
    value: "99%",
    label: "Client Satisfaction",
    caption: "Verified Metric"
  },
  {
    id: "turnaround-days",
    value: "5–7",
    label: "Turnaround Days",
    caption: "Verified Metric"
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function StatsSection() {
  const sectionRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (typeof window === "undefined" || !sectionRef.current) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const yShift = reducedMotion ? 0 : 18;
    const blurInOut = reducedMotion ? "blur(0px)" : "blur(6px)";

    // Build a purely scroll-scrubbed sequential timeline (zero autoplay, zero simultaneous overlap)
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      const items = itemRefs.current;

      items.forEach((el, idx) => {
        if (!el) return;
        gsap.set(el, {
          autoAlpha: idx === 0 ? 1 : 0,
          y: idx === 0 ? 0 : yShift,
          filter: idx === 0 ? "blur(0px)" : blurInOut
        });
      });

      // Integer stop i sits centered inside hold window [i - 0.16, i + 0.16];
      // outgoing exits across [i + 0.16, i + 0.46], brief blank breath [0.46..0.54],
      // then incoming enters across [i + 0.54, i + 0.84] so two achievements never overlap.
      for (let i = 0; i < ACHIEVEMENTS.length - 1; i += 1) {
        const outEl = items[i];
        const inEl = items[i + 1];

        if (outEl) {
          tl.to(
            outEl,
            {
              autoAlpha: 0,
              y: -yShift,
              filter: blurInOut,
              duration: 0.30,
              ease: "power2.inOut"
            },
            i + 0.16
          );
        }

        if (inEl) {
          tl.to(
            inEl,
            {
              autoAlpha: 1,
              y: 0,
              filter: "blur(0px)",
              duration: 0.30,
              ease: "power2.inOut"
            },
            i + 0.54
          );
        }
      }

      // Pin final hold plateau cleanly through total duration = 4.0
      tl.to({}, { duration: 0.16 }, ACHIEVEMENTS.length - 1 - 0.16);

      const syncWithScroll = () => {
        const sectionEl = sectionRef.current;
        if (!sectionEl) return;
        const rect = sectionEl.getBoundingClientRect();
        const travel = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
        const progress = clamp(-rect.top / travel, 0, 1);

        tl.progress(progress);

        const nearestIdx = clamp(
          Math.round(progress * (ACHIEVEMENTS.length - 1)),
          0,
          ACHIEVEMENTS.length - 1
        );
        sectionEl.dataset.activeAchievement = ACHIEVEMENTS[nearestIdx].id;
        sectionEl.dataset.scrollProgress = progress.toFixed(4);
      };

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 0,
        end: "max",
        scrub: true,
        onUpdate: syncWithScroll,
        onRefresh: syncWithScroll
      });

      window.addEventListener("scroll", syncWithScroll, { passive: true });
      window.addEventListener("resize", syncWithScroll, { passive: true });

      // Initial synchronous hydration at initial scroll offset
      syncWithScroll();

      return () => {
        window.removeEventListener("scroll", syncWithScroll);
        window.removeEventListener("resize", syncWithScroll);
      };
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="achievements"
      data-section="achievements"
      data-theme="about"
      data-active-achievement={ACHIEVEMENTS[0].id}
      aria-label="Key Studio Achievements"
      className="relative z-10 h-[290vh] bg-[#F7F4EC] text-[#263D2D] select-none"
    >
      <div aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-0 h-px bg-sage-border/50 z-20" />
      {/* Pinned Stage Keeping Uploaded Portrait Fixed on Left While Achievements Scrub on Right */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center pt-16 pb-6 sm:pt-20 sm:pb-8">
        <EditorialPaperGrain id="achievements-paper-grain" />

        <Container className="relative z-10 max-w-[1040px] w-full px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-center gap-3 sm:gap-8 lg:gap-12">
            {/* LEFT SIDE: Fixed, Faded, Seamlessly Blended Direct Portrait (No Card / Border / Box) */}
            <div className="flex items-center justify-center">
              <img
                src={founderPortrait}
                alt="Founder standing inside The Editing Table studio"
                loading="eager"
                decoding="async"
                draggable={false}
                data-testid="achievements-fixed-image"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent 0%, rgba(0,0,0,1) 16%, rgba(0,0,0,1) 84%, transparent 100%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,1) 12%, rgba(0,0,0,1) 84%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, rgba(0,0,0,1) 16%, rgba(0,0,0,1) 84%, transparent 100%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,1) 12%, rgba(0,0,0,1) 84%, transparent 100%)",
                  maskComposite: "intersect",
                  WebkitMaskComposite: "source-in"
                }}
                className="block w-full max-w-[168px] sm:max-w-[290px] lg:max-w-[355px] min-[1400px]:max-w-[390px] h-auto max-h-[62svh] sm:max-h-[70svh] object-contain opacity-[0.76] pointer-events-none select-none"
              />
            </div>

            {/* RIGHT SIDE: Fixed-Position Scroll-Driven Achievement Sequence (One at a Time) */}
            <div className="relative min-h-[155px] sm:min-h-[225px] lg:min-h-[265px] flex items-center">
              {ACHIEVEMENTS.map((item, idx) => (
                <article
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  data-testid="achievement-item"
                  data-achievement-id={item.id}
                  style={{
                    opacity: idx === 0 ? 1 : 0,
                    visibility: idx === 0 ? "visible" : "hidden",
                    willChange: "transform, opacity, filter"
                  }}
                  className="absolute inset-0 flex flex-col justify-center"
                >
                  <p className="font-heading text-[2.55rem] sm:text-[4.25rem] lg:text-[5.5rem] min-[1400px]:text-[6.25rem] font-normal tracking-tight leading-[0.94] text-[#263D2D]">
                    {item.value}
                  </p>
                  <h2 className="mt-1.5 sm:mt-3 font-heading text-[1.08rem] sm:text-3xl lg:text-[2.25rem] min-[1400px]:text-[2.55rem] font-normal leading-tight text-[#344A39]">
                    {item.label}
                  </h2>
                  <p className="mt-2 sm:mt-3.5 text-[8.5px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6B7A69]">
                    {item.caption}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
