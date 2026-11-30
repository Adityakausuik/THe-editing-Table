import ErrorBoundary from "../layouts/ErrorLayout.jsx";
import BeforeAfterSection from "../components/landing/BeforeAfterSection.jsx";
import ColourShowcaseSection from "../components/landing/ColourShowcaseSection.jsx";
import ContactSection from "../components/landing/ContactSection.jsx";
import EditorialShowcase3DSection from "../components/landing/EditorialShowcase3DSection.jsx";
import GlobalReachSection from "../components/landing/GlobalReachSection.jsx";
import HeroSection from "../components/landing/HeroSection.jsx";
import ProcessSection from "../components/landing/ProcessSection.jsx";
import StatsSection from "../components/landing/StatsSection.jsx";
import TestimonialsSection from "../components/landing/TestimonialsSection.jsx";
import WhyChooseUsSection from "../components/landing/WhyChooseUsSection.jsx";

const HOME_SECTIONS = [
  { key: "hero", name: "Hero", Component: HeroSection },
  { key: "global-reach", name: "Global Reach & Collaborations", Component: GlobalReachSection },
  { key: "editorial", name: "Editorial Showcase", Component: EditorialShowcase3DSection },
  { key: "colour", name: "Colour Showcase", Component: ColourShowcaseSection },
  { key: "before-after", name: "Before & After", Component: BeforeAfterSection },
  { key: "process", name: "Process", Component: ProcessSection },
  { key: "stats", name: "Stats", Component: StatsSection },
  { key: "why-us", name: "Why Choose Us", Component: WhyChooseUsSection },
  { key: "testimonials", name: "Testimonials", Component: TestimonialsSection },
  { key: "contact", name: "Contact", Component: ContactSection }
];

export default function HomePage() {
  return (
    <>
      {HOME_SECTIONS.map(({ key, name, Component }) => (
        <ErrorBoundary key={key} variant="section" sectionName={name}>
          <Component />
        </ErrorBoundary>
      ))}
    </>
  );
}
