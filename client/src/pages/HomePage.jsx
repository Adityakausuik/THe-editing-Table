import ErrorBoundary from "../layouts/ErrorLayout.jsx";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import HeroSection from "../components/landing/HeroSection.jsx";

const ColourShowcaseSection = lazy(() => import("../components/landing/ColourShowcaseSection.jsx"));
const ContactSection = lazy(() => import("../components/landing/ContactSection.jsx"));
const EditorialShowcase3DSection = lazy(() => import("../components/landing/EditorialShowcase3DSection.jsx"));
const GlobalReachSection = lazy(() => import("../components/landing/GlobalReachSection.jsx"));
const StatsSection = lazy(() => import("../components/landing/StatsSection.jsx"));
const WhyChooseUsSection = lazy(() => import("../components/landing/WhyChooseUsSection.jsx"));

const HOME_SECTIONS = [
  { key: "hero", name: "Hero", Component: HeroSection },
  { key: "global-reach", name: "Global Reach & Collaborations", Component: GlobalReachSection },
  { key: "why-choose-us", name: "Why Choose Us", Component: WhyChooseUsSection },
  { key: "editorial", name: "Editorial Showcase", Component: EditorialShowcase3DSection },
  { key: "colour", name: "Colour Showcase", Component: ColourShowcaseSection },
  { key: "stats", name: "Stats", Component: StatsSection },
  { key: "contact", name: "Contact", Component: ContactSection }
];

// Keep space for pinned sections while their code is deferred. Once mounted,
// sections stay mounted so reverse scrolling and interactive state are preserved.
function DeferredSection({ sectionKey, Component }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // A section can peek into the initial viewport below the hero. Avoid
    // initializing its pinned animation until navigation or scrolling begins.
    let observer;
    const activate = () => {
      if (!("IntersectionObserver" in window)) {
        setReady(true);
        return;
      }
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      }, { rootMargin: "0px" });
      observer.observe(ref.current);
    };
    if (window.location.hash || !("IntersectionObserver" in window)) activate();
    else window.addEventListener("scroll", activate, { once: true, passive: true });
    return () => {
      window.removeEventListener("scroll", activate);
      observer?.disconnect();
    };
  }, []);
  const reserve = {
    "global-reach": "calc(var(--pin-vh, 100svh) * 2.65)",
    "why-choose-us": "100svh",
    editorial: "calc(var(--pin-vh, 100svh) * 3.2)",
    colour: "calc(var(--pin-vh, 100svh) * 3)",
    stats: "calc(var(--pin-vh, 100svh) * 2.6)",
    contact: "420px"
  };
  const ids = { editorial: "creators-chronicle", colour: "colour-grading-showcase", stats: "achievements", contact: "contact" };
  return (
    <div ref={ref} id={!ready ? (ids[sectionKey] || sectionKey) : undefined}>
      <Suspense fallback={<div style={{ minHeight: reserve[sectionKey] }} />}>
        {ready ? <Component /> : <div style={{ minHeight: reserve[sectionKey] }} />}
      </Suspense>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {HOME_SECTIONS.map(({ key, name, Component }) => (
        <ErrorBoundary key={key} variant="section" sectionName={name}>
          {key === "hero" ? <Component /> : <DeferredSection sectionKey={key} Component={Component} />}
        </ErrorBoundary>
      ))}
    </>
  );
}
