import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { useState } from "react";
import { mediaUrl } from "../../lib/api.js";

function formatRating(rating) {
  const num = Number(rating);
  if (!Number.isFinite(num) || num <= 0) return "";
  const clamped = Math.min(5, Math.round(num * 10) / 10);
  return `${clamped.toFixed(1)}/5`;
}

function ClientAvatar({ photo, name }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return null;

  return (
    <div className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-xl border border-[#D6CEC0]/85 bg-[#EFE9DD]">
      <img
        src={mediaUrl(photo)}
        alt={name ? `${name} portrait` : "Client portrait"}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function RatingStars({ rating }) {
  const num = Number(rating);
  if (!Number.isFinite(num) || num <= 0) return null;
  const clamped = Math.min(5, Math.max(0, num));

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0" aria-label={`Rated ${clamped.toFixed(1)} out of 5`}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const fillRatio = Math.max(0, Math.min(1, clamped - i));
          return (
            <span key={i} className="relative inline-flex h-3 w-3 shrink-0">
              <Star className="h-3 w-3 text-[#C9C2B2]" />
              {fillRatio > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${Math.round(fillRatio * 100)}%` }}
                >
                  <Star className="h-3 w-3 fill-[#C07A3B] text-[#C07A3B]" />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <span className="text-[11px] font-semibold text-[#1D2B1F] tabular-nums">
        {formatRating(clamped)}
      </span>
    </div>
  );
}

/**
 * Scroll-synced side/bottom showcase panel displaying real clients for the active country.
 */
export default function CountryClientsShowcase({ country, clients, visible, flagElement }) {
  const shouldReduceMotion = useReducedMotion();
  const hasClients = Boolean(visible && country && Array.isArray(clients) && clients.length > 0);

  return (
    <AnimatePresence mode="wait">
      {hasClients ? (
        <m.aside
          key={country.code || country.name}
          data-country-showcase={country.code || country.name}
          aria-label={`Clients in ${country.name}`}
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto w-full select-text"
        >
          <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2 min-w-0">
              {flagElement}
              <h3 className="font-heading text-sm sm:text-base font-medium tracking-tight text-[#1D2B1F] truncate">
                {country.name}
              </h3>
            </div>
            <span className="shrink-0 rounded-full border border-[#D6CEC0] bg-[#FBF9F4]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#486843]">
              {clients.length} {clients.length === 1 ? "Client" : "Clients"}
            </span>
          </div>

          <div className="flex flex-row md:flex-col gap-2.5 overflow-x-auto md:overflow-x-visible md:overflow-y-auto no-scrollbar md:max-h-[410px] snap-x snap-mandatory py-0.5">
            {clients.map((client, idx) => (
              <m.article
                key={client.id || `${country.code}-${idx}`}
                data-client-card="true"
                initial={{
                  opacity: 0,
                  x: shouldReduceMotion ? 0 : 14,
                  y: shouldReduceMotion ? 0 : 6
                }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={{
                  opacity: 0,
                  x: shouldReduceMotion ? 0 : -10
                }}
                transition={{
                  duration: shouldReduceMotion ? 0.01 : 0.24,
                  delay: shouldReduceMotion ? 0 : idx * 0.045,
                  ease: [0.22, 1, 0.36, 1]
                }}
                className="min-w-[248px] max-w-[272px] sm:min-w-[264px] md:min-w-0 md:max-w-none shrink-0 snap-start rounded-2xl border border-[#D6CEC0]/90 bg-[#FBF9F4]/95 backdrop-blur-md p-3 shadow-[0_8px_24px_rgba(25,35,22,0.08)]"
              >
                <div className="flex items-start gap-2.5">
                  <ClientAvatar photo={client.photo} name={client.name} />
                  <div className="min-w-0 flex-1 space-y-1">
                    {client.name && (
                      <h4 className="font-heading text-[14px] sm:text-[15px] font-semibold text-[#1D2B1F] leading-snug truncate">
                        {client.name}
                      </h4>
                    )}
                    {client.company && (
                      <p className="text-[10.5px] font-medium text-[#526B55] leading-tight truncate">
                        {client.company}
                      </p>
                    )}
                    <RatingStars rating={client.rating} />
                  </div>
                </div>
                {client.testimonial && (
                  <p className="mt-2 text-[11.5px] sm:text-xs text-[#3C4A3E] leading-relaxed line-clamp-2">
                    {client.testimonial}
                  </p>
                )}
              </m.article>
            ))}
          </div>
        </m.aside>
      ) : null}
    </AnimatePresence>
  );
}
