import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireMinimumRole, requireRole } from "../middleware/rbac.js";
import {
  changePassword,
  disableOwnTwoFactor,
  getManagedUsers,
  getOwnSecurity,
  getSecurityAuditLogs,
  getSecurityPolicy,
  recordAdminActivity,
  regenerateRecoveryCodes,
  resetUserTwoFactor,
  revokeDevice,
  revokeOtherSessions,
  revokeSession,
  revokeUserSessions,
  unlockUser,
  updateSecurityPolicy,
  updateUserSecurityRequirement
} from "../controllers/security.controller.js";

const router = Router();
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many security requests. Try again later.", data: null }
});

router.use(authenticate);
router.post("/activity", asyncHandler(recordAdminActivity));
router.get("/me", asyncHandler(getOwnSecurity));
router.post("/password", sensitiveLimiter, asyncHandler(changePassword));
router.post("/recovery-codes", sensitiveLimiter, asyncHandler(regenerateRecoveryCodes));
router.post("/2fa/disable", sensitiveLimiter, asyncHandler(disableOwnTwoFactor));
router.delete("/devices/:id", sensitiveLimiter, asyncHandler(revokeDevice));
router.delete("/sessions/:id", sensitiveLimiter, asyncHandler(revokeSession));
router.post("/sessions/revoke-others", sensitiveLimiter, asyncHandler(revokeOtherSessions));

router.get("/admin/users", requireMinimumRole("admin"), asyncHandler(getManagedUsers));
router.patch("/admin/users/:id/requirement", requireMinimumRole("admin"), sensitiveLimiter, asyncHandler(updateUserSecurityRequirement));
router.post("/admin/users/:id/reset-2fa", requireMinimumRole("admin"), sensitiveLimiter, asyncHandler(resetUserTwoFactor));
router.post("/admin/users/:id/revoke-sessions", requireMinimumRole("admin"), sensitiveLimiter, asyncHandler(revokeUserSessions));
router.post("/admin/users/:id/unlock", requireMinimumRole("admin"), sensitiveLimiter, asyncHandler(unlockUser));

router.get("/policy", requireRole("superadmin"), asyncHandler(getSecurityPolicy));
router.put("/policy", requireRole("superadmin"), sensitiveLimiter, asyncHandler(updateSecurityPolicy));
router.get("/audit-logs", requireRole("superadmin"), asyncHandler(getSecurityAuditLogs));

export default router;
