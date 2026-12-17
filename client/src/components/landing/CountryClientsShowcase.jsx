import { useEffect, useMemo, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import { mediaUrl } from "../../lib/api.js";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getInitials(name, company) {
  const src = String(name || company || "").trim();
  if (!src) return "ET";
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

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

/**
 * Displays uploaded client portrait / partner logo or a muted antique-gold monogram placeholder badge.
 */
function ClientAvatar({ photo, name, company }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [photo]);
  const initials = getInitials(name, company);

  if (photo && !failed) {
    return (
      <div className="h-9 w-9 md:h-10 md:w-10 lg:h-11 lg:w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-[#9F7D43]/40 bg-[#9F7D43] shadow-[0_4px_12px_rgba(125,94,45,0.22)]">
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

  return (
    <div
      data-avatar-placeholder="true"
      aria-label={`${name || company || "Partner"} placeholder avatar`}
      className="flex h-9 w-9 md:h-10 md:w-10 lg:h-11 lg:w-11 shrink-0 items-center justify-center rounded-full bg-[#9F7D43] text-[#FAF7EE] ring-2 ring-[#D5B57A]/45 shadow-[0_4px_12px_rgba(125,94,45,0.22)] font-heading text-xs lg:text-sm font-semibold tracking-wider"
    >
      {initials}
    </div>
  );
}

function PortfolioThumb({ src, alt, hasVideo }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed) return null;

  return (
    <div
      data-portfolio-thumb="true"
      className="relative h-8 w-12 sm:h-10 sm:w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-[#1D2B1F]/12 shadow-xs"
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
        <span className="absolute bottom-0.5 right-0.5 flex h-3 w-3 sm:h-3.5 sm:w-3.5 items-center justify-center rounded-full bg-[#152417]/80 text-[#FBF9F4]">
          <Play className="h-1.5 w-1.5 sm:h-2 sm:w-2 fill-current" />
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
    <div
      className="inline-flex items-center gap-0.5 sm:gap-1.5 shrink-0"
      aria-label={`Rated ${clamped.toFixed(1)} out of 5`}
    >
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const fillRatio = Math.max(0, Math.min(1, clamped - i));
          return (
            <span
              key={i}
              className="relative inline-flex h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0"
            >
              <Star className="h-full w-full text-[#C9C2B2]" />
              {fillRatio > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${Math.round(fillRatio * 100)}%` }}
                >
                  <Star className="h-full w-full fill-[#D59A2B] text-[#D59A2B]" />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <span className="text-[10.5px] sm:text-[11px] font-bold text-[#141E15] tabular-nums">
        {formatRating(clamped)}
      </span>
    </div>
  );
}

/**
 * Editorial client proof & partner logo switcher synced with the active 3D globe destination.
 */
export default function CountryClientsShowcase({ country, clients, visible, flagElement }) {
  const shouldReduceMotion = useReducedMotion();
  const firstTestimonialIndex = useMemo(() => {
    if (!Array.isArray(clients) || clients.length === 0) return 0;
    const idx = clients.findIndex((c) => Boolean(c?.testimonial && String(c.testimonial).trim()));
    return idx >= 0 ? idx : 0;
  }, [clients]);

  const [selectedIdx, setSelectedIdx] = useState(firstTestimonialIndex);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setSelectedIdx(firstTestimonialIndex);
    setExpanded(false);
  }, [country?.code, firstTestimonialIndex, clients?.length]);

  const hasClients = Boolean(visible && country && Array.isArray(clients) && clients.length > 0);
  if (!hasClients) return null;

  const safeIdx = selectedIdx >= 0 && selectedIdx < clients.length ? selectedIdx : 0;
  const activeClient = clients[safeIdx] || clients[0];
  const formattedDate = formatCollabDate(activeClient.collaborationDate);
  const locationLabel = [activeClient.city, country.name].filter(Boolean).join(", ");
  const hasSeparatePortfolioThumb =
    Boolean(activeClient.portfolioThumbnail) && activeClient.portfolioThumbnail !== activeClient.photo;
  const isLongTestimonial = Boolean(activeClient.testimonial && activeClient.testimonial.length > 180);

  return (
    <m.aside
      key={country.code || country.name}
      data-country-showcase={country.code || country.name}
      aria-label={`Clients in ${country.name}`}
      initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto w-full select-text pt-1 sm:pt-2"
    >
      {/* Active Partner Editorial Header & Details */}
      <article data-client-item="true" className="w-full min-w-0">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <ClientAvatar
            photo={activeClient.photo}
            name={activeClient.name}
            company={activeClient.company}
          />

          <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            {/* Client Name + Studio/Company Split */}
            <div className="min-w-0">
              {activeClient.name && (
                <h5 className="font-heading text-[13px] md:text-[14px] lg:text-[15.5px] font-semibold text-[#121713] leading-tight truncate">
                  {activeClient.name}
                </h5>
              )}
              {activeClient.company && (
                <p className="text-[11px] md:text-[11.5px] lg:text-[12px] font-medium text-[#4F5D50] leading-tight truncate">
                  {activeClient.company}
                </p>
              )}
            </div>

            {/* Subtle Divider + Star Rating & Collaboration Date */}
            {(activeClient.rating || formattedDate) && (
              <div className="flex flex-col items-start sm:border-l sm:border-[#263D2D]/15 sm:pl-3 min-w-0">
                <RatingStars rating={activeClient.rating} />
                {formattedDate && (
                  <span
                    data-collab-date="true"
                    className="inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-medium text-[#4E5C50] tabular-nums mt-0.5"
                  >
                    <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 text-[#225C35]" />
                    {formattedDate}
                  </span>
                )}
              </div>
            )}

            {hasSeparatePortfolioThumb && (
              <PortfolioThumb
                src={activeClient.portfolioThumbnail}
                alt={activeClient.company || activeClient.name}
                hasVideo={Boolean(activeClient.videoUrl)}
              />
            )}
          </div>
        </div>

        {/* Editorial Quoted Feedback with Vertical Accent Hairline */}
        {activeClient.testimonial && (
          <div className="mt-2 sm:mt-2.5">
            <blockquote
              data-collab-testimonial="true"
              className={`border-l-2 border-[#263D2D]/30 pl-2.5 sm:pl-3 text-[11px] sm:text-[12.5px] lg:text-[13px] italic text-[#364438] leading-snug sm:leading-relaxed ${
                expanded ? "" : "line-clamp-3 sm:line-clamp-4"
              }`}
            >
              <span className="not-italic font-heading text-[#225C35] mr-1">&ldquo;</span>
              {activeClient.testimonial}
            </blockquote>
            {isLongTestimonial && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-1 pl-3 text-[10.5px] font-semibold text-[#1D5E32] hover:underline cursor-pointer"
              >
                {expanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}
      </article>

      {/* Subtle Partner Logos / Badges Bar & Flag Indicator when Multiple Partners Exist */}
      <div className="mt-2 sm:mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {flagElement}
          {locationLabel && (
            <span
              data-collab-location="true"
              className="text-[10.5px] sm:text-[11px] font-medium text-[#3F4E41] truncate max-w-[155px] sm:max-w-[210px]"
            >
              {locationLabel}
            </span>
          )}
          {clients.length > 1 && (
            <div className="flex items-center -space-x-1 sm:-space-x-1.5 pl-0.5 sm:pl-1" role="tablist" aria-label="Switch partner">
              {clients.map((partner, idx) => {
                const active = idx === safeIdx;
                const badgeText = getInitials(partner.name, partner.company);
                const imgSrc = partner.brandLogo || partner.logo || partner.photo;
                const partnerLabel = [partner.name, partner.company].filter(Boolean).join(" — ") || `Partner ${idx + 1}`;
                return (
                  <button
                    key={partner.id || `${country.code}-partner-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={partner.company || partner.name || `Partner ${idx + 1}`}
                    title={partnerLabel}
                    onClick={() => {
                      setSelectedIdx(idx);
                      setExpanded(false);
                    }}
                    className={`relative flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full overflow-hidden border transition-transform duration-200 cursor-pointer ${
                      active
                        ? "border-[#16512B] bg-[#16512B] text-white scale-105 z-10 shadow-xs"
                        : "border-white bg-[#EAE6DC] text-[#263D2D] hover:scale-105"
                    }`}
                  >
                    {imgSrc ? (
                      <img
                        src={mediaUrl(imgSrc)}
                        alt={partner.company || partner.name}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <span className="font-heading text-[10px] font-semibold leading-none">
                        {badgeText}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {clients.length > 1 && (
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                aria-label="Previous testimonial"
                onClick={() => {
                  setSelectedIdx((prev) => (prev - 1 + clients.length) % clients.length);
                  setExpanded(false);
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[#263D2D]/15 bg-white/80 text-[#263D2D] hover:bg-white transition cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                aria-label="Next testimonial"
                onClick={() => {
                  setSelectedIdx((prev) => (prev + 1) % clients.length);
                  setExpanded(false);
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[#263D2D]/15 bg-white/80 text-[#263D2D] hover:bg-white transition cursor-pointer"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
          <span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#526B55] tabular-nums">
            {clients.length > 1 ? `${safeIdx + 1}/${clients.length} Partners` : "1 Partner"}
          </span>
        </div>
      </div>
    </m.aside>
  );
}
