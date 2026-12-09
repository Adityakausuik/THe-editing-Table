import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { requireMinimumRole, requireRole } from "../middleware/rbac.js";
import {
  getDashboardStats,
  servicesCMS,
  portfolioCMS,
  collaborationsCMS,
  blogCMS,
  teamCMS,
  getEnquiries,
  updateEnquiryStatus,
  deleteEnquiry,
  getSiteSettings,
  getAdminSiteSettings,
  updateSiteSetting,
  getAuditLogs,
  getUsers,
  createUser,
  deleteUser,
  getGlobalReachSettings,
  updateGlobalReachSettings,
  seedCollaborationsDemo,
  clearCollaborationsDemo
} from "../controllers/cms.controller.js";
import {
  getPublicAboutMe,
  getAdminAboutMe,
  updateAboutMe
} from "../controllers/aboutMe.controller.js";

const router = Router();

// Helper to register standard REST CRUD routes for a module
function registerModuleRoutes(modulePath, controller) {
  // Public Endpoint
  router.get(`/${modulePath}`, controller.getAll);

  // Admin Endpoints
  router.get(`/${modulePath}/admin`, authenticate, requireMinimumRole("editor"), controller.getAdmin);
  router.post(`/${modulePath}`, authenticate, requireMinimumRole("editor"), controller.create);
  router.put(`/${modulePath}/reorder`, authenticate, requireMinimumRole("editor"), controller.reorder);
  router.patch(`/${modulePath}/reorder`, authenticate, requireMinimumRole("editor"), controller.reorder);
  router.post(`/${modulePath}/bulk-delete`, authenticate, requireMinimumRole("editor"), controller.bulkDelete);
  router.put(`/${modulePath}/:id`, authenticate, requireMinimumRole("editor"), controller.update);
  router.patch(`/${modulePath}/:id`, authenticate, requireMinimumRole("editor"), controller.update);
  router.patch(`/${modulePath}/:id/status`, authenticate, requireMinimumRole("editor"), controller.updateStatus);
  router.delete(`/${modulePath}/:id`, authenticate, requireMinimumRole("editor"), controller.delete);
  router.get(`/${modulePath}/:id`, controller.getOne);
}

// Public Settings Read Endpoint
router.get("/settings/admin", authenticate, requireMinimumRole("admin"), getAdminSiteSettings);
router.get("/settings", getSiteSettings);

// Register Module Routes
registerModuleRoutes("services", servicesCMS);
registerModuleRoutes("portfolio", portfolioCMS);

// Global Reach Countries & Marquee (must precede generic /collaborations/:id)
router.get("/collaborations/global-reach/admin", authenticate, requireMinimumRole("editor"), getGlobalReachSettings);
router.get("/collaborations/global-reach", getGlobalReachSettings);
router.put("/collaborations/global-reach", authenticate, requireMinimumRole("admin"), updateGlobalReachSettings);
router.post("/collaborations/global-reach", authenticate, requireMinimumRole("admin"), updateGlobalReachSettings);
router.get("/global-reach/admin", authenticate, requireMinimumRole("editor"), getGlobalReachSettings);
router.get("/global-reach", getGlobalReachSettings);
router.put("/global-reach", authenticate, requireMinimumRole("admin"), updateGlobalReachSettings);
router.post("/global-reach", authenticate, requireMinimumRole("admin"), updateGlobalReachSettings);

// Admin-only Demo Seeding & Safe Removal (must precede generic /collaborations/:id)
router.post("/collaborations/demo/seed", authenticate, requireMinimumRole("admin"), seedCollaborationsDemo);
router.delete("/collaborations/demo", authenticate, requireMinimumRole("admin"), clearCollaborationsDemo);

registerModuleRoutes("collaborations", collaborationsCMS);
registerModuleRoutes("blog", blogCMS);
registerModuleRoutes("blogs", blogCMS);
registerModuleRoutes("team", teamCMS);

// About Me Content Endpoints
router.get("/about-me", getPublicAboutMe);
router.get("/about-me/admin", authenticate, requireMinimumRole("editor"), getAdminAboutMe);
router.put("/about-me", authenticate, requireMinimumRole("editor"), updateAboutMe);
router.post("/about-me", authenticate, requireMinimumRole("editor"), updateAboutMe);

// Overview Dashboard Stats
router.get("/stats", authenticate, requireMinimumRole("editor"), getDashboardStats);

// Enquiries Management
router.get("/enquiries", authenticate, requireMinimumRole("editor"), getEnquiries);
router.patch("/enquiries/:id/status", authenticate, requireMinimumRole("editor"), updateEnquiryStatus);
router.delete("/enquiries/:id", authenticate, requireMinimumRole("editor"), deleteEnquiry);

// Site Settings
router.post("/settings", authenticate, requireMinimumRole("admin"), updateSiteSetting);

// Audit Logs & User Management
router.get("/audit-logs", authenticate, requireRole("superadmin"), getAuditLogs);
router.get("/users", authenticate, requireRole("superadmin"), getUsers);
router.post("/users", authenticate, requireRole("superadmin"), createUser);
router.delete("/users/:id", authenticate, requireRole("superadmin"), deleteUser);

export default router;
