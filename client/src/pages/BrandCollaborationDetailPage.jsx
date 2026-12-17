import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../components/ui/Button.jsx";
import Container from "../components/ui/Container.jsx";
import { apiFetch, mediaUrl } from "../lib/api.js";
import NotFoundPage from "./NotFoundPage.jsx";

export default function BrandCollaborationDetailPage() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadProject() {
      setLoading(true);
      setProject(null);
      try {
        const data = await apiFetch("/api/v1/cms/collaborations");
        if (!active) return;
        if (Array.isArray(data.data)) {
          const found = data.data.find(
            (b) => b.slug === slug || b._id === slug || String(b.id) === slug
          );
          if (found) {
            setProject(found);
          }
        }
      } catch {
        if (active) setProject(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProject();
    return () => { active = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="pt-32 pb-24 min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-[rgb(72,125,72)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!project) {
    return <NotFoundPage />;
  }

  const services = Array.isArray(project.services) ? project.services : ["Editorial Edit", "Color Grading"];

  return (
    <div className="pt-28 pb-16">
      {/* Back Link */}
      <Container className="pt-4">
        <Link to="/brand-collaborations" className="inline-flex items-center gap-2 text-sm text-sage-muted hover:text-site transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Brand Collaborations
        </Link>
      </Container>

      {/* Hero Banner */}
      <section className="py-8 sm:py-10">
        <Container size="medium" className="space-y-5">
          <span className="text-xs font-semibold uppercase tracking-widest text-site">
            {project.category} • {project.brandName}
          </span>

          <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-forest leading-tight">
            {project.title}
          </h1>

          <p className="text-sm sm:text-base text-sage-muted leading-relaxed">{project.shortDescription}</p>

          <div className="flex flex-wrap gap-2 pt-1">
            {services.map((srv) => (
              <span key={srv} className="text-xs bg-sage-secondary/70 border border-sage-border px-3 py-1 rounded-full text-forest">
                {srv}
              </span>
            ))}
          </div>
        </Container>
      </section>

      {/* Media Image */}
      {(project.coverImage || project.heroImage) && (
        <section className="pb-12">
          <Container size="medium">
            <img
              src={mediaUrl(project.coverImage || project.heroImage)}
              alt={project.title}
              className="w-full h-[300px] sm:h-[420px] object-cover rounded-2xl border border-sage-border shadow-xs"
            />
          </Container>
        </section>
      )}

      {/* Case Study Details */}
      <section className="pb-16">
        <Container size="reading" className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-heading text-xl sm:text-2xl text-forest font-normal">Campaign Overview & Strategy</h2>
            <p className="text-xs sm:text-sm text-sage-muted leading-relaxed">{project.fullDescription || project.shortDescription}</p>
          </div>

          {project.testimonial && (
            <blockquote className="rounded-2xl border border-sage-border/80 bg-white p-5 space-y-2 shadow-xs">
              <p className="text-sm italic text-forest leading-relaxed">
                &ldquo;{project.testimonial}&rdquo;
              </p>
              <footer className="text-xs font-medium text-site">
                {[project.clientName, project.brandName, [project.city, project.country].filter(Boolean).join(", ")]
                  .filter(Boolean)
                  .join(" • ")}
              </footer>
            </blockquote>
          )}

          <div className="rounded-2xl border border-sage-border/80 bg-white p-6 space-y-3 shadow-xs">
            <h3 className="font-heading text-lg text-forest font-normal">Services Delivered</h3>
            <ul className="space-y-2.5">
              {services.map((srv) => (
                <li key={srv} className="flex items-center gap-2.5 text-xs sm:text-sm text-forest">
                  <CheckCircle2 className="h-4 w-4 text-site shrink-0" />
                  <span>{srv}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-6 border-t border-sage-border flex justify-between items-center">
            <span className="text-xs text-sage-muted">Client: {project.brandName}</span>
            <Button href="/contactus" variant="primary">
              Propose Campaign Edit
            </Button>
          </div>
        </Container>
      </section>
    </div>
  );
}
