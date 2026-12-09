import { isValidId } from "../utils/ids.js";
import AuditLog from "../models/AuditLog.model.js";
import SecurityPolicy from "../models/SecurityPolicy.model.js";
import Session from "../models/Session.model.js";
import TrustedDevice from "../models/TrustedDevice.model.js";
import User from "../models/User.model.js";
import {
  decryptSecret,
  findRecoveryCodeIndex,
  generateRecoveryCodes,
  hashRecoveryCodes,
  verifyTotp
} from "../utils/security.js";
import { writeSecurityAudit } from "../utils/audit.js";
import { isPostgresSelected } from "../config/databaseMode.js";
import {
  findPostgresAuthUserById,
  getPostgresGlobalSecurityPolicy,
  listPostgresAuthSessions,
  listPostgresManagedAuthUsers,
  listPostgresSecurityAuditLogs,
  listPostgresTrustedDevices,
  revokePostgresAuthSessionForUser,
  revokePostgresAuthSessions,
  revokePostgresTrustedDevice,
  revokePostgresTrustedDevices,
  updatePostgresGlobalSecurityPolicy,
  verifyPostgresEmailOtp
} from "../db/authRepository.js";

const SECRET_SELECT = "+twoFactor.secretEncrypted +twoFactor.pendingSecretEncrypted +twoFactor.recoveryCodeHashes";

function objectId(value) {
  if (isPostgresSelected()) {
    return /^[a-f\d]{24}$|^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(String(value || "")) ? value : null;
  }
  return isValidId(value) ? value : null;
}

const isPostgresPreview = () => isPostgresSelected();
const getPolicy = () => isPostgresPreview() ? getPostgresGlobalSecurityPolicy() : SecurityPolicy.getGlobal();

function roleRequiresTwoFactor(user, policy) {
  if (user.twoFactor?.required || user.forceSecuritySetup) return true;
  return ["admin", "superadmin"].includes(user.role) ? policy.requireAdmin2FA : policy.requireUser2FA;
}

function securityStatus(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    twoFactorEnabled: Boolean(user.twoFactor?.enabled),
    twoFactorRequired: Boolean(user.twoFactor?.required),
    twoFactorMethod: user.twoFactor?.method || "",
    twoFactorActivatedAt: user.twoFactor?.activatedAt,
    lastSuccessfulAuthentication: user.twoFactor?.lastAuthenticatedAt,
    lastLoginAt: user.lastLoginAt,
    lastLoginIp: user.lastLoginIp || "",
    failedVerificationAttempts: user.twoFactor?.failedAttempts || 0,
    lockUntil: user.twoFactor?.lockUntil || user.accountLockUntil,
    isLocked: Boolean(
      (user.twoFactor?.lockUntil && user.twoFactor.lockUntil > new Date()) ||
      (user.accountLockUntil && user.accountLockUntil > new Date())
    ),
    forceSecuritySetup: Boolean(user.forceSecuritySetup),
    recoveryCodesRemaining: user.twoFactor?.recoveryCodeHashes?.length
  };
}

async function verifySecurityCredential(userId, password, code) {
  const user = isPostgresPreview()
    ? await findPostgresAuthUserById(userId, { includeSecrets: true, includePassword: true })
    : await User.findById(userId).select(SECRET_SELECT);
  if (!user || !(await user.comparePassword(String(password || "")))) return { valid: false, user };
  if (!user.twoFactor?.enabled) return { valid: true, user };
  if (user.twoFactor.secretEncrypted && user.twoFactor.method !== "email") {
    try {
      const secret = decryptSecret(user.twoFactor.secretEncrypted);
      const verified = verifyTotp(secret, code, { lastUsedCounter: user.twoFactor.lastUsedCounter });
      if (verified.valid) {
        user.twoFactor.lastUsedCounter = verified.counter;
        user.twoFactor.lastAuthenticatedAt = new Date();
        await user.save();
        return { valid: true, user };
      }
    } catch {
      // Fall back to recovery code check
    }
  }
  if (user.twoFactor.method === "email" && /^\d{6}$/.test(String(code || "").trim()) && isPostgresPreview()) {
    const emailOtpCheck = await verifyPostgresEmailOtp(user._id, String(code).trim());
    if (emailOtpCheck.valid) {
      user.twoFactor.lastAuthenticatedAt = new Date();
      await user.save();
      return { valid: true, user };
    }
  }
  const recoveryIndex = await findRecoveryCodeIndex(code, user.twoFactor.recoveryCodeHashes || []);
  if (recoveryIndex >= 0) {
    user.twoFactor.recoveryCodeHashes.splice(recoveryIndex, 1);
    user.twoFactor.lastAuthenticatedAt = new Date();
    await user.save();
    return { valid: true, user, recoveryUsed: true };
  }
  return { valid: false, user };
}

async function requireCredential(req, res) {
  const verification = await verifySecurityCredential(req.user.id, req.body?.password, req.body?.code);
  if (!verification.valid) {
    await writeSecurityAudit({ req, user: req.userDocument, action: "SECURITY_VERIFICATION_FAILED", result: "failure" });
    res.status(403).json({ success: false, message: "Password or security code verification failed.", data: null });
    return null;
  }
  return verification.user;
}

function canManage(actor, target) {
  if (actor.role === "superadmin") return true;
  return actor.role === "admin" && !["admin", "superadmin"].includes(target.role);
}

export async function getOwnSecurity(req, res) {
  const user = isPostgresPreview()
    ? await findPostgresAuthUserById(req.user.id, { includeSecrets: true })
    : await User.findById(req.user.id).select("+twoFactor.recoveryCodeHashes");
  if (!user) return res.status(404).json({ success: false, message: "Account not found", data: null });
  const policy = await getPolicy();
  const now = new Date();
  const [devices, sessions, activity] = isPostgresPreview()
    ? await Promise.all([
      listPostgresTrustedDevices(user._id, now),
      listPostgresAuthSessions(user._id, now),
      listPostgresSecurityAuditLogs({ userId: user._id, securityEntitiesOnly: true })
    ])
    : await Promise.all([
      TrustedDevice.find({ user: user._id, revokedAt: null, expiresAt: { $gt: now } }).sort({ lastUsedAt: -1 }),
      Session.find({ user: user._id, revokedAt: null, expiresAt: { $gt: now } }).sort({ lastSeenAt: -1 }),
      AuditLog.find({ user: user._id, entity: { $in: ["Security", "Session", "TrustedDevice", "User"] } }).sort({ createdAt: -1 }).limit(20)
    ]);
  return res.json({
    success: true,
    message: "Security overview retrieved",
    data: {
      account: securityStatus(user),
      policy: {
        twoFactorRequired: roleRequiresTwoFactor(user, policy),
        allowedMethods: policy.allowedMethods,
        trustedDeviceDays: policy.trustedDeviceDays,
        sessionExpiryHours: policy.sessionExpiryHours
      },
      trustedDevices: devices,
      sessions: sessions.map((session) => ({ ...(session.toObject?.() || session), current: String(session._id) === req.user.sessionId })),
      recentActivity: activity
    }
  });
}

export async function regenerateRecoveryCodes(req, res) {
  const user = await requireCredential(req, res);
  if (!user) return;
  if (!user.twoFactor?.enabled) return res.status(409).json({ success: false, message: "Two-factor authentication is not enabled.", data: null });
  const policy = await getPolicy();
  const codes = generateRecoveryCodes(policy.recoveryCodeCount);
  user.twoFactor.recoveryCodeHashes = await hashRecoveryCodes(codes);
  await user.save();
  await writeSecurityAudit({ req, user, action: "RECOVERY_CODES_REGENERATED" });
  return res.json({ success: true, message: "Recovery codes regenerated. Previous codes are now invalid.", data: { recoveryCodes: codes } });
}

export async function disableOwnTwoFactor(req, res) {
  const user = await requireCredential(req, res);
  if (!user) return;
  const policy = await getPolicy();
  if (roleRequiresTwoFactor(user, policy)) {
    return res.status(409).json({ success: false, message: "Two-factor authentication is mandatory for this account.", data: null });
  }
  user.twoFactor.enabled = false;
  user.twoFactor.method = "";
  user.twoFactor.secretEncrypted = "";
  user.twoFactor.pendingSecretEncrypted = "";
  user.twoFactor.recoveryCodeHashes = [];
  user.twoFactor.lastUsedCounter = -1;
  await user.save();
  if (isPostgresPreview()) await revokePostgresTrustedDevices({ userId: user._id });
  else await TrustedDevice.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await writeSecurityAudit({ req, user, action: "TWO_FACTOR_DISABLED" });
  return res.json({ success: true, message: "Two-factor authentication disabled", data: null });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (String(newPassword || "").length < 12) {
    return res.status(400).json({ success: false, message: "New password must be at least 12 characters.", data: null });
  }
  const user = isPostgresPreview()
    ? await findPostgresAuthUserById(req.user.id, { includePassword: true })
    : await User.findById(req.user.id);
  if (!user || !(await user.comparePassword(String(currentPassword || "")))) {
    return res.status(403).json({ success: false, message: "Current password is incorrect.", data: null });
  }
  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();
  if (isPostgresPreview()) await revokePostgresAuthSessions({ userId: user._id, exceptSessionId: req.user.sessionId, reason: "password_changed" });
  else await Session.updateMany({ user: user._id, _id: { $ne: req.user.sessionId }, revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "password_changed" } });
  await writeSecurityAudit({ req, user, action: "PASSWORD_CHANGED" });
  return res.json({ success: true, message: "Password updated. Other sessions were signed out.", data: null });
}

export async function revokeDevice(req, res) {
  const id = objectId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid device ID", data: null });
  const device = isPostgresPreview()
    ? await revokePostgresTrustedDevice({ id, userId: req.user.id })
    : await TrustedDevice.findOneAndUpdate({ _id: id, user: req.user.id, revokedAt: null }, { $set: { revokedAt: new Date() } }, { new: true });
  if (!device) return res.status(404).json({ success: false, message: "Trusted device not found", data: null });
  if (String(req.cookies?.trustedDevice || "").startsWith(`${id}.`)) res.clearCookie("trustedDevice", { path: "/" });
  await writeSecurityAudit({ req, user: req.userDocument, action: "TRUSTED_DEVICE_REMOVED", entity: "TrustedDevice", entityId: String(id) });
  return res.json({ success: true, message: "Trusted device removed", data: null });
}

export async function revokeSession(req, res) {
  const id = objectId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid session ID", data: null });
  if (String(id) === req.user.sessionId) return res.status(409).json({ success: false, message: "Use Sign Out to end the current session.", data: null });
  const session = isPostgresPreview()
    ? await revokePostgresAuthSessionForUser(id, req.user.id, "user_revoked")
    : await Session.findOneAndUpdate({ _id: id, user: req.user.id, revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "user_revoked" } }, { new: true });
  if (!session) return res.status(404).json({ success: false, message: "Session not found", data: null });
  await writeSecurityAudit({ req, user: req.userDocument, action: "SESSION_REVOKED", entity: "Session", entityId: String(id) });
  return res.json({ success: true, message: "Session revoked", data: null });
}

export async function revokeOtherSessions(req, res) {
  const user = await requireCredential(req, res);
  if (!user) return;
  const result = isPostgresPreview()
    ? await revokePostgresAuthSessions({ userId: user._id, exceptSessionId: req.user.sessionId, reason: "user_revoked_others" })
    : await Session.updateMany({ user: user._id, _id: { $ne: req.user.sessionId }, revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "user_revoked_others" } });
  await writeSecurityAudit({ req, user, action: "SESSIONS_REVOKED", metadata: { count: result.modifiedCount } });
  return res.json({ success: true, message: "Other sessions signed out", data: { revoked: result.modifiedCount } });
}

export async function getManagedUsers(req, res) {
  const { search = "", role = "", status = "" } = req.query;
  if (isPostgresPreview()) {
    const users = await listPostgresManagedAuthUsers({ search, role, status, actorRole: req.user.role });
    return res.json({ success: true, message: "Security status retrieved", data: users.map(securityStatus) });
  }
  const query = {};
  if (role) query.role = role;
  if (status === "enabled") query["twoFactor.enabled"] = true;
  if (status === "disabled") query["twoFactor.enabled"] = { $ne: true };
  if (search) query.$or = [
    { name: { $regex: String(search), $options: "i" } },
    { email: { $regex: String(search), $options: "i" } }
  ];
  if (req.user.role !== "superadmin") query.role = { $in: ["editor", "client", "user"] };
  const users = await User.find(query).select("+twoFactor.recoveryCodeHashes").sort({ createdAt: -1 }).limit(250);
  return res.json({ success: true, message: "Security status retrieved", data: users.map(securityStatus) });
}

async function managedTarget(req, res) {
  const id = objectId(req.params.id);
  const target = id
    ? isPostgresPreview()
      ? await findPostgresAuthUserById(id, { includeSecrets: true })
      : await User.findById(id).select(SECRET_SELECT)
    : null;
  if (!target) {
    res.status(404).json({ success: false, message: "Account not found", data: null });
    return null;
  }
  if (!canManage(req.userDocument, target) || String(target._id) === req.user.id) {
    res.status(403).json({ success: false, message: "You cannot manage this account's security.", data: null });
    return null;
  }
  return target;
}

export async function updateUserSecurityRequirement(req, res) {
  const actor = await requireCredential(req, res);
  if (!actor) return;
  const target = await managedTarget(req, res);
  if (!target) return;
  if (typeof req.body.required === "boolean") target.twoFactor.required = req.body.required;
  if (typeof req.body.forceSetup === "boolean") target.forceSecuritySetup = req.body.forceSetup;
  await target.save();
  await writeSecurityAudit({ req, user: actor, action: "USER_SECURITY_REQUIREMENT_CHANGED", entity: "User", entityId: target._id.toString(), metadata: { targetEmail: target.email, required: target.twoFactor.required, forceSetup: target.forceSecuritySetup } });
  return res.json({ success: true, message: "Security requirement updated", data: securityStatus(target) });
}

export async function resetUserTwoFactor(req, res) {
  const actor = await requireCredential(req, res);
  if (!actor) return;
  const target = await managedTarget(req, res);
  if (!target) return;
  const policy = await getPolicy();
  target.twoFactor.enabled = false;
  target.twoFactor.method = "";
  target.twoFactor.secretEncrypted = "";
  target.twoFactor.pendingSecretEncrypted = "";
  target.twoFactor.recoveryCodeHashes = [];
  target.twoFactor.failedAttempts = 0;
  target.twoFactor.lockUntil = undefined;
  target.twoFactor.lastUsedCounter = -1;
  target.twoFactor.resetAt = new Date();
  target.forceSecuritySetup = roleRequiresTwoFactor(target, policy);
  await target.save();
  if (isPostgresPreview()) {
    await Promise.all([
      revokePostgresAuthSessions({ userId: target._id, reason: "admin_2fa_reset" }),
      revokePostgresTrustedDevices({ userId: target._id })
    ]);
  } else {
    await Promise.all([
      Session.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "admin_2fa_reset" } }),
      TrustedDevice.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } })
    ]);
  }
  await writeSecurityAudit({ req, user: actor, action: "TWO_FACTOR_RESET", entity: "User", entityId: target._id.toString(), metadata: { targetEmail: target.email, mandatorySetup: target.forceSecuritySetup } });
  return res.json({ success: true, message: target.forceSecuritySetup ? "2FA reset. Mandatory setup will run at next login." : "2FA reset.", data: securityStatus(target) });
}

export async function revokeUserSessions(req, res) {
  const actor = await requireCredential(req, res);
  if (!actor) return;
  const target = await managedTarget(req, res);
  if (!target) return;
  const result = isPostgresPreview()
    ? await revokePostgresAuthSessions({ userId: target._id, reason: "admin_revoked" })
    : await Session.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "admin_revoked" } });
  if (isPostgresPreview()) await revokePostgresTrustedDevices({ userId: target._id });
  else await TrustedDevice.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await writeSecurityAudit({ req, user: actor, action: "SESSIONS_REVOKED", entity: "User", entityId: target._id.toString(), metadata: { targetEmail: target.email, count: result.modifiedCount } });
  return res.json({ success: true, message: "Sessions and trusted devices revoked", data: { revoked: result.modifiedCount } });
}

export async function unlockUser(req, res) {
  const actor = await requireCredential(req, res);
  if (!actor) return;
  const target = await managedTarget(req, res);
  if (!target) return;
  target.failedPasswordAttempts = 0;
  target.accountLockUntil = undefined;
  target.twoFactor.failedAttempts = 0;
  target.twoFactor.lockUntil = undefined;
  await target.save();
  await writeSecurityAudit({ req, user: actor, action: "ACCOUNT_UNLOCKED", entity: "User", entityId: target._id.toString(), metadata: { targetEmail: target.email } });
  return res.json({ success: true, message: "Account unlocked", data: securityStatus(target) });
}

export async function getSecurityPolicy(req, res) {
  const policy = await getPolicy();
  return res.json({ success: true, message: "Security policy retrieved", data: policy });
}

export async function updateSecurityPolicy(req, res) {
  const actor = await requireCredential(req, res);
  if (!actor) return;
  const allowed = ["requireAdmin2FA", "requireUser2FA", "allowedMethods", "trustedDeviceDays", "maxFailedAttempts", "lockMinutes", "sessionExpiryHours", "recoveryCodeCount"];
  const updates = {};
  for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
  if (isPostgresPreview()) {
    const ranges = {
      trustedDeviceDays: [0, 365],
      maxFailedAttempts: [3, 20],
      lockMinutes: [1, 1440],
      sessionExpiryHours: [1, 720],
      recoveryCodeCount: [5, 20]
    };
    const invalidBoolean = ["requireAdmin2FA", "requireUser2FA"].some((key) => updates[key] !== undefined && typeof updates[key] !== "boolean");
    const invalidMethods = updates.allowedMethods !== undefined && (!Array.isArray(updates.allowedMethods) || updates.allowedMethods.some((method) => !["email", "totp"].includes(method)));
    const invalidRange = Object.entries(ranges).some(([key, [minimum, maximum]]) => updates[key] !== undefined && (!Number.isFinite(Number(updates[key])) || Number(updates[key]) < minimum || Number(updates[key]) > maximum));
    if (invalidBoolean || invalidMethods || invalidRange) {
      return res.status(400).json({ success: false, message: "Security policy contains invalid values.", data: null });
    }
  }
  updates.updatedBy = actor._id;
  const policy = isPostgresPreview()
    ? await updatePostgresGlobalSecurityPolicy(updates)
    : await SecurityPolicy.findOneAndUpdate({ key: "global" }, { $set: updates }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
  let revoked = 0;
  if (req.body.forceLogoutAll === true) {
    const result = isPostgresPreview()
      ? await revokePostgresAuthSessions({ exceptSessionId: req.user.sessionId, reason: "global_policy_logout" })
      : await Session.updateMany({ _id: { $ne: req.user.sessionId }, revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "global_policy_logout" } });
    revoked = result.modifiedCount;
  }
  await writeSecurityAudit({ req, user: actor, action: "SECURITY_POLICY_CHANGED", entity: "SecurityPolicy", entityId: policy._id.toString(), metadata: { updates: Object.keys(updates), forceLogoutAll: req.body.forceLogoutAll === true, revoked } });
  return res.json({ success: true, message: "Security policy updated", data: { policy, revokedSessions: revoked } });
}

export async function getSecurityAuditLogs(req, res) {
  const { search = "", role = "", action = "", result = "", from = "", to = "" } = req.query;
  if (from && Number.isNaN(new Date(String(from)).getTime())) {
    return res.status(400).json({ success: false, message: "Invalid 'from' date parameter.", data: null });
  }
  if (to && Number.isNaN(new Date(`${to}T23:59:59.999Z`).getTime())) {
    return res.status(400).json({ success: false, message: "Invalid 'to' date parameter.", data: null });
  }
  if (isPostgresPreview()) {
    const logs = await listPostgresSecurityAuditLogs({ search, role, action, result, from, to });
    return res.json({ success: true, message: "Security audit logs retrieved", data: logs });
  }
  const query = {};
  if (role) query.role = role;
  if (action) query.action = action;
  if (result) query.result = result;
  if (search) query.$or = [
    { userEmail: { $regex: String(search), $options: "i" } },
    { action: { $regex: String(search), $options: "i" } },
    { entity: { $regex: String(search), $options: "i" } }
  ];
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
  }
  const logs = await AuditLog.find(query).sort({ createdAt: -1 }).limit(500);
  return res.json({ success: true, message: "Security audit logs retrieved", data: logs });
}

const ALLOWED_ACTIVITY_ACTIONS = new Set(["VIEW_SECTION", "NAVIGATION", "ADMIN_ACTION"]);

export async function recordAdminActivity(req, res) {
  try {
    const { section, path, action = "VIEW_SECTION", details = {} } = req.body || {};
    if (!section && !path) {
      return res.status(400).json({ success: false, message: "Section or path required.", data: null });
    }
    const safeSection = String(section || path).slice(0, 80);
    const safePath = String(path || "").slice(0, 160);
    const normalizedAction = String(action || "VIEW_SECTION").toUpperCase().slice(0, 40);
    const safeAction = ALLOWED_ACTIVITY_ACTIONS.has(normalizedAction) ? normalizedAction : "VIEW_SECTION";
    const safeDetails = details && typeof details === "object" && !Array.isArray(details)
      ? Object.fromEntries(Object.entries(details).slice(0, 10).map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 200)]))
      : {};
    await writeSecurityAudit({
      req,
      user: req.userDocument || req.user,
      action: safeAction,
      entity: "AdminNavigation",
      entityId: safePath,
      details: {
        section: safeSection,
        path: safePath,
        ...safeDetails
      }
    });
    return res.status(200).json({ success: true, message: "Activity logged." });
  } catch {
    return res.status(200).json({ success: true, message: "Activity logged (best effort)." });
  }
}
