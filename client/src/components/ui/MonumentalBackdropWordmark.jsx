import { m, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

const WORDMARK_SPRING = {
  stiffness: 185,
  damping: 30,
  mass: 0.25,
  restDelta: 0.0005
};

/**
 * Shared scroll-driven monumental serif backdrop wordmark matching The Creators section.
 */
export default function MonumentalBackdropWordmark({
  targetRef,
  lines,
  sizeClassName = "text-[2.65rem] sm:text-[4.5rem] md:text-[5.5rem] lg:text-[7.2rem] xl:text-[8.4rem]",
  positionClassName = "top-12 sm:top-14 lg:top-16",
  layoutClassName = "flex-col"
}) {
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start end", "end start"]
  });

  const springProgress = useSpring(scrollYProgress, WORDMARK_SPRING);
  const motionProgress = shouldReduceMotion ? scrollYProgress : springProgress;

  const wordmarkY = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [22, -22]);
  const wordmarkX = useTransform(motionProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-14, 14]);
  const wordmarkOpacity = useTransform(
    motionProgress,
    [0.05, 0.26, 0.78, 0.96],
    shouldReduceMotion ? [1, 1, 1, 1] : [0, 1, 1, 0]
  );
  const wordmarkScale = useTransform(
    motionProgress,
    [0.05, 0.26, 0.80, 0.96],
    shouldReduceMotion ? [1, 1, 1, 1] : [0.96, 1, 1, 0.985]
  );

  return (
    <m.div
      style={{
        x: wordmarkX,
        y: wordmarkY,
        opacity: wordmarkOpacity,
        scale: wordmarkScale
      }}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 ${positionClassName} flex ${layoutClassName} items-center justify-center overflow-hidden z-0 select-none`}
    >
      {lines.map((line) => (
        <span
          key={line}
          className={`font-heading ${sizeClassName} font-normal uppercase tracking-[-0.03em] leading-[0.86] text-[#1D2B1F]/[0.085] text-center whitespace-nowrap`}
        >
          {line}
        </span>
      ))}
    </m.div>
  );
}
