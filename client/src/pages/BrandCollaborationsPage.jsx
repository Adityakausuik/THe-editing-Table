import { m } from "framer-motion";
import { Award } from "lucide-react";
import Container, { PAGE_TOP_OFFSET_CLASS } from "../components/ui/Container.jsx";
import { isDemoContentItem, mediaUrl } from "../lib/api.js";
import { useCmsCollection } from "../lib/useCmsCollection.js";

export default function BrandCollaborationsPage() {
  const { items: rawItems, loading, error } = useCmsCollection("/api/v1/cms/collaborations", "collaborations");
  const items = rawItems.filter((item) => item && !isDemoContentItem(item));

  return (
    <div className={`${PAGE_TOP_OFFSET_CLASS} bg-transparent text-forest space-y-8`}>
      <Container className="space-y-8">
        <div className="text-center space-y-3.5 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgb(72,125,72)]/30 bg-sage-secondary/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-site shadow-xs">
            <Award className="h-3.5 w-3.5" /> Commercial Brand Campaigns
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-forest">
            Brand Collaborations & Campaigns
          </h1>
          <p className="text-sm sm:text-base text-sage-muted leading-relaxed">
            Collaborating with global luxury brands, fashion houses, and editorial productions.
          </p>
        </div>

        {loading && <p className="text-center text-sm text-sage-muted">Loading collaborations...</p>}
        {error && <p className="text-center text-sm text-rose-700">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <p className="text-center text-sm text-sage-muted">No published brand collaborations are available yet.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item, idx) => (
            <m.div
              key={item._id || item.id || idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: idx * 0.05 }}
              className="group rounded-2xl border border-sage-border/80 bg-white p-5 shadow-xs hover:border-site/50 transition-all space-y-3.5"
            >
              {(item.coverImage || item.heroImage) && (
                <div className="h-40 rounded-xl overflow-hidden bg-forest/5 border border-sage-border">
                  <img src={mediaUrl(item.coverImage || item.heroImage)} alt="" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              )}

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-site bg-sage-secondary/70 px-2.5 py-0.5 rounded-full border border-[rgb(72,125,72)]/20">
                  {[item.brandName, item.category].filter(Boolean).join(" • ")}
                </span>
                <h3 className="font-heading text-lg sm:text-xl text-forest font-normal">{item.clientName || item.title}</h3>
                {(item.city || item.country) && (
                  <p className="text-[11px] font-medium text-site">
                    {[item.city, item.country].filter(Boolean).join(", ")}
                  </p>
                )}
                {item.testimonial ? (
                  <blockquote className="border-l-2 border-site/35 pl-2.5 text-xs italic text-forest/90 leading-relaxed">
                    &ldquo;{item.testimonial}&rdquo;
                  </blockquote>
                ) : item.shortDescription ? (
                  <p className="text-xs text-sage-muted leading-relaxed">{item.shortDescription}</p>
                ) : null}
              </div>
            </m.div>
          ))}
        </div>
      </Container>
    </div>
  );
}
