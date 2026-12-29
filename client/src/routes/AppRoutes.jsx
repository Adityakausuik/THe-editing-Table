import { Suspense, lazy, useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import ErrorBoundary from "../layouts/ErrorLayout.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import ScrollToTop from "./ScrollToTop.jsx";
import { AdminProvider } from "../admin/AdminContext.jsx";
import LoadingScreen from "../components/ui/LoadingScreen.jsx";
const ChristmasThemeProvider = lazy(() => import("../../../christmas-theme/components/ChristmasThemeProvider.jsx"));

const CHRISTMAS_THEME_ENABLED = import.meta.env.VITE_CHRISTMAS_THEME !== "false";

function DeferredChristmasTheme() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Festive decoration is non-critical. Yield to initial content and input
    // before mounting its SVG layers and canvas.
    let idleId;
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(() => setReady(true), { timeout: 2000 });
      } else {
        setReady(true);
      }
    }, 2500);
    return () => {
      window.clearTimeout(timer);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
    };
  }, []);
  return ready ? <ChristmasThemeProvider enabled /> : null;
}

function AdminScope() {
  return (
    <AdminProvider>
      <Outlet />
    </AdminProvider>
  );
}

// Public Pages (Lazy Loaded)
const HomePage = lazy(() => import("../pages/HomePage.jsx"));
const AboutPage = lazy(() => import("../pages/AboutPage.jsx"));
const ServicesPage = lazy(() => import("../pages/ServicesPage.jsx"));
const ServiceDetailPage = lazy(() => import("../pages/ServiceDetailPage.jsx"));
const PortfolioPage = lazy(() => import("../pages/PortfolioPage.jsx"));
const ContactPage = lazy(() => import("../pages/ContactPage.jsx"));
const BlogListingPage = lazy(() => import("../pages/BlogListingPage.jsx"));
const BlogDetailPage = lazy(() => import("../pages/BlogDetailPage.jsx"));
const BrandCollaborationsPage = lazy(() => import("../pages/BrandCollaborationsPage.jsx"));
const BrandCollaborationDetailPage = lazy(() => import("../pages/BrandCollaborationDetailPage.jsx"));
const CareersPage = lazy(() => import("../pages/CareersPage.jsx"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage.jsx"));

// Admin CMS Pages (Lazy Loaded)
const AdminLoginPage = lazy(() => import("../admin/AdminLoginPage.jsx"));
const AdminLayout = lazy(() => import("../admin/AdminLayout.jsx"));
const DashboardOverview = lazy(() => import("../admin/modules/DashboardOverview.jsx"));
const ServicesCMS = lazy(() => import("../admin/modules/ServicesCMS.jsx"));
const PortfolioCMS = lazy(() => import("../admin/modules/PortfolioCMS.jsx"));
const CollaborationsCMS = lazy(() => import("../admin/modules/CollaborationsCMS.jsx"));
const BlogCMS = lazy(() => import("../admin/modules/BlogCMS.jsx"));
const AboutMeCMS = lazy(() => import("../admin/modules/AboutMeCMS.jsx"));
const TeamCMS = lazy(() => import("../admin/modules/TeamCMS.jsx"));
const CareersCMS = lazy(() => import("../admin/modules/CareersCMS.jsx"));
const EnquiriesCMS = lazy(() => import("../admin/modules/EnquiriesCMS.jsx"));
const ContactSettingsCMS = lazy(() => import("../admin/modules/ContactSettingsCMS.jsx"));
const ReviewsCMS = lazy(() => import("../admin/modules/ReviewsCMS.jsx"));
const MediaLibraryCMS = lazy(() => import("../admin/modules/MediaLibraryCMS.jsx"));
const SettingsCMS = lazy(() => import("../admin/modules/SettingsCMS.jsx"));
const UsersCMS = lazy(() => import("../admin/modules/UsersCMS.jsx"));
const AuditLogsCMS = lazy(() => import("../admin/modules/AuditLogsCMS.jsx"));
const SecurityProfile = lazy(() => import("../admin/modules/SecurityProfile.jsx"));
const TwoFactorAdmin = lazy(() => import("../admin/modules/TwoFactorAdmin.jsx"));
const SecurityPolicyCMS = lazy(() => import("../admin/modules/SecurityPolicyCMS.jsx"));

function LoadingFallback() {
  return <LoadingScreen />;
}

export default function AppRoutes() {
  const location = useLocation();
  const isChristmasEnabled = CHRISTMAS_THEME_ENABLED && !location.pathname.startsWith("/admin");

  return (
    <ErrorBoundary>
      <ScrollToTop />
      {isChristmasEnabled && (
        <Suspense fallback={null}>
          <DeferredChristmasTheme />
        </Suspense>
      )}
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
            {/* Public Layout & Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/aboutus" element={<Navigate to="/about" replace />} />
              <Route path="/about-me" element={<Navigate to="/about" replace />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/servicesdetails/:slug" element={<ServiceDetailPage />} />
              <Route path="/portfolio" element={<PortfolioPage />} />
              <Route path="/wedding" element={<Navigate to="/portfolio" replace />} />
              <Route path="/weddings" element={<Navigate to="/portfolio" replace />} />
              <Route path="/contactus" element={<ContactPage />} />
              <Route path="/contact" element={<Navigate to="/contactus" replace />} />
              <Route path="/blog" element={<BlogListingPage />} />
              <Route path="/blogs" element={<Navigate to="/blog" replace />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/blogs/:slug" element={<BlogDetailPage />} />
              <Route path="/brand-collaborations" element={<BrandCollaborationsPage />} />
              <Route path="/brand-collaborations/:slug" element={<BrandCollaborationDetailPage />} />
              <Route path="/team" element={<Navigate to="/about#team" replace />} />
              <Route path="/team/:slug" element={<Navigate to="/about#team" replace />} />
              <Route path="/founder" element={<Navigate to="/about" replace />} />
              <Route path="/careers" element={<CareersPage />} />
            </Route>

            {/* Admin CMS Routes */}
            <Route element={<AdminScope />}>
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardOverview />} />
                <Route path="partners" element={<Navigate to="/admin/portfolio" replace />} />
                <Route path="services" element={<ServicesCMS />} />
                <Route path="portfolio" element={<PortfolioCMS />} />
                <Route path="video-showcase" element={<Navigate to="/admin/collaborations" replace />} />
                <Route path="photo-showcase" element={<Navigate to="/admin/portfolio" replace />} />
                <Route path="wedding-gallery" element={<Navigate to="/admin/portfolio" replace />} />
                <Route path="collaborations" element={<CollaborationsCMS />} />
                <Route path="blog" element={<BlogCMS />} />
                <Route path="about-me" element={<AboutMeCMS />} />
                <Route path="team" element={<TeamCMS />} />
                <Route path="careers" element={<CareersCMS />} />
                <Route path="contact-settings" element={<ContactSettingsCMS />} />
                <Route path="enquiries" element={<EnquiriesCMS />} />
                <Route path="reviews" element={<ReviewsCMS />} />
                <Route path="media" element={<MediaLibraryCMS />} />
                <Route path="settings" element={<SettingsCMS />} />
                <Route path="users" element={<UsersCMS />} />
                <Route path="audit-logs" element={<AuditLogsCMS />} />
                <Route path="security" element={<SecurityProfile />} />
                <Route path="security/two-factor" element={<TwoFactorAdmin />} />
                <Route path="security/policy" element={<SecurityPolicyCMS />} />
              </Route>
            </Route>

            {/* Catch-all 404 Route */}
            <Route element={<PublicLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
    </ErrorBoundary>
  );
}
