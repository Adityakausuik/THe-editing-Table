import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import founderPortrait from "../../assets/achievement-founder-portrait.jpg";
import Container, { STICKY_STAGE_PAD_CLASS } from "../ui/Container.jsx";
import ConnectedSectionBackground from "../ui/ConnectedSectionBackground.jsx";
import { AchievementEmblem, MetricGoldSwoosh } from "./AchievementEmblems.jsx";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const ACHIEVEMENTS = [
  {
    id: "films-mastered",
    eyebrow: "OUR CREATIVE MILESTONES",
    value: "500+",
    valueMain: "500",
    valuePlus: "+",
    label: "Films Mastered",
    tagline: "STORIES EDITED WITH PRECISION & PURPOSE",
    emblem: "clapperboard",
    hasSwoosh: true,
    hasSparkle: true
  },
  {
    id: "global-clients",
    eyebrow: "TRUSTED WORLDWIDE",
    value: "45+",
    valueMain: "45",
    valuePlus: "+",
    label: "Global Clients",
    tagline: "PARTNERING WITH BRANDS & CREATORS ACROSS MARKETS",
    emblem: "handshake",
    hasSwoosh: true,
    hasSparkle: true
  },
  {
    id: "awards-won",
    eyebrow: "RECOGNITION & AWARDS",
    value: "18",
    valueMain: "18",
    valuePlus: "",
    label: "Awards Won",
    tagline: "HONOURED FOR CREATIVITY, CRAFT & STORYTELLING",
    emblem: "trophy",
    hasSwoosh: true,
    hasSparkle: false
  },
  {
    id: "client-satisfaction",
    eyebrow: "CLIENT EXPERIENCE",
    value: "99%",
    valueMain: "99%",
    valuePlus: "",
    label: "Client Satisfaction",
    tagline: "TRUSTED FOR QUALITY, CONSISTENCY & ON-TIME DELIVERY",
    emblem: "medal",
    hasSwoosh: false,
    hasSparkle: false
  },
  {
    id: "turnaround-days",
    eyebrow: "DELIVERY THAT KEEPS YOU AHEAD",
    value: "5–7",
    valueMain: "5–7",
    valuePlus: "",
    label: "Turnaround Days",
    tagline: "FAST, RELIABLE & PRODUCTION-READY DELIVERY",
    emblem: "clock",
    hasSwoosh: false,
    hasSparkle: false
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function StatsSection() {
  const sectionRef = useRef(null);
  const itemRefs = useRef([]);
  const tlRef = useRef(null);
  const manualSlideRef = useRef(0);
  const pointerXRef = useRef(null);

  const selectAchievement = (targetIdx) => {
    const sectionEl = sectionRef.current;
    const tl = tlRef.current;
    if (!sectionEl || !tl) return;
    const clampedIdx = clamp(targetIdx, 0, ACHIEVEMENTS.length - 1);
    const frac = clampedIdx / Math.max(1, ACHIEVEMENTS.length - 1);

    if (window.innerWidth >= 1024) {
      const absTop = window.scrollY + sectionEl.getBoundingClientRect().top;
      const travel = Math.max(0, sectionEl.offsetHeight - window.innerHeight);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: Math.round(absTop + frac * travel),
        behavior: reduced ? "auto" : "smooth"
      });
      return;
    }

    manualSlideRef.current = clampedIdx;
    sectionEl.dataset.activeAchievement = ACHIEVEMENTS[clampedIdx].id;
    sectionEl.dataset.scrollProgress = frac.toFixed(4);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(tl, {
      progress: frac,
      duration: reduced ? 0.01 : 0.42,
      ease: "power2.out"
    });
  };

  useEffect(() => {
    if (typeof window === "undefined" || !sectionRef.current) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const yShift = reducedMotion ? 0 : 18;
    const blurInOut = reducedMotion ? "blur(0px)" : "blur(6px)";

    // Build a purely scroll-scrubbed sequential timeline on desktop and clean slide transitions on compact viewports
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      tlRef.current = tl;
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

        if (window.innerWidth < 1024) {
          const frac = manualSlideRef.current / Math.max(1, ACHIEVEMENTS.length - 1);
          tl.progress(frac);
          sectionEl.dataset.activeAchievement = ACHIEVEMENTS[manualSlideRef.current].id;
          sectionEl.dataset.scrollProgress = frac.toFixed(4);
          return;
        }

        const rect = sectionEl.getBoundingClientRect();
        const travel = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
        const progress = clamp(-rect.top / travel, 0, 1);

        tl.progress(progress);

        const nearestIdx = clamp(
          Math.round(progress * (ACHIEVEMENTS.length - 1)),
          0,
          ACHIEVEMENTS.length - 1
        );
        manualSlideRef.current = nearestIdx;
        sectionEl.dataset.activeAchievement = ACHIEVEMENTS[nearestIdx].id;
        sectionEl.dataset.scrollProgress = progress.toFixed(4);
      };

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 0,
        end: "max",
        scrub: true,
        onUpdate: () => {
          if (window.innerWidth >= 1024) syncWithScroll();
        },
        onRefresh: syncWithScroll
      });

      const onScroll = () => {
        if (window.innerWidth >= 1024) syncWithScroll();
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", syncWithScroll, { passive: true });

      // Initial synchronous hydration
      syncWithScroll();

      return () => {
        tlRef.current = null;
        window.removeEventListener("scroll", onScroll);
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
      onPointerDown={(e) => {
        pointerXRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (window.innerWidth >= 1024 || pointerXRef.current === null) return;
        const dx = e.clientX - pointerXRef.current;
        pointerXRef.current = null;
        if (dx <= -36) {
          selectAchievement(manualSlideRef.current + 1);
        } else if (dx >= 36) {
          selectAchievement(manualSlideRef.current - 1);
        }
      }}
      className="relative z-10 h-auto lg:h-[260vh] bg-[#F7F4EC] text-[#263D2D] select-none scroll-mt-16 sm:scroll-mt-[72px]"
    >
      {/* Background fills content naturally on mobile/tablet and stays full-viewport pinned within section bounds on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div className="relative h-full w-full lg:sticky lg:top-0 lg:h-[100svh] overflow-hidden">
          <ConnectedSectionBackground
            variant="achievements"
            targetRef={sectionRef}
            grainId="achievements-paper-grain"
          />
        </div>
      </div>

      {/* Compact content stage on mobile/tablet eliminates blank seams while desktop preserves sticky scroll */}
      <div className={`relative z-10 lg:sticky lg:top-[72px] w-full overflow-hidden flex items-center ${STICKY_STAGE_PAD_CLASS}`}>
        <Container className="relative z-10">
          <div className="grid grid-cols-[minmax(0,0.76fr)_minmax(0,1.24fr)] sm:grid-cols-[minmax(0,0.80fr)_minmax(0,1.20fr)] lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] items-center gap-2.5 sm:gap-7 lg:gap-10">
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
            <div className="relative min-h-[250px] sm:min-h-[275px] lg:min-h-[310px] flex items-center">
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
                  className="absolute inset-0 flex flex-col items-center justify-center text-center"
                >
                  {/* Flanked Editorial Eyebrow Header */}
                  <div className="w-full max-w-[540px] flex items-center justify-center gap-2 sm:gap-3.5">
                    <span aria-hidden="true" className="h-px flex-1 bg-[#B6BBA9]/75" />
                    <span className="font-sans text-[7.5px] sm:text-[10.5px] lg:text-[11px] font-semibold uppercase tracking-[0.13em] sm:tracking-[0.23em] text-[#2B3E2E] whitespace-nowrap">
                      {item.eyebrow}
                    </span>
                    <span aria-hidden="true" className="h-px flex-1 bg-[#B6BBA9]/75" />
                  </div>

                  {/* Center Lockup: Italic Serif Numeral + Title | Hairline Divider | Bespoke Emblem */}
                  <div className="mt-3 sm:mt-6 lg:mt-7 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-6 lg:gap-8">
                    {/* Compact Emblem Above Numeral on Mobile */}
                    <div
                      aria-hidden="true"
                      className="sm:hidden w-[72px] h-[54px] flex items-center justify-center shrink-0"
                    >
                      <AchievementEmblem kind={item.emblem} />
                    </div>

                    <div className="flex flex-col items-center">
                      <p className="relative inline-flex items-baseline justify-center font-heading italic text-[2.45rem] sm:text-[3.75rem] md:text-[4.25rem] lg:text-[5rem] min-[1400px]:text-[5.5rem] font-normal tracking-tight leading-[0.88] text-[#263D2D]">
                        <span>{item.valueMain}</span>
                        {item.valuePlus && (
                          <span className="not-italic font-light text-[0.76em] leading-none ml-0.5 text-[#344A39]">
                            {item.valuePlus}
                          </span>
                        )}
                        {item.hasSwoosh && (
                          <MetricGoldSwoosh showSparkle={item.hasSparkle} />
                        )}
                      </p>
                      <h2 className="mt-1 sm:mt-2.5 font-heading text-[1.1rem] sm:text-[1.45rem] md:text-[1.75rem] lg:text-[2.15rem] min-[1400px]:text-[2.35rem] font-normal leading-[1.08] text-[#2F4334] sm:whitespace-nowrap">
                        {item.label}
                      </h2>
                    </div>

                    {/* Vertical Hairline Rule (Tablet / Desktop) */}
                    <span
                      aria-hidden="true"
                      className="hidden sm:block w-px h-20 lg:h-24 bg-[#C2C7B8]/80 shrink-0"
                    />

                    {/* Bespoke Forest-Green & Antique-Gold Emblem (Tablet / Desktop) */}
                    <div
                      aria-hidden="true"
                      className="hidden sm:flex w-[112px] h-[86px] md:w-[126px] md:h-[96px] lg:w-[144px] lg:h-[108px] min-[1400px]:w-[154px] min-[1400px]:h-[114px] items-center justify-center shrink-0"
                    >
                      <AchievementEmblem kind={item.emblem} />
                    </div>
                  </div>

                  {/* Supporting Editorial Tagline */}
                  <p className="mt-2.5 sm:mt-6 lg:mt-7 max-w-[230px] sm:max-w-none font-sans text-[8px] sm:text-[10.5px] lg:text-[11px] font-medium uppercase tracking-[0.14em] sm:tracking-[0.21em] leading-[1.45] text-[#4C5C49]">
                    {item.tagline}
                  </p>

                  {/* 5-Dot Interactive Slide Progress Indicator */}
                  <div
                    role="tablist"
                    aria-label="Creative milestones"
                    className="mt-2.5 sm:mt-4 flex items-center justify-center gap-2 sm:gap-2.5"
                  >
                    {ACHIEVEMENTS.map((dotItem, dotIdx) => (
                      <button
                        key={dotItem.id}
                        type="button"
                        role="tab"
                        aria-selected={dotIdx === idx}
                        aria-label={`View ${dotItem.label}`}
                        onClick={() => selectAchievement(dotIdx)}
                        className={
                          dotIdx === idx
                            ? "w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#263D2D] border-0 p-0 cursor-pointer"
                            : "w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-[#7E8D78] bg-transparent p-0 cursor-pointer hover:border-[#263D2D]"
                        }
                      />
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
