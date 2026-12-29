/* global MutationObserver */
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const SECTION_THEMES = {
  hero: {
    bg: "#F8FBF7",
    glow: "rgba(72, 125, 72, 0.25)"
  },
  about: {
    bg: "#F2F7F0",
    glow: "rgba(72, 125, 72, 0.20)"
  },
  services: {
    bg: "#F6F8F4",
    glow: "rgba(72, 125, 72, 0.30)"
  },
  portfolio: {
    bg: "#FFFFFF",
    glow: "rgba(72, 125, 72, 0.15)"
  },
  gallery: {
    bg: "#F2F7F0",
    glow: "rgba(72, 125, 72, 0.20)"
  },
  team: {
    bg: "#1A241A",
    glow: "rgba(72, 125, 72, 0.35)"
  },
  blog: {
    bg: "#F2F7F0",
    glow: "rgba(72, 125, 72, 0.20)"
  },
  contact: {
    bg: "#F8FBF7",
    glow: "rgba(72, 125, 72, 0.40)"
  }
};

const DEFAULT_THEME = "hero";
const VISIBLE_THRESHOLD = 0.4;

function getSectionVisibility(section) {
  const rect = section.getBoundingClientRect();
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const visibleHeight = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);

  if (visibleHeight <= 0) return 0;
  return visibleHeight / Math.min(rect.height, viewportHeight);
}

function setThemeVariables(gsap, themeName, prefersReducedMotion) {
  const theme = SECTION_THEMES[themeName] ?? SECTION_THEMES[DEFAULT_THEME];
  const root = document.documentElement;

  gsap.killTweensOf([root, document.body]);

  gsap.to(document.body, {
    backgroundColor: theme.bg,
    duration: prefersReducedMotion ? 0 : 1.2,
    ease: "power2.inOut",
    overwrite: "auto"
  });

  gsap.to(root, {
    "--bg-primary": theme.bg,
    "--glow-sage": theme.glow,
    duration: prefersReducedMotion ? 0 : 1.2,
    ease: "power2.inOut",
    overwrite: "auto"
  });
}

export default function GlobalBackground() {
  const { pathname } = useLocation();
  const isHomePage = pathname === "/";
  const backgroundRef = useRef(null);
  const activeThemeRef = useRef(DEFAULT_THEME);
  const rafRef = useRef(0);

  useEffect(() => {
    // Every section on "/" renders an opaque full-bleed background above z-index -10,
    // so skip running background observers and hidden orb animations on the homepage.
    if (isHomePage) return undefined;

    const root = document.documentElement;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let observerCleanup;
    import("gsap").then(({ gsap }) => {
      if (cancelled) return;
      observerCleanup = setupObservers(gsap);
    }).catch(() => {});

    function setupObservers(gsap) {

    const updateActiveTheme = () => {
      const sections = Array.from(document.querySelectorAll("section[data-theme]"));
      const visibleSections = sections
        .map((section) => ({
          section,
          ratio: getSectionVisibility(section)
        }))
        .filter(({ ratio }) => ratio > 0)
        .sort((a, b) => b.ratio - a.ratio);

      const activeSection =
        visibleSections.find(({ ratio }) => ratio >= VISIBLE_THRESHOLD)?.section ?? visibleSections[0]?.section;

      const themeName = activeSection?.dataset.theme;
      if (themeName && themeName !== activeThemeRef.current) {
        activeThemeRef.current = themeName;
        root.dataset.activeTheme = themeName;
        setThemeVariables(gsap, themeName, motionQuery.matches);
      }
    };

    const observer = new IntersectionObserver(
      () => {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(updateActiveTheme);
      },
      {
        root: null,
        rootMargin: "-10% 0px -10% 0px",
        threshold: [0, 0.2, 0.4, 0.6, 0.8, 1]
      }
    );

    const observedSections = new Set();
    const syncObservedSections = () => {
      document.querySelectorAll("section[data-theme]").forEach((section) => {
        if (!observedSections.has(section)) {
          observedSections.add(section);
          observer.observe(section);
        }
      });
    };

    syncObservedSections();
    updateActiveTheme();

    const mutationObserver = new MutationObserver(() => {
      syncObservedSections();
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateActiveTheme);
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(rafRef.current);
      mutationObserver.disconnect();
      observer.disconnect();
      gsap.killTweensOf([root, document.body]);
    };
    }
    return () => {
      cancelled = true;
      observerCleanup?.();
    };
  }, [isHomePage]);

  if (isHomePage) return null;

  return (
    <div ref={backgroundRef} className="global-background" aria-hidden="true">
      <div className="global-background__orb global-background__orb--one" />
      <div className="global-background__orb global-background__orb--two" />
      <div className="global-background__orb global-background__orb--three" />
      <div className="global-background__grain" />
    </div>
  );
}
