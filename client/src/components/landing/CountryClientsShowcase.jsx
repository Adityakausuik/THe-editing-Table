import { m, useReducedMotion } from "framer-motion";
import { Calendar, Play, Star } from "lucide-react";
import { useState } from "react";
import { mediaUrl } from "../../lib/api.js";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatRating(rating) {
  const num = Number(rating);
  if (!Number.isFinite(num) || num <= 0) return "";
  const clamped = Math.min(5, Math.round(num * 10) / 10);
  return `${clamped.toFixed(1)}/5`;
}

function formatCollabDate(rawDate) {
  const clean = String(rawDate || "").trim();
  if (!clean) return "";
  const isoMatch = clean.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIdx = Number(isoMatch[2]) - 1;
    const monthLabel = SHORT_MONTHS[monthIdx];
    if (monthLabel) return `${monthLabel} ${year}`;
  }
  return clean;
}

function ClientAvatar({ photo, name }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return null;

  return (
    <div className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 overflow-hidden rounded-full">
      <img
        src={mediaUrl(photo)}
        alt={name ? `${name} portrait` : "Client portrait"}
        loading="eager"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function PortfolioThumb({ src, alt, hasVideo }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;

  return (
    <div
      data-portfolio-thumb="true"
      className="relative h-10 w-16 sm:h-12 sm:w-20 shrink-0 overflow-hidden rounded-lg"
    >
      <img
        src={mediaUrl(src)}
        alt={alt ? `${alt} project thumbnail` : "Portfolio thumbnail"}
        loading="eager"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      {hasVideo && (
        <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#152417]/75 text-[#FBF9F4]">
          <Play className="h-2.5 w-2.5 fill-current" />
        </span>
      )}
    </div>
  );
}

function RatingStars({ rating }) {
  const num = Number(rating);
  if (!Number.isFinite(num) || num <= 0) return null;
  const clamped = Math.min(5, Math.max(0, num));

  return (
    <div className="inline-flex items-center gap-1 sm:gap-1.5 shrink-0" aria-label={`Rated ${clamped.toFixed(1)} out of 5`}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const fillRatio = Math.max(0, Math.min(1, clamped - i));
          return (
            <span key={i} className="relative inline-flex h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0">
              <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[#C9C2B2]" />
              {fillRatio > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${Math.round(fillRatio * 100)}%` }}
                >
                  <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-[#C07A3B] text-[#C07A3B]" />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <span className="text-[9.5px] sm:text-[11px] font-semibold text-[#1D2B1F] tabular-nums">
        {formatRating(clamped)}
      </span>
    </div>
  );
}

/**
 * Scroll-synced borderless client showcase panel rendered seamlessly beside the globe on desktop and beneath it on mobile.
 */
export default function CountryClientsShowcase({ country, clients, visible, flagElement }) {
  const shouldReduceMotion = useReducedMotion();
  const hasClients = Boolean(visible && country && Array.isArray(clients) && clients.length > 0);
  if (!hasClients) return null;

  return (
    <m.aside
      key={country.code || country.name}
      data-country-showcase={country.code || country.name}
      aria-label={`Clients in ${country.name}`}
      initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto w-full select-text"
    >
      <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {flagElement}
          <h4 className="font-heading text-sm sm:text-base font-medium tracking-tight text-[#1D2B1F] truncate">
            {country.name}
          </h4>
        </div>
        <span className="shrink-0 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.08em] text-[#526B55]">
          {clients.length} {clients.length === 1 ? "Partner" : "Partners"}
        </span>
      </div>

      <div className="flex flex-col gap-5 sm:gap-6">
        {clients.map((client, idx) => {
          const formattedDate = formatCollabDate(client.collaborationDate);
          const hasSeparatePortfolioThumb =
            Boolean(client.portfolioThumbnail) && client.portfolioThumbnail !== client.photo;

          return (
            <m.article
              key={client.id || `${country.code}-${idx}`}
              data-client-item="true"
              initial={{
                opacity: shouldReduceMotion ? 1 : 0,
                y: shouldReduceMotion ? 0 : 6
              }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0.01 : 0.22,
                delay: shouldReduceMotion ? 0 : idx * 0.04,
                ease: [0.22, 1, 0.36, 1]
              }}
              className="w-full min-w-0"
            >
              <div className="flex items-start gap-3">
                <ClientAvatar photo={client.photo} name={client.name} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {client.name && (
                        <h5 className="font-heading text-[14.5px] sm:text-[15.5px] font-semibold text-[#1D2B1F] leading-snug">
                          {client.name}
                        </h5>
                      )}
                      {client.company && (
                        <p className="text-[11px] sm:text-xs font-medium text-[#526B55] leading-snug mt-0.5">
                          {client.company}
                        </p>
                      )}
                    </div>
                    {hasSeparatePortfolioThumb && (
                      <PortfolioThumb
                        src={client.portfolioThumbnail}
                        alt={client.company || client.name}
                        hasVideo={Boolean(client.videoUrl)}
                      />
                    )}
                  </div>

                  {(client.rating || formattedDate) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                      <RatingStars rating={client.rating} />
                      {formattedDate && (
                        <span
                          data-collab-date="true"
                          className="inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-medium text-[#5E6E5F] tabular-nums"
                        >
                          <Calendar className="h-3 w-3 shrink-0 text-[#486843]" />
                          {formattedDate}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {client.testimonial && (
                <p className="mt-2 text-xs sm:text-[13px] text-[#3C4A3E] leading-relaxed line-clamp-4">
                  {client.testimonial}
                </p>
              )}
            </m.article>
          );
        })}
      </div>
    </m.aside>
  );
}
