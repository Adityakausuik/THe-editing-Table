import { m, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Calendar, ChevronRight, MapPin, Play, Star } from "lucide-react";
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

function formatCoordsLabel(lat, lon) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return "";
  const nLat = Number(lat);
  const nLon = Number(lon);
  const latStr = `${Math.abs(nLat).toFixed(2)}° ${nLat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(nLon).toFixed(2)}° ${nLon >= 0 ? "E" : "W"}`;
  return `${latStr}, ${lonStr}`;
}

function ClientAvatar({ photo, name, large = false }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return null;

  return (
    <div
      className={
        large
          ? "h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-lg"
          : "h-6 w-6 sm:h-10 sm:w-10 lg:h-11 lg:w-11 shrink-0 overflow-hidden rounded-lg"
      }
    >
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

function PortfolioThumb({ src, alt, hasVideo, large = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;

  return (
    <div
      data-portfolio-thumb="true"
      className={
        large
          ? "relative h-24 w-40 sm:h-28 sm:w-48 shrink-0 overflow-hidden rounded-md"
          : "relative h-5 w-8 sm:h-9 sm:w-13 lg:h-11 lg:w-16 shrink-0 overflow-hidden rounded-md"
      }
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

function GlobalClientList({ country, clients, flagElement, shouldReduceMotion, onSelectCompany }) {
  return (
    <>
      <div className="mb-2 sm:mb-3 flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {flagElement}
          <h3 className="font-heading text-[11.5px] sm:text-sm lg:text-base font-medium tracking-tight text-[#1D2B1F] truncate">
            {country.name}
          </h3>
        </div>
        <span className="shrink-0 text-[8.5px] sm:text-[10px] font-semibold uppercase tracking-wider text-[#486843]">
          {clients.length} {clients.length === 1 ? "Client" : "Clients"}
        </span>
      </div>

      <div className="flex flex-col gap-3 sm:gap-4 lg:gap-5 overflow-y-auto no-scrollbar max-h-[calc(100svh-185px)] sm:max-h-[480px] lg:max-h-[470px] py-0.5">
        {clients.map((client, idx) => {
          const formattedDate = formatCollabDate(client.collaborationDate);
          const hasSeparatePortfolioThumb =
            Boolean(client.portfolioThumbnail) && client.portfolioThumbnail !== client.photo;
          const isInteractive = Boolean(onSelectCompany && client.isCollaboration);

          return (
            <m.article
              key={client.id || `${country.code}-${idx}`}
              data-client-item="true"
              onClick={isInteractive ? () => onSelectCompany(client.rawCollab || client) : undefined}
              initial={{
                opacity: 0,
                x: shouldReduceMotion ? 0 : 14,
                y: shouldReduceMotion ? 0 : 6
              }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0.01 : 0.24,
                delay: shouldReduceMotion ? 0 : idx * 0.045,
                ease: [0.22, 1, 0.36, 1]
              }}
              className={`w-full min-w-0 ${isInteractive ? "cursor-pointer group" : ""}`}
            >
              <div className="flex items-start gap-2 sm:gap-2.5">
                <ClientAvatar photo={client.photo} name={client.name} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <div className="min-w-0 flex-1">
                      {client.name && (
                        <h4 className="font-heading text-[11px] sm:text-[13.5px] lg:text-[14.5px] font-semibold text-[#1D2B1F] leading-tight group-hover:text-[#355A38] transition-colors">
                          {client.name}
                        </h4>
                      )}
                      {client.company && (
                        <p className="text-[9px] sm:text-[10.5px] font-medium text-[#526B55] leading-tight mt-0.5">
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

                  <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-2.5 gap-y-0.5 pt-0.5">
                    <RatingStars rating={client.rating} />
                    {formattedDate && (
                      <span
                        data-collab-date="true"
                        className="inline-flex items-center gap-0.5 sm:gap-1 text-[8.5px] sm:text-[10px] font-medium text-[#5E6E5F] tabular-nums"
                      >
                        <Calendar className="h-2.5 w-2.5 shrink-0 text-[#486843]" />
                        {formattedDate}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {client.testimonial && (
                <p className="mt-1 sm:mt-1.5 text-[9.5px] sm:text-[11px] lg:text-[11.5px] text-[#3C4A3E] leading-[1.35] sm:leading-relaxed line-clamp-3 sm:line-clamp-2">
                  {client.testimonial}
                </p>
              )}
            </m.article>
          );
        })}
      </div>
    </>
  );
}

function CountryZoomPanel({ country, flagElement, onSelectCity, onSelectCompany, shouldReduceMotion }) {
  const cities = Array.isArray(country?.cities) ? country.cities : [];
  const unassignedClients = Array.isArray(country?.unassignedClients) ? country.unassignedClients : [];

  return (
    <>
      <div className="pb-2.5 border-b border-[#D8D2C2]/60">
        <div className="flex items-center gap-2">
          {flagElement}
          <h3 className="font-heading text-base sm:text-xl font-medium tracking-tight text-[#1D2B1F] truncate">
            {country.name}
          </h3>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-[11px] font-medium text-[#486843]">
          <span>
            {cities.length} {cities.length === 1 ? "City" : "Cities"}
          </span>
          <span>·</span>
          <span>
            {country.clientCount || 0} {(country.clientCount || 0) === 1 ? "Client" : "Clients"}
          </span>
          {country.averageRating && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#1D2B1F] font-semibold">
                <Star className="h-3 w-3 fill-[#C07A3B] text-[#C07A3B]" />
                {Number(country.averageRating).toFixed(1)}/5
              </span>
            </>
          )}
        </div>
      </div>

      <div className="overflow-y-auto no-scrollbar max-h-[250px] sm:max-h-[420px] pt-2.5 space-y-4">
        {cities.length > 0 ? (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#526B55] mb-1.5">
              Select a City to Inspect Collaborations
            </p>
            <div className="divide-y divide-[#D8D2C2]/50">
              {cities.map((city, idx) => (
                <m.button
                  key={city.id}
                  type="button"
                  data-city-item={city.name}
                  onClick={() => onSelectCity && onSelectCity(city)}
                  initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: shouldReduceMotion ? 0 : idx * 0.04, duration: 0.2 }}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left bg-transparent border-0 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#C07A3B] shrink-0" />
                      <span className="font-heading text-sm sm:text-base font-medium text-[#1D2B1F] group-hover:text-[#3A5F3D] transition-colors truncate">
                        {city.name}
                      </span>
                    </div>
                    {city.clients.length > 0 && (
                      <p className="mt-0.5 pl-5 text-[10.5px] sm:text-[11px] text-[#526B55] truncate">
                        {city.clients.map((c) => c.brandName || c.name).join(" · ")}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] sm:text-[11px] font-semibold text-[#486843]">
                      {city.clientCount} {city.clientCount === 1 ? "Studio" : "Studios"}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#526B55] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </m.button>
              ))}
            </div>
          </div>
        ) : unassignedClients.length === 0 ? (
          <p className="py-2 text-xs text-[#526B55] leading-relaxed">
            Global production presence active in {country.name}. City collaborations added for this country in the database will appear here and on the globe.
          </p>
        ) : null}

        {unassignedClients.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#526B55] mb-1.5">
              Collaborations in {country.name}
            </p>
            <div className="divide-y divide-[#D8D2C2]/50">
              {unassignedClients.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectCompany && onSelectCompany(comp)}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left bg-transparent border-0 cursor-pointer group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ClientAvatar photo={comp.clientPhoto || comp.logo || comp.coverImage} name={comp.name} />
                    <div className="min-w-0">
                      <p className="font-heading text-xs sm:text-sm font-semibold text-[#1D2B1F] group-hover:text-[#3A5F3D] truncate">
                        {comp.brandName || comp.name}
                      </p>
                      {comp.clientName && comp.clientName !== comp.brandName && (
                        <p className="text-[10px] text-[#526B55] truncate">{comp.clientName}</p>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-[#526B55] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function CityZoomPanel({ country, city, flagElement, onSelectCompany, shouldReduceMotion }) {
  const companies = Array.isArray(city?.clients) ? city.clients : [];
  const coords = formatCoordsLabel(city?.lat, city?.lon);

  return (
    <>
      <div className="pb-2.5 border-b border-[#D8D2C2]/60">
        <div className="flex items-center gap-2">
          {flagElement}
          <h3 className="font-heading text-base sm:text-xl font-medium tracking-tight text-[#1D2B1F] truncate">
            {city.name}, {country.name}
          </h3>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] sm:text-[11px] font-medium text-[#486843]">
          <span>
            {companies.length} {companies.length === 1 ? "Studio Collaboration" : "Studio Collaborations"}
          </span>
          {city.averageRating && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#1D2B1F] font-semibold">
                <Star className="h-3 w-3 fill-[#C07A3B] text-[#C07A3B]" />
                {Number(city.averageRating).toFixed(1)}/5
              </span>
            </>
          )}
          {coords && (
            <>
              <span>·</span>
              <span className="font-mono text-[9.5px] text-[#5E6E5F]">{coords}</span>
            </>
          )}
        </div>
      </div>

      <div className="overflow-y-auto no-scrollbar max-h-[255px] sm:max-h-[420px] pt-2 divide-y divide-[#D8D2C2]/55">
        {companies.length === 0 ? (
          <p className="py-3 text-xs text-[#526B55]">
            City hub configured for {city.name}. Assigned collaborations will display here.
          </p>
        ) : (
          companies.map((comp, idx) => {
            const thumb = comp.clientPhoto || comp.logo || comp.coverImage;
            const formattedDate = formatCollabDate(comp.collaborationDate);
            return (
              <m.article
                key={comp.id}
                data-city-company-item={comp.brandName || comp.name}
                initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: shouldReduceMotion ? 0 : idx * 0.045, duration: 0.22 }}
                className="py-2.5 sm:py-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectCompany && onSelectCompany(comp)}
                  className="w-full text-left bg-transparent border-0 p-0 cursor-pointer group"
                >
                  <div className="flex items-start gap-2.5">
                    <ClientAvatar photo={thumb} name={comp.brandName || comp.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-heading text-xs sm:text-[15px] font-semibold text-[#1D2B1F] group-hover:text-[#3A5F3D] transition-colors truncate">
                          {comp.brandName || comp.name}
                        </h4>
                        <ChevronRight className="h-3.5 w-3.5 text-[#526B55] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      {comp.clientName && comp.clientName !== comp.brandName && (
                        <p className="text-[10px] sm:text-[11px] font-medium text-[#526B55] truncate">
                          {comp.clientName}
                          {comp.category ? ` · ${comp.category}` : ""}
                        </p>
                      )}
                      {(!comp.clientName || comp.clientName === comp.brandName) && comp.category && (
                        <p className="text-[10px] sm:text-[11px] text-[#526B55] truncate">{comp.category}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                        <RatingStars rating={comp.rating} />
                        {formattedDate && (
                          <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-medium text-[#5E6E5F]">
                            <Calendar className="h-2.5 w-2.5 text-[#486843]" />
                            {formattedDate}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {comp.testimonial && (
                    <p className="mt-1.5 text-[10px] sm:text-[11.5px] text-[#3C4A3E] leading-relaxed line-clamp-2">
                      {comp.testimonial}
                    </p>
                  )}
                </button>
              </m.article>
            );
          })
        )}
      </div>
    </>
  );
}

function CompanyZoomPanel({
  country,
  city,
  company,
  siblingCompanies = [],
  flagElement,
  onSelectCompany,
  onBack
}) {
  const thumb = company.clientPhoto || company.logo || company.coverImage;
  const hasSeparatePortfolio = company.coverImage && company.coverImage !== thumb;
  const formattedDate = formatCollabDate(company.collaborationDate);
  const coords = formatCoordsLabel(company.latitude, company.longitude);

  return (
    <>
      <div className="pb-2.5 border-b border-[#D8D2C2]/60">
        <div className="flex items-start gap-3">
          <ClientAvatar photo={thumb} name={company.brandName || company.name} large />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              {flagElement}
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#486843] truncate">
                {[company.city || city?.name, country?.name].filter(Boolean).join(", ")}
              </span>
            </div>
            <h3 className="font-heading text-base sm:text-lg font-semibold text-[#1D2B1F] leading-snug">
              {company.brandName || company.name}
            </h3>
            {company.clientName && company.clientName !== company.brandName && (
              <p className="text-[11px] sm:text-xs font-medium text-[#526B55]">
                {company.clientName}
                {company.category ? ` · ${company.category}` : ""}
              </p>
            )}
            {(!company.clientName || company.clientName === company.brandName) && company.category && (
              <p className="text-[11px] sm:text-xs text-[#526B55]">{company.category}</p>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-y-auto no-scrollbar max-h-[245px] sm:max-h-[410px] pt-2.5 space-y-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <RatingStars rating={company.rating} />
          {formattedDate && (
            <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-[#5E6E5F]">
              <Calendar className="h-3 w-3 text-[#486843]" />
              {formattedDate}
            </span>
          )}
        </div>

        {(company.address || coords) && (
          <div className="flex items-start gap-1.5 text-[10.5px] sm:text-[11.5px] text-[#3C4A3E]">
            <MapPin className="h-3.5 w-3.5 text-[#C07A3B] shrink-0 mt-0.5" />
            <div>
              {company.address && <p className="font-medium text-[#1D2B1F]">{company.address}</p>}
              {coords && (
                <p className="font-mono text-[9.5px] text-[#5E6E5F]">
                  {coords}
                  {!company.hasExactCompanyCoords && !company.address
                    ? ` · ${company.coordPrecision === "city" ? "City location" : "Region hub"}`
                    : ""}
                </p>
              )}
            </div>
          </div>
        )}

        {company.testimonial && (
          <blockquote className="border-l-2 border-[#486843]/45 pl-2.5 text-[11px] sm:text-xs italic text-[#2B392C] leading-relaxed">
            &ldquo;{company.testimonial}&rdquo;
          </blockquote>
        )}

        {(company.fullDescription || company.shortDescription) && (
          <p className="text-[10.5px] sm:text-[11.5px] text-[#3C4A3E] leading-relaxed">
            {company.fullDescription || company.shortDescription}
          </p>
        )}

        {Array.isArray(company.deliverables) && company.deliverables.length > 0 && (
          <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] font-medium text-[#486843]">
            {company.deliverables.map((d, i) => (
              <span key={i}>• {d}</span>
            ))}
          </div>
        )}

        {(hasSeparatePortfolio || company.videoUrl) && (
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            {hasSeparatePortfolio && (
              <PortfolioThumb
                src={company.coverImage}
                alt={company.brandName || company.name}
                hasVideo={Boolean(company.videoUrl)}
                large
              />
            )}
            {company.videoUrl && (
              <a
                href={company.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D2B1F] underline underline-offset-4 hover:text-[#486843]"
              >
                Watch Collaboration Reel
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {siblingCompanies.length > 1 && (
          <div className="pt-2 border-t border-[#D8D2C2]/50">
            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#526B55] mb-1">
              More in {city?.name || country?.name}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {siblingCompanies.map((sib) => {
                const isCurrent = sib.id === company.id;
                return (
                  <button
                    key={sib.id}
                    type="button"
                    onClick={() => onSelectCompany && onSelectCompany(sib)}
                    className={`bg-transparent border-0 p-0 text-[11px] cursor-pointer transition-colors ${
                      isCurrent
                        ? "font-semibold text-[#1D2B1F] underline underline-offset-4"
                        : "font-medium text-[#526B55] hover:text-[#1D2B1F]"
                    }`}
                  >
                    {sib.brandName || sib.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 bg-transparent border-0 p-0 pt-1 text-[11px] font-semibold text-[#486843] hover:text-[#1D2B1F] cursor-pointer"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to {city ? city.name : country?.name}
          </button>
        )}
      </div>
    </>
  );
}

/**
 * Borderless multi-level Global Reach information & client showcase panel.
 * Single direct <m.aside> inside <AnimatePresence mode="wait"> prevents stuck exit states.
 */
export default function CountryClientsShowcase({
  viewLevel = "global",
  country,
  clients = [],
  selectedCity = null,
  selectedCompany = null,
  visible = false,
  flagElement = null,
  onSelectCity,
  onSelectCompany,
  onBack
}) {
  const shouldReduceMotion = useReducedMotion();

  let activePanel = null;
  let panelKey = "";
  let panelAttrs = {};

  if (viewLevel === "company" && country && selectedCompany) {
    const siblings = selectedCity?.clients?.length ? selectedCity.clients : country.clients || [];
    panelKey = `company-${selectedCompany.id}`;
    panelAttrs = {
      "data-location-panel": "company",
      "data-company-name": selectedCompany.brandName || selectedCompany.name,
      "aria-label": `Collaboration details for ${selectedCompany.brandName || selectedCompany.name}`
    };
    activePanel = (
      <CompanyZoomPanel
        country={country}
        city={selectedCity}
        company={selectedCompany}
        siblingCompanies={siblings}
        flagElement={flagElement}
        onSelectCompany={onSelectCompany}
        onBack={onBack}
      />
    );
  } else if (viewLevel === "city" && country && selectedCity) {
    panelKey = `city-${selectedCity.id}`;
    panelAttrs = {
      "data-location-panel": "city",
      "data-city-name": selectedCity.name,
      "aria-label": `Companies and studios in ${selectedCity.name}`
    };
    activePanel = (
      <CityZoomPanel
        country={country}
        city={selectedCity}
        flagElement={flagElement}
        onSelectCompany={onSelectCompany}
        shouldReduceMotion={shouldReduceMotion}
      />
    );
  } else if (viewLevel === "country" && country) {
    panelKey = `country-${country.code}`;
    panelAttrs = {
      "data-location-panel": "country",
      "data-country-code": country.code,
      "aria-label": `${country.name} locations and collaborations`
    };
    activePanel = (
      <CountryZoomPanel
        country={country}
        flagElement={flagElement}
        onSelectCity={onSelectCity}
        onSelectCompany={onSelectCompany}
        shouldReduceMotion={shouldReduceMotion}
      />
    );
  } else if (visible && country && Array.isArray(clients) && clients.length > 0) {
    panelKey = `global-${country.code || country.name}`;
    panelAttrs = {
      "data-country-showcase": country.code || country.name,
      "aria-label": `Clients in ${country.name}`
    };
    activePanel = (
      <GlobalClientList
        country={country}
        clients={clients}
        flagElement={flagElement}
        shouldReduceMotion={shouldReduceMotion}
        onSelectCompany={onSelectCompany}
      />
    );
  }

  if (!activePanel) return null;

  return (
    <m.aside
      key={panelKey}
      {...panelAttrs}
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto w-full select-text"
    >
      {activePanel}
    </m.aside>
  );
}
