import { isValidId } from "../utils/ids.js";
import QRCode from "qrcode";
import User from "../models/User.model.js";
import Session from "../models/Session.model.js";
import TrustedDevice from "../models/TrustedDevice.model.js";
import SecurityPolicy from "../models/SecurityPolicy.model.js";
import EmailOtp from "../models/EmailOtp.model.js";
import { signAccessToken, signPreAuthToken, verifyPreAuthToken } from "../lib/jwt.js";
import { env } from "../config/env.js";
import { csrfTokenForSession } from "../middleware/auth.js";
import { sendOtpEmail } from "../services/email.service.js";
import {
  buildTotpUri,
  decryptSecret,
  encryptSecret,
  findRecoveryCodeIndex,
  generateNumericOtp,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCodes,
  maskEmail,
  randomToken,
  sha256,
  timingSafeEqualText,
  verifyTotp
} from "../utils/security.js";
import { writeSecurityAudit } from "../utils/audit.js";
import {
  createPostgresAuthSession,
  createPostgresAuthUser,
  createPostgresEmailOtp,
  createPostgresTrustedDevice,
  findLatestPostgresEmailOtp,
  findPostgresActiveTrustedDevice,
  findPostgresAuthUserByEmail,
  findPostgresAuthUserById,
  findPostgresSuperadmin,
  getPostgresGlobalSecurityPolicy,
  verifyPostgresEmailOtp,
  touchPostgresTrustedDevice,
  revokePostgresAuthSession
} from "../db/authRepository.js";
import { checkPostgresConnection } from "../db/postgres.js";
import { isProductionEnvironment } from "../utils/postgresErrors.js";
import { isPostgresAuthEnabled, isPostgresSelected } from "../config/databaseMode.js";
import { bootstrapDatabase } from "../config/bootstrap.js";

async function getSecurityPolicy() {
  return isPostgresSelected() ? getPostgresGlobalSecurityPolicy() : SecurityPolicy.getGlobal();
}

async function ensureDbConnected() {
  if (!isPostgresAuthEnabled()) {
    console.warn("[AUTH] Postgres auth is disabled by configuration.");
    return false;
  }
  await bootstrapDatabase().catch((err) => {
    console.warn("[AUTH] Bootstrap database notice:", err.message);
  });
  return checkPostgresConnection().catch((err) => {
    console.error("[AUTH] Postgres connection failed in ensureDbConnected:", err.message);
    return false;
  });
}

function isDbConnected() {
  return true;
}

function baseCookieOptions() {
  const isProduction = isProductionEnvironment();
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: env.COOKIE_SAMESITE || "lax",
    path: "/"
  };
}

function setCookie(res, name, value, maxAge) {
  res.cookie(name, value, { ...baseCookieOptions(), maxAge });
}

function clearCookie(res, name) {
  res.clearCookie(name, baseCookieOptions());
}

function safeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    twoFactorEnabled: Boolean(user.twoFactor?.enabled),
    twoFactorRequired: Boolean(user.twoFactor?.required),
    forceSecuritySetup: Boolean(user.forceSecuritySetup)
  };
}

function requiresTwoFactor(user, policy) {
  const isAdmin = ["admin", "superadmin"].includes(user?.role);
  if (isAdmin) {
    if (env.ADMIN_2FA_ENABLED === false) return false;
    return Boolean(policy?.requireAdmin2FA);
  }
  if (!policy?.requireUser2FA) return Boolean(user?.twoFactor?.enabled);
  if (user?.twoFactor?.required || user?.forceSecuritySetup) return true;
  return Boolean(policy?.requireUser2FA);
}

function isLocked(user) {
  const now = Date.now();
  return (user.accountLockUntil && user.accountLockUntil.getTime() > now) ||
    (user.twoFactor?.lockUntil && user.twoFactor.lockUntil.getTime() > now);
}

async function issueSession(req, res, user, policy, { twoFactorVerified = false, trustedDeviceUsed = false } = {}) {
  const expiryMs = policy.sessionExpiryHours * 60 * 60 * 1000;
  const session = isPostgresSelected()
    ? await createPostgresAuthSession({
      userId: user._id,
      expiresAt: new Date(Date.now() + expiryMs),
      ipAddress: req.ip,
      userAgent: String(req.get("user-agent") || "").slice(0, 500),
      twoFactorVerified,
      trustedDeviceUsed
    })
    : await Session.create({
      user: user._id,
      expiresAt: new Date(Date.now() + expiryMs),
      ipAddress: req.ip,
      userAgent: String(req.get("user-agent") || "").slice(0, 500),
      twoFactorVerified,
      trustedDeviceUsed
    });
  const token = signAccessToken({
    type: "access",
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role,
    sid: session._id.toString()
  });
  setCookie(res, "accessToken", token, expiryMs);
  clearCookie(res, "preAuthToken");
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip;
  user.failedPasswordAttempts = 0;
  user.accountLockUntil = undefined;
  await user.save();
  return { session, csrfToken: csrfTokenForSession(session._id.toString()), token };
}

async function setPreAuthChallenge(res, user) {
  const nonce = randomToken(32);
  user.preAuthNonceHash = sha256(nonce);
  await user.save();
  const token = signPreAuthToken({ id: user._id.toString(), nonce });
  setCookie(res, "preAuthToken", token, 10 * 60 * 1000);
}

async function getPreAuthUser(req) {
  if (isPostgresSelected() && !isPostgresAuthEnabled()) return null;
  const token = req.cookies?.preAuthToken;
  if (!token) return null;
  const payload = verifyPreAuthToken(token);
  const user = isPostgresSelected()
    ? await findPostgresAuthUserById(payload.id, { includeSecrets: true, includePassword: true })
    : await User.findOne({ _id: payload.id, isActive: true }).select(
    "+preAuthNonceHash +twoFactor.secretEncrypted +twoFactor.pendingSecretEncrypted +twoFactor.recoveryCodeHashes"
  );
  if (!user?.isActive || !user.preAuthNonceHash || !timingSafeEqualText(user.preAuthNonceHash, sha256(payload.nonce))) return null;
  return user;
}

async function validateTrustedDevice(req, user) {
  const [id, rawToken] = String(req.cookies?.trustedDevice || "").split(".");
  const validId = isPostgresSelected()
    ? /^[a-f\d]{24}$|^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)
    : isValidId(id);
  if (!validId || !rawToken) return null;
  const device = isPostgresSelected()
    ? await findPostgresActiveTrustedDevice({ id, userId: user._id })
    : await TrustedDevice.findOne({
      _id: id,
      user: user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    }).select("+tokenHash");
  if (!device || !timingSafeEqualText(device.tokenHash, sha256(rawToken))) return null;
  device.lastUsedAt = new Date();
  if (isPostgresSelected()) await touchPostgresTrustedDevice(device._id, device.lastUsedAt);
  else await device.save();
  return device;
}

async function addTrustedDevice(req, res, user, policy, name) {
  if (policy.trustedDeviceDays <= 0) return null;
  const rawToken = randomToken(32);
  const duration = policy.trustedDeviceDays * 24 * 60 * 60 * 1000;
  const device = isPostgresSelected()
    ? await createPostgresTrustedDevice({
      userId: user._id,
      tokenHash: sha256(rawToken),
      name: String(name || "Trusted browser").trim().slice(0, 100),
      ipAddress: req.ip,
      userAgent: String(req.get("user-agent") || "").slice(0, 500),
      expiresAt: new Date(Date.now() + duration)
    })
    : await TrustedDevice.create({
      user: user._id,
      tokenHash: sha256(rawToken),
      name: String(name || "Trusted browser").trim().slice(0, 100),
      ipAddress: req.ip,
      userAgent: String(req.get("user-agent") || "").slice(0, 500),
      expiresAt: new Date(Date.now() + duration)
    });
  setCookie(res, "trustedDevice", `${device._id}.${rawToken}`, duration);
  await writeSecurityAudit({ req, user, action: "TRUSTED_DEVICE_ADDED", entity: "TrustedDevice", entityId: device._id.toString() });
  return device;
}

async function registerFailure(req, user, policy, action) {
  user.twoFactor.failedAttempts = Number(user.twoFactor.failedAttempts || 0) + 1;
  if (user.twoFactor.failedAttempts >= policy.maxFailedAttempts) {
    user.twoFactor.lockUntil = new Date(Date.now() + policy.lockMinutes * 60 * 1000);
    await writeSecurityAudit({ req, user, action: "ACCOUNT_LOCKED", result: "failure", metadata: { reason: "two_factor_failures" } });
  }
  await user.save();
  await writeSecurityAudit({ req, user, action, result: "failure", metadata: { failedAttempts: user.twoFactor.failedAttempts } });
}

export async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required", data: null });
    }

    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    const dbOk = await ensureDbConnected();
    if (!dbOk) {
      return res.status(503).json({ success: false, message: "Authentication service is unavailable.", data: null });
    }

    const policy = await getSecurityPolicy();

    const user = isPostgresSelected()
      ? await findPostgresAuthUserByEmail(cleanEmail, { includeSecrets: true, includePassword: true })
      : await User.findOne({ email: cleanEmail }).select("+preAuthNonceHash");

    if (!user || !user.isActive) {
      await writeSecurityAudit({ req, user, action: "LOGIN_FAILURE", result: "failure", metadata: { email: cleanEmail, reason: "invalid_credentials" } });
      return res.status(401).json({ success: false, message: "Invalid credentials or account disabled", data: null });
    }

    const isMatch = await user.comparePassword(rawPassword);
    const isAdminUser = ["admin", "superadmin"].includes(user.role);

    if (isLocked(user)) {
      await writeSecurityAudit({ req, user, action: "LOGIN_FAILURE", result: "failure", metadata: { reason: "account_locked" } });
      return res.status(423).json({ success: false, message: "Account temporarily locked. Try again later.", data: null });
    }

    if (!isMatch) {
      user.failedPasswordAttempts = Number(user.failedPasswordAttempts || 0) + 1;
      if (user.failedPasswordAttempts >= policy.maxFailedAttempts) {
        user.accountLockUntil = new Date(Date.now() + policy.lockMinutes * 60 * 1000);
        await writeSecurityAudit({ req, user, action: "ACCOUNT_LOCKED", result: "failure", metadata: { reason: "password_failures" } });
      }
      await user.save();
      await writeSecurityAudit({ req, user, action: "LOGIN_FAILURE", result: "failure", metadata: { reason: "invalid_credentials" } });
      return res.status(401).json({ success: false, message: "Invalid credentials or account disabled", data: null });
    }

    user.failedPasswordAttempts = 0;
    user.accountLockUntil = undefined;
    if (user.twoFactor) {
      user.twoFactor.failedAttempts = 0;
      user.twoFactor.lockUntil = undefined;
    }

    if (isAdminUser && (!policy.requireAdmin2FA || env.ADMIN_2FA_ENABLED === false)) {
      user.forceSecuritySetup = false;
      if (user.twoFactor) user.twoFactor.required = false;
    }

    if (user.twoFactor?.enabled && env.ADMIN_2FA_ENABLED !== false) {
      const trustedDevice = await validateTrustedDevice(req, user);
      if (trustedDevice) {
        const { csrfToken, token } = await issueSession(req, res, user, policy, { twoFactorVerified: true, trustedDeviceUsed: true });
        await writeSecurityAudit({ req, user, action: "LOGIN_SUCCESS", metadata: { trustedDevice: true } });
        return res.json({ success: true, message: "Logged in successfully", data: { status: "authenticated", user: safeUser(user), csrfToken, token } });
      }
    }

    const is2faActive = env.ADMIN_2FA_ENABLED !== false;
    const mandatory = is2faActive && requiresTwoFactor(user, policy);
    if (is2faActive && (user.twoFactor?.enabled || mandatory) && (!isAdminUser || policy.requireAdmin2FA)) {
      // If user specifically has active TOTP authenticator configured, allow TOTP
      if (user.twoFactor?.enabled && user.twoFactor?.method === "totp") {
        await setPreAuthChallenge(res, user);
        await writeSecurityAudit({ req, user, action: "PASSWORD_VERIFIED", result: "info", metadata: { next: "two_factor_required" } });
        return res.status(202).json({ success: true, message: "Additional security verification required", data: { status: "two_factor_required", user: safeUser(user) } });
      }

      // Default & Primary flow: Email OTP 2FA (always send to the authenticating user's email)
      const targetEmail = (user.email || "").trim().toLowerCase();
      if (!targetEmail || !targetEmail.includes("@")) {
        return res.status(400).json({ success: false, message: "No verified email address available for verification.", data: null });
      }

      const otp = generateNumericOtp(6);
      if (isPostgresSelected()) {
        await createPostgresEmailOtp({ userId: user._id, email: targetEmail, otp, ttlMinutes: 5, cooldownSeconds: 60 });
      } else {
        await EmailOtp.createOtp({ userId: user._id, email: targetEmail, otp, ttlMinutes: 5, cooldownSeconds: 60 });
      }

      const sendResult = await sendOtpEmail({
        to: targetEmail,
        otp,
        name: user.name || "Administrator"
      });

      if (!sendResult.success) {
        console.warn(`[2FA] Warning: Failed to send OTP email: ${sendResult.error}`);
      }

      if (!isProductionEnvironment()) {
        console.log(`[DEV 2FA OTP] Code for ${targetEmail}: ${otp}`);
      }

      await setPreAuthChallenge(res, user);
      await writeSecurityAudit({ req, user, action: "PASSWORD_VERIFIED", result: "info", metadata: { next: "two_factor_otp_required", targetEmail } });

      return res.status(202).json({
        success: true,
        message: `Two-factor verification code sent to ${maskEmail(targetEmail)}`,
        data: {
          status: "two_factor_otp_required",
          email: maskEmail(targetEmail),
          cooldownSeconds: 60,
          user: safeUser(user)
        }
      });
    }

    const { csrfToken, token } = await issueSession(req, res, user, policy);
    await writeSecurityAudit({ req, user, action: "LOGIN_SUCCESS" });
    return res.json({ success: true, message: "Logged in successfully", data: { status: "authenticated", user: safeUser(user), csrfToken, token } });
  } catch {
    return res.status(500).json({ success: false, message: "Login failed", data: null });
  }
}

export async function beginTwoFactorSetup(req, res) {
  try {
    const fromSession = Boolean(req.userDocument);
    const user = req.userDocument || await getPreAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Security verification expired. Sign in again.", data: null });
    if (!fromSession && user.twoFactor?.enabled) {
      await writeSecurityAudit({ req, user, action: "TWO_FACTOR_SETUP_BLOCKED", result: "failure", metadata: { reason: "existing_2fa_requires_full_session" } });
      return res.status(403).json({ success: false, message: "Verify your existing authenticator before changing two-factor settings.", data: null });
    }
    if (fromSession) {
      const matches = await user.comparePassword(String(req.body?.password || ""));
      if (!matches) return res.status(403).json({ success: false, message: "Password verification failed.", data: null });
    }
    const policy = await getSecurityPolicy();
    if (!policy.allowedMethods.includes("totp")) {
      return res.status(409).json({ success: false, message: "Authenticator-app setup is disabled by policy.", data: null });
    }
    const secret = generateTotpSecret();
    user.twoFactor.pendingSecretEncrypted = encryptSecret(secret);
    await user.save();
    const uri = buildTotpUri(secret, user.email);
    const qrCodeDataUrl = await QRCode.toDataURL(uri, { errorCorrectionLevel: "M", margin: 1, width: 240 });
    await writeSecurityAudit({ req, user, action: "TWO_FACTOR_SETUP_STARTED", result: "info" });
    return res.json({ success: true, message: "Authenticator setup started", data: { method: "totp", manualKey: secret, qrCodeDataUrl } });
  } catch {
    return res.status(400).json({ success: false, message: "Unable to start authenticator setup.", data: null });
  }
}

export async function verifyTwoFactorSetup(req, res) {
  try {
    const fromSession = Boolean(req.userDocument);
    const user = req.userDocument || await getPreAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Security verification expired. Sign in again.", data: null });
    if (!fromSession && user.twoFactor?.enabled) {
      await writeSecurityAudit({ req, user, action: "TWO_FACTOR_SETUP_BLOCKED", result: "failure", metadata: { reason: "existing_2fa_requires_full_session" } });
      return res.status(403).json({ success: false, message: "Verify your existing authenticator before changing two-factor settings.", data: null });
    }
    const fullUser = isPostgresSelected()
      ? await findPostgresAuthUserById(user._id, { includeSecrets: true, includePassword: true })
      : await User.findById(user._id).select("+preAuthNonceHash +twoFactor.pendingSecretEncrypted +twoFactor.recoveryCodeHashes");
    if (!fullUser?.twoFactor?.pendingSecretEncrypted) {
      return res.status(409).json({ success: false, message: "Start authenticator setup first.", data: null });
    }
    if (isLocked(fullUser)) {
      return res.status(423).json({ success: false, message: "Account temporarily locked. Try again later.", data: null });
    }
    const secret = decryptSecret(fullUser.twoFactor.pendingSecretEncrypted);
    const verification = verifyTotp(secret, req.body?.code);
    if (!verification.valid) {
      const policy = await getSecurityPolicy();
      await registerFailure(req, fullUser, policy, "INVALID_OTP");
      return res.status(401).json({ success: false, message: "Invalid or expired verification code.", data: null });
    }
    const policy = await getSecurityPolicy();
    const recoveryCodes = generateRecoveryCodes(policy.recoveryCodeCount);
    fullUser.twoFactor.enabled = true;
    fullUser.twoFactor.required = Boolean(fullUser.twoFactor.required || fullUser.forceSecuritySetup || requiresTwoFactor(fullUser, policy));
    fullUser.twoFactor.method = "totp";
    fullUser.twoFactor.secretEncrypted = fullUser.twoFactor.pendingSecretEncrypted;
    fullUser.twoFactor.pendingSecretEncrypted = "";
    fullUser.twoFactor.recoveryCodeHashes = await hashRecoveryCodes(recoveryCodes);
    fullUser.twoFactor.activatedAt = new Date();
    fullUser.twoFactor.lastAuthenticatedAt = new Date();
    fullUser.twoFactor.lastUsedCounter = verification.counter;
    fullUser.twoFactor.failedAttempts = 0;
    fullUser.twoFactor.lockUntil = undefined;
    fullUser.forceSecuritySetup = false;
    fullUser.preAuthNonceHash = "";
    await fullUser.save();
    await writeSecurityAudit({ req, user: fullUser, action: "TWO_FACTOR_ENABLED" });

    let authData = {};
    if (!fromSession) {
      const issued = await issueSession(req, res, fullUser, policy, { twoFactorVerified: true });
      authData = { user: safeUser(fullUser), csrfToken: issued.csrfToken, token: issued.token, status: "authenticated" };
      await writeSecurityAudit({ req, user: fullUser, action: "LOGIN_SUCCESS", metadata: { afterSetup: true } });
    }
    return res.json({ success: true, message: "Two-factor authentication enabled", data: { ...authData, recoveryCodes } });
  } catch {
    return res.status(400).json({ success: false, message: "Authenticator verification failed.", data: null });
  }
}

export async function verifyLoginTwoFactor(req, res) {
  try {
    const user = await getPreAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Security verification expired. Sign in again.", data: null });
    const policy = await getSecurityPolicy();
    if (isLocked(user)) return res.status(423).json({ success: false, message: "Account temporarily locked. Try again later.", data: null });

    let recoveryUsed = false;
    let verificationCounter;
    const recoveryCode = req.body?.recoveryCode;
    if (recoveryCode) {
      const index = await findRecoveryCodeIndex(recoveryCode, user.twoFactor.recoveryCodeHashes || []);
      if (index >= 0) {
        user.twoFactor.recoveryCodeHashes.splice(index, 1);
        recoveryUsed = true;
      }
    } else {
      const secret = decryptSecret(user.twoFactor.secretEncrypted);
      const verified = verifyTotp(secret, req.body?.code, { lastUsedCounter: user.twoFactor.lastUsedCounter });
      if (verified.valid) verificationCounter = verified.counter;
    }
    if (!recoveryUsed && verificationCounter === undefined) {
      await registerFailure(req, user, policy, "INVALID_OTP");
      return res.status(401).json({ success: false, message: "Invalid, expired, or previously used verification code.", data: null });
    }

    if (verificationCounter !== undefined) user.twoFactor.lastUsedCounter = verificationCounter;
    user.twoFactor.failedAttempts = 0;
    user.twoFactor.lockUntil = undefined;
    user.twoFactor.lastAuthenticatedAt = new Date();
    user.preAuthNonceHash = "";
    await user.save();
    if (req.body?.trustDevice) await addTrustedDevice(req, res, user, policy, req.body?.deviceName);
    const { csrfToken, token } = await issueSession(req, res, user, policy, { twoFactorVerified: true });
    await writeSecurityAudit({ req, user, action: recoveryUsed ? "RECOVERY_CODE_USED" : "TWO_FACTOR_SUCCESS" });
    await writeSecurityAudit({ req, user, action: "LOGIN_SUCCESS" });
    return res.json({ success: true, message: "Security verification successful", data: { status: "authenticated", user: safeUser(user), csrfToken, token } });
  } catch {
    return res.status(401).json({ success: false, message: "Security verification failed.", data: null });
  }
}

export async function verifyEmailOtp(req, res) {
  try {
    const user = await getPreAuthUser(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Security verification expired or invalid. Please sign in again.",
        data: null
      });
    }

    const policy = await getSecurityPolicy();
    if (isLocked(user)) {
      return res.status(423).json({
        success: false,
        message: "Account temporarily locked. Try again later.",
        data: null
      });
    }
    if (user.twoFactor?.enabled && user.twoFactor?.method === "totp") {
      return res.status(403).json({
        success: false,
        message: "Use your configured authenticator app to complete two-factor verification.",
        data: null
      });
    }
    if (!policy.allowedMethods.includes("email")) {
      return res.status(409).json({
        success: false,
        message: "Email OTP verification is disabled by security policy.",
        data: null
      });
    }

    const code = String(req.body?.code || "").trim();
    if (!code || !/^\d{6}$/.test(code)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit verification code.",
        data: null
      });
    }

    const verification = isPostgresSelected()
      ? await verifyPostgresEmailOtp(user._id, code)
      : await EmailOtp.verifyOtp(user._id, code);

    if (!verification.valid) {
      if (verification.reason === "expired") {
        return res.status(400).json({
          success: false,
          message: "Verification code has expired. Please click 'Resend Code'.",
          data: { expired: true }
        });
      }
      if (verification.reason === "max_attempts_exceeded") {
        await registerFailure(req, user, policy, "OTP_MAX_ATTEMPTS_EXCEEDED");
        return res.status(423).json({
          success: false,
          message: "Maximum verification attempts exceeded. Please request a new code.",
          data: { locked: true }
        });
      }

      await registerFailure(req, user, policy, "INVALID_OTP");
      const remaining = verification.attemptsRemaining ?? 3;
      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`,
        data: { attemptsRemaining: remaining }
      });
    }

    // Success! Complete 2FA activation / verification
    user.twoFactor.enabled = true;
    user.twoFactor.method = "email";
    user.twoFactor.failedAttempts = 0;
    user.twoFactor.lockUntil = undefined;
    user.twoFactor.lastAuthenticatedAt = new Date();
    user.preAuthNonceHash = "";
    await user.save();

    if (req.body?.trustDevice) {
      await addTrustedDevice(req, res, user, policy, req.body?.deviceName || "Admin Browser");
    }

    const { csrfToken, token } = await issueSession(req, res, user, policy, { twoFactorVerified: true });
    await writeSecurityAudit({ req, user, action: "EMAIL_OTP_VERIFIED" });
    await writeSecurityAudit({ req, user, action: "LOGIN_SUCCESS" });

    return res.json({
      success: true,
      message: "Security verification successful",
      data: {
        status: "authenticated",
        user: safeUser(user),
        csrfToken,
        token
      }
    });
  } catch (error) {
    console.error("[2FA] Verify OTP error:", error);
    return res.status(500).json({
      success: false,
      message: "Security verification failed. Please try again.",
      data: null
    });
  }
}

export async function resendEmailOtp(req, res) {
  try {
    const user = await getPreAuthUser(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Security verification expired. Please sign in again.",
        data: null
      });
    }

    if (isLocked(user)) {
      return res.status(423).json({
        success: false,
        message: "Account temporarily locked. Try again later.",
        data: null
      });
    }
    if (user.twoFactor?.enabled && user.twoFactor?.method === "totp") {
      return res.status(403).json({
        success: false,
        message: "Use your configured authenticator app to complete two-factor verification.",
        data: null
      });
    }

    // Check cooldown against active unconsumed OTP
    const latestOtp = isPostgresSelected()
      ? await findLatestPostgresEmailOtp(user._id)
      : await EmailOtp.findOne({ user: user._id, consumedAt: null }).sort({ createdAt: -1 });
    if (latestOtp && latestOtp.resendAvailableAt > new Date()) {
      const waitSeconds = Math.ceil((latestOtp.resendAvailableAt.getTime() - Date.now()) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds}s before requesting a new code.`,
        data: { cooldownSeconds: waitSeconds }
      });
    }

    const targetEmail = (user.email || "").trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes("@")) {
      return res.status(400).json({ success: false, message: "No verified email address available for verification.", data: null });
    }

    const otp = generateNumericOtp(6);
    if (isPostgresSelected()) {
      await createPostgresEmailOtp({ userId: user._id, email: targetEmail, otp, ttlMinutes: 5, cooldownSeconds: 60 });
    } else {
      await EmailOtp.createOtp({ userId: user._id, email: targetEmail, otp, ttlMinutes: 5, cooldownSeconds: 60 });
    }

    const sendResult = await sendOtpEmail({
      to: targetEmail,
      otp,
      name: user.name || "Administrator"
    });

    if (!sendResult.success) {
      console.warn(`[2FA] Resend failed for ${targetEmail}: ${sendResult.error}`);
    }

    if (!isProductionEnvironment()) {
      console.log(`[DEV 2FA OTP] Resent code for ${targetEmail}: ${otp}`);
    }

    await writeSecurityAudit({ req, user, action: "EMAIL_OTP_RESENT", metadata: { targetEmail } });

    return res.json({
      success: true,
      message: `A fresh verification code has been sent to ${maskEmail(targetEmail)}`,
      data: {
        cooldownSeconds: 60,
        email: maskEmail(targetEmail)
      }
    });
  } catch (error) {
    console.error("[2FA] Resend OTP error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to resend verification code.",
      data: null
    });
  }
}

export async function logout(req, res) {
  try {
    if (req.authSession && isDbConnected()) {
      if (isPostgresSelected()) {
        await revokePostgresAuthSession(req.authSession._id, "logout");
      } else if (typeof req.authSession.save === "function") {
        req.authSession.revokedAt = new Date();
        req.authSession.revokeReason = "logout";
        await req.authSession.save().catch(() => null);
      }
      if (req.userDocument) {
        writeSecurityAudit({ req, user: req.userDocument, action: "SESSION_REVOKED", entity: "Session", entityId: req.authSession._id?.toString() || "session", metadata: { reason: "logout" } }).catch(() => null);
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    clearCookie(res, "accessToken");
    clearCookie(res, "preAuthToken");
    clearCookie(res, "trustedDevice");
    res.cookie("accessToken", "", { ...baseCookieOptions(), expires: new Date(0), maxAge: 0 });
    res.cookie("preAuthToken", "", { ...baseCookieOptions(), expires: new Date(0), maxAge: 0 });
  } catch {
    // Non-blocking
  }

  return res.json({ success: true, message: "Logged out successfully", data: null });
}

export async function getMe(req, res) {
  if (!req.userDocument) {
    return res.status(401).json({ success: false, message: "Authentication required", data: null });
  }
  const userData = safeUser(req.userDocument);
  const sid = req.authSession?._id?.toString() || req.user?.sessionId;
  return res.json({
    success: true,
    message: "Authenticated user retrieved",
    data: { ...userData, csrfToken: csrfTokenForSession(sid) }
  });
}

export async function initializeAdmin(req, res) {
  try {
    const setupToken = req.get("x-setup-token");
    if (!env.ADMIN_SETUP_TOKEN || !setupToken || !timingSafeEqualText(setupToken, env.ADMIN_SETUP_TOKEN)) {
      return res.status(403).json({ success: false, message: "A valid one-time setup token is required.", data: null });
    }
    if (!(await ensureDbConnected())) return res.status(503).json({ success: false, message: "Database unavailable.", data: null });
    const existing = isPostgresSelected() ? await findPostgresSuperadmin() : await User.findOne({ role: "superadmin" });
    if (existing) return res.status(409).json({ success: false, message: "A Super Admin already exists.", data: null });
    if (!env.ADMIN_PASSWORD) return res.status(503).json({ success: false, message: "ADMIN_PASSWORD is not configured.", data: null });
    const passwordHash = await User.hashPassword(env.ADMIN_PASSWORD);
    const user = isPostgresSelected()
      ? await createPostgresAuthUser({ name: "Master Director", email: env.ADMIN_EMAIL, passwordHash, role: "superadmin", isActive: true, forceSecuritySetup: true, twoFactorRequired: true })
      : await User.create({
        name: "Master Director",
        email: env.ADMIN_EMAIL,
        passwordHash,
        role: "superadmin",
        isActive: true,
        forceSecuritySetup: true,
        "twoFactor.required": true
      });
    await writeSecurityAudit({ req, user, action: "SUPERADMIN_INITIALIZED" });
    return res.status(201).json({
      success: true,
      message: "Super Admin initialized successfully",
      data: safeUser(user)
    });
  } catch {
    return res.status(500).json({ success: false, message: "Administrator initialization failed.", data: null });
  }
}

export async function resetDefaultAdmin(req, res) {
  return res.status(410).json({
    success: false,
    message: "This password reset endpoint has been retired. Use the secured account recovery flow.",
    data: null
  });
}

export { safeUser, requiresTwoFactor };
