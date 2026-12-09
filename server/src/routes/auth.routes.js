import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  beginTwoFactorSetup,
  getMe,
  initializeAdmin,
  login,
  logout,
  resetDefaultAdmin,
  resendEmailOtp,
  verifyEmailOtp,
  verifyLoginTwoFactor,
  verifyTwoFactorSetup
} from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Please try again later.", data: null }
});

export const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many reset attempts. Please try again later.", data: null }
});

export const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many security verification attempts. Please try again later.", data: null }
});

router.post("/login", authLimiter, login);
router.post("/reset-admin", resetLimiter, resetDefaultAdmin);
router.get("/reset-admin", resetLimiter, resetDefaultAdmin);
router.post("/reset", resetLimiter, resetDefaultAdmin);
router.get("/reset", resetLimiter, resetDefaultAdmin);
router.post("/2fa/verify", verificationLimiter, verifyLoginTwoFactor);
router.post("/2fa/otp/verify", verificationLimiter, verifyEmailOtp);
router.post("/2fa/otp/resend", verificationLimiter, resendEmailOtp);
router.post("/2fa/verify-otp", verificationLimiter, verifyEmailOtp);
router.post("/2fa/resend-otp", verificationLimiter, resendEmailOtp);
router.post("/otp/verify", verificationLimiter, verifyEmailOtp);
router.post("/otp/resend", verificationLimiter, resendEmailOtp);
router.post("/2fa/setup/begin", verificationLimiter, beginTwoFactorSetup);
router.post("/2fa/setup/verify", verificationLimiter, verifyTwoFactorSetup);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, getMe);
router.post("/security/2fa/setup/begin", authenticate, verificationLimiter, beginTwoFactorSetup);
router.post("/security/2fa/setup/verify", authenticate, verificationLimiter, verifyTwoFactorSetup);
router.post("/initialize-admin", authLimiter, initializeAdmin);

export default router;
