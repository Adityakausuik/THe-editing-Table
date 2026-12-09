import { ArrowLeft, CheckCircle2, Clock, Film, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../components/ui/Button.jsx";
import Container, { SECTION_PAD_CLASS } from "../components/ui/Container.jsx";
import { apiFetch } from "../lib/api.js";
import NotFoundPage from "./NotFoundPage.jsx";

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadService() {
      setLoading(true);
      setService(null);
      try {
        const data = await apiFetch("/api/v1/cms/services");
        if (!active) return;
        if (Array.isArray(data.data)) {
          const found = data.data.find(
            (s) => s.slug === slug || s._id === slug || String(s.id) === slug
          );
          if (found) {
            setService(found);
          }
        }
      } catch {
        if (active) setService(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadService();
    return () => { active = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="pt-32 pb-24 min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-[rgb(72,125,72)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!service) {
    return <NotFoundPage />;
  }

  const features = Array.isArray(service.features) ? service.features : ["4K Master Delivery", "Color Grading"];
  const deliverables = Array.isArray(service.deliverables) ? service.deliverables : ["Master ProRes 422 File"];

  return (
    <div className="pt-28 pb-16">
      {/* Back Link */}
      <Container className="pt-4">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm text-sage-muted hover:text-site transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to All Services
        </Link>
      </Container>

      {/* Hero Banner */}
      <section className="relative py-10 sm:py-12">
        <Container size="medium" className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgb(72,125,72)]/30 bg-sage-card/80 px-3.5 py-1 backdrop-blur-md shadow-xs">
            <Film className="h-3.5 w-3.5 text-site" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-site">
              {service.category}
            </span>
          </div>

          <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-forest leading-tight">
            {service.title}
          </h1>

          <p className="text-sm sm:text-base text-sage-muted leading-relaxed">
            {service.description}
          </p>

          <div className="flex flex-wrap gap-5 pt-3 border-t border-sage-border/60">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-site" />
              <span className="text-xs sm:text-sm font-semibold text-forest">Turnaround: {service.turnaround}</span>
            </div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-site" />
              <span className="text-xs sm:text-sm font-semibold text-forest">100% Calibrated & Matched</span>
            </div>
          </div>
        </Container>
      </section>

      {/* Deliverables & Features */}
      <section className={`${SECTION_PAD_CLASS} bg-sage-secondary/30 border-y border-sage-border/60`}>
        <Container className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-sage-border/80 bg-white p-6 space-y-4 shadow-xs">
            <h2 className="font-heading text-xl sm:text-2xl text-forest font-normal">Key Features</h2>
            <ul className="space-y-3">
              {features.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-sm text-forest">
                  <CheckCircle2 className="h-4 w-4 text-site shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-sage-border/80 bg-white p-6 space-y-4 shadow-xs">
            <h2 className="font-heading text-xl sm:text-2xl text-forest font-normal">Deliverables</h2>
            <ul className="space-y-3">
              {deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-forest">
                  <CheckCircle2 className="h-4 w-4 text-[#487D48] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className={`${SECTION_PAD_CLASS} text-center`}>
        <Container size="compact" className="space-y-4">
          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl text-forest font-normal">
            Ready to Book {service.title}?
          </h2>
          <p className="text-xs sm:text-sm text-sage-muted">
            Send us your project details or sample gallery and we will set up a dedicated test edit.
          </p>
          <div className="flex justify-center gap-3.5 pt-2">
            <Button href="/contactus" variant="primary">
              Request Trial Edit
            </Button>
            <Button href="/portfolio" variant="secondary">
              View Sample Work
            </Button>
          </div>
        </Container>
      </section>
    </div>
  );
}
