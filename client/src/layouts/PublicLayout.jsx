import { useEffect, useRef } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "../components/layout/Footer.jsx";
import Navbar from "../components/layout/Navbar.jsx";
import { ConnectedPageBackground } from "../components/ui/ConnectedSectionBackground.jsx";
import { useSiteSettings } from "../lib/useSiteSettings.js";

export default function PublicLayout() {
  const { settings } = useSiteSettings();
  const location = useLocation();
  const mainRef = useRef(null);
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    if (settings?.metaTitle) {
      document.title = settings.metaTitle;
    }
    if (settings?.metaDescription) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute("content", settings.metaDescription);
    }
  }, [settings?.metaTitle, settings?.metaDescription]);

  if (settings?.maintenanceMode) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F4EC] px-6 text-center text-forest">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-site">
          Scheduled Maintenance
        </p>
        <h1 className="mt-3 font-heading text-3xl sm:text-4xl font-normal text-forest">
          {settings.siteName || "THE EDITING TABLE"}
        </h1>
        <p className="mt-3 max-w-md text-sm text-sage-muted leading-relaxed">
          We are refining our post-production suite experience and will return online shortly.
        </p>
      </div>
    );
  }

  return (
    <LazyMotion features={domAnimation}>
      <div className="relative flex min-h-dvh flex-col overflow-x-clip text-forest">
        <Navbar />
        <m.main
          ref={mainRef}
          initial={isHomePage ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          id="main-content"
          className={`relative flex-1 ${isHomePage ? "" : "bg-[#F7F4EC]"}`}
        >
          {!isHomePage && (
            <ConnectedPageBackground key={location.pathname} containerRef={mainRef} />
          )}
          <div className={isHomePage ? undefined : "relative z-10"}>
            <Outlet />
          </div>
        </m.main>
        <Footer />
      </div>
    </LazyMotion>
  );
}
