# Registered API routes

Generated from Express routers. See server/src/app.js for aliases and additional direct routes. Handler names are not a substitute for authorization or contract tests. No requests are made.

| Method | Canonical path | Registered handlers |
| --- | --- | --- |
| GET | `/api/v1/health` | middleware |
| GET | `/api/v1/health/redis` | middleware |
| POST | `/api/v1/auth/login` | middleware, login |
| POST | `/api/v1/auth/reset-admin` | middleware, resetDefaultAdmin |
| GET | `/api/v1/auth/reset-admin` | middleware, resetDefaultAdmin |
| POST | `/api/v1/auth/reset` | middleware, resetDefaultAdmin |
| GET | `/api/v1/auth/reset` | middleware, resetDefaultAdmin |
| POST | `/api/v1/auth/2fa/verify` | middleware, verifyLoginTwoFactor |
| POST | `/api/v1/auth/2fa/otp/verify` | middleware, verifyEmailOtp |
| POST | `/api/v1/auth/2fa/otp/resend` | middleware, resendEmailOtp |
| POST | `/api/v1/auth/2fa/verify-otp` | middleware, verifyEmailOtp |
| POST | `/api/v1/auth/2fa/resend-otp` | middleware, resendEmailOtp |
| POST | `/api/v1/auth/otp/verify` | middleware, verifyEmailOtp |
| POST | `/api/v1/auth/otp/resend` | middleware, resendEmailOtp |
| POST | `/api/v1/auth/2fa/setup/begin` | middleware, beginTwoFactorSetup |
| POST | `/api/v1/auth/2fa/setup/verify` | middleware, verifyTwoFactorSetup |
| POST | `/api/v1/auth/logout` | authenticate, logout |
| GET | `/api/v1/auth/me` | authenticate, getMe |
| POST | `/api/v1/auth/security/2fa/setup/begin` | authenticate, middleware, beginTwoFactorSetup |
| POST | `/api/v1/auth/security/2fa/setup/verify` | authenticate, middleware, verifyTwoFactorSetup |
| POST | `/api/v1/auth/initialize-admin` | middleware, initializeAdmin |
| GET | `/api/v1/cms/settings/admin` | authenticate, middleware, getAdminSiteSettings |
| GET | `/api/v1/cms/settings` | getSiteSettings |
| GET | `/api/v1/cms/services` | getAll |
| GET | `/api/v1/cms/services/admin` | authenticate, middleware, getAdmin |
| POST | `/api/v1/cms/services` | authenticate, middleware, create |
| PUT | `/api/v1/cms/services/reorder` | authenticate, middleware, reorder |
| PATCH | `/api/v1/cms/services/reorder` | authenticate, middleware, reorder |
| POST | `/api/v1/cms/services/bulk-delete` | authenticate, middleware, bulkDelete |
| PUT | `/api/v1/cms/services/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/services/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/services/:id/status` | authenticate, middleware, updateStatus |
| DELETE | `/api/v1/cms/services/:id` | authenticate, middleware, delete |
| GET | `/api/v1/cms/services/:id` | getOne |
| GET | `/api/v1/cms/portfolio` | getAll |
| GET | `/api/v1/cms/portfolio/admin` | authenticate, middleware, getAdmin |
| POST | `/api/v1/cms/portfolio` | authenticate, middleware, create |
| PUT | `/api/v1/cms/portfolio/reorder` | authenticate, middleware, reorder |
| PATCH | `/api/v1/cms/portfolio/reorder` | authenticate, middleware, reorder |
| POST | `/api/v1/cms/portfolio/bulk-delete` | authenticate, middleware, bulkDelete |
| PUT | `/api/v1/cms/portfolio/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/portfolio/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/portfolio/:id/status` | authenticate, middleware, updateStatus |
| DELETE | `/api/v1/cms/portfolio/:id` | authenticate, middleware, delete |
| GET | `/api/v1/cms/portfolio/:id` | getOne |
| GET | `/api/v1/cms/collaborations/global-reach/admin` | authenticate, middleware, getGlobalReachSettings |
| GET | `/api/v1/cms/collaborations/global-reach` | getGlobalReachSettings |
| PUT | `/api/v1/cms/collaborations/global-reach` | authenticate, middleware, updateGlobalReachSettings |
| POST | `/api/v1/cms/collaborations/global-reach` | authenticate, middleware, updateGlobalReachSettings |
| GET | `/api/v1/cms/global-reach/admin` | authenticate, middleware, getGlobalReachSettings |
| GET | `/api/v1/cms/global-reach` | getGlobalReachSettings |
| PUT | `/api/v1/cms/global-reach` | authenticate, middleware, updateGlobalReachSettings |
| POST | `/api/v1/cms/global-reach` | authenticate, middleware, updateGlobalReachSettings |
| POST | `/api/v1/cms/collaborations/demo/seed` | authenticate, middleware, seedCollaborationsDemo |
| DELETE | `/api/v1/cms/collaborations/demo` | authenticate, middleware, clearCollaborationsDemo |
| GET | `/api/v1/cms/collaborations` | getAll |
| GET | `/api/v1/cms/collaborations/admin` | authenticate, middleware, getAdmin |
| POST | `/api/v1/cms/collaborations` | authenticate, middleware, create |
| PUT | `/api/v1/cms/collaborations/reorder` | authenticate, middleware, reorder |
| PATCH | `/api/v1/cms/collaborations/reorder` | authenticate, middleware, reorder |
| POST | `/api/v1/cms/collaborations/bulk-delete` | authenticate, middleware, bulkDelete |
| PUT | `/api/v1/cms/collaborations/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/collaborations/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/collaborations/:id/status` | authenticate, middleware, updateStatus |
| DELETE | `/api/v1/cms/collaborations/:id` | authenticate, middleware, delete |
| GET | `/api/v1/cms/collaborations/:id` | getOne |
| GET | `/api/v1/cms/blog` | getAll |
| GET | `/api/v1/cms/blog/admin` | authenticate, middleware, getAdmin |
| POST | `/api/v1/cms/blog` | authenticate, middleware, create |
| PUT | `/api/v1/cms/blog/reorder` | authenticate, middleware, reorder |
| PATCH | `/api/v1/cms/blog/reorder` | authenticate, middleware, reorder |
| POST | `/api/v1/cms/blog/bulk-delete` | authenticate, middleware, bulkDelete |
| PUT | `/api/v1/cms/blog/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/blog/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/blog/:id/status` | authenticate, middleware, updateStatus |
| DELETE | `/api/v1/cms/blog/:id` | authenticate, middleware, delete |
| GET | `/api/v1/cms/blog/:id` | getOne |
| GET | `/api/v1/cms/blogs` | getAll |
| GET | `/api/v1/cms/blogs/admin` | authenticate, middleware, getAdmin |
| POST | `/api/v1/cms/blogs` | authenticate, middleware, create |
| PUT | `/api/v1/cms/blogs/reorder` | authenticate, middleware, reorder |
| PATCH | `/api/v1/cms/blogs/reorder` | authenticate, middleware, reorder |
| POST | `/api/v1/cms/blogs/bulk-delete` | authenticate, middleware, bulkDelete |
| PUT | `/api/v1/cms/blogs/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/blogs/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/blogs/:id/status` | authenticate, middleware, updateStatus |
| DELETE | `/api/v1/cms/blogs/:id` | authenticate, middleware, delete |
| GET | `/api/v1/cms/blogs/:id` | getOne |
| GET | `/api/v1/cms/team` | getAll |
| GET | `/api/v1/cms/team/admin` | authenticate, middleware, getAdmin |
| POST | `/api/v1/cms/team` | authenticate, middleware, create |
| PUT | `/api/v1/cms/team/reorder` | authenticate, middleware, reorder |
| PATCH | `/api/v1/cms/team/reorder` | authenticate, middleware, reorder |
| POST | `/api/v1/cms/team/bulk-delete` | authenticate, middleware, bulkDelete |
| PUT | `/api/v1/cms/team/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/team/:id` | authenticate, middleware, update |
| PATCH | `/api/v1/cms/team/:id/status` | authenticate, middleware, updateStatus |
| DELETE | `/api/v1/cms/team/:id` | authenticate, middleware, delete |
| GET | `/api/v1/cms/team/:id` | getOne |
| GET | `/api/v1/cms/about-me` | getPublicAboutMe |
| GET | `/api/v1/cms/about-me/admin` | authenticate, middleware, getAdminAboutMe |
| PUT | `/api/v1/cms/about-me` | authenticate, middleware, updateAboutMe |
| POST | `/api/v1/cms/about-me` | authenticate, middleware, updateAboutMe |
| GET | `/api/v1/cms/stats` | authenticate, middleware, getDashboardStats |
| GET | `/api/v1/cms/enquiries` | authenticate, middleware, getEnquiries |
| PATCH | `/api/v1/cms/enquiries/:id/status` | authenticate, middleware, updateEnquiryStatus |
| DELETE | `/api/v1/cms/enquiries/:id` | authenticate, middleware, deleteEnquiry |
| POST | `/api/v1/cms/settings` | authenticate, middleware, updateSiteSetting |
| GET | `/api/v1/cms/audit-logs` | authenticate, middleware, getAuditLogs |
| GET | `/api/v1/cms/users` | authenticate, middleware, getUsers |
| POST | `/api/v1/cms/users` | authenticate, middleware, createUser |
| DELETE | `/api/v1/cms/users/:id` | authenticate, middleware, deleteUser |
| POST | `/api/v1/security/activity` | authenticate, handleAsyncRoute |
| GET | `/api/v1/security/me` | authenticate, handleAsyncRoute |
| POST | `/api/v1/security/password` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/security/recovery-codes` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/security/2fa/disable` | authenticate, middleware, handleAsyncRoute |
| DELETE | `/api/v1/security/devices/:id` | authenticate, middleware, handleAsyncRoute |
| DELETE | `/api/v1/security/sessions/:id` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/security/sessions/revoke-others` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/security/admin/users` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/security/admin/users/:id/requirement` | authenticate, middleware, middleware, handleAsyncRoute |
| POST | `/api/v1/security/admin/users/:id/reset-2fa` | authenticate, middleware, middleware, handleAsyncRoute |
| POST | `/api/v1/security/admin/users/:id/revoke-sessions` | authenticate, middleware, middleware, handleAsyncRoute |
| POST | `/api/v1/security/admin/users/:id/unlock` | authenticate, middleware, middleware, handleAsyncRoute |
| GET | `/api/v1/security/policy` | authenticate, middleware, handleAsyncRoute |
| PUT | `/api/v1/security/policy` | authenticate, middleware, middleware, handleAsyncRoute |
| GET | `/api/v1/security/audit-logs` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/upload/config` | authenticate, middleware, getUploadConfig |
| POST | `/api/v1/upload/record-media` | authenticate, middleware, recordUploadedMedia |
| POST | `/api/v1/upload/chunked/start` | authenticate, middleware, beginChunkedUpload |
| POST | `/api/v1/upload/chunked/part` | authenticate, middleware, multerMiddleware, uploadChunk |
| POST | `/api/v1/upload/chunked/finish` | authenticate, middleware, finishChunkedUpload |
| POST | `/api/v1/upload/chunked/abort` | authenticate, middleware, abortChunkedUpload |
| POST | `/api/v1/upload/single` | authenticate, middleware, multerMiddleware, uploadSingleMedia |
| POST | `/api/v1/upload/multiple` | authenticate, middleware, multerMiddleware, uploadMultipleMedia |
| GET | `/api/v1/media` | authenticate, middleware, getMediaFiles |
| POST | `/api/v1/media/upload` | authenticate, middleware, multerMiddleware, uploadMedia |
| DELETE | `/api/v1/media/:id` | authenticate, middleware, deleteMedia |
| POST | `/api/v1/enquiries` | createEnquiry |
| POST | `/api/v1/reviews/upload` | middleware, multerMiddleware, handleAsyncRoute |
| POST | `/api/v1/reviews` | middleware, handleAsyncRoute |
| GET | `/api/v1/reviews` | handleAsyncRoute |
| GET | `/api/v1/reviews/featured` | handleAsyncRoute |
| GET | `/api/v1/reviews/admin/stats` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/reviews/admin/export-csv` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/reviews/admin/bulk-action` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/reviews/admin` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/reviews/admin` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/reviews/admin/:id` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/reviews/admin/:id/approve` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/reviews/admin/:id/reject` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/reviews/admin/:id/feature` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/reviews/admin/:id/verify` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/reviews/admin/:id/reply` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/reviews/admin/:id` | authenticate, middleware, handleAsyncRoute |
| DELETE | `/api/v1/reviews/admin/:id` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/careers` | handleAsyncRoute |
| GET | `/api/v1/careers/jobs` | handleAsyncRoute |
| GET | `/api/v1/careers/jobs/:id` | handleAsyncRoute |
| GET | `/api/v1/careers/content` | handleAsyncRoute |
| POST | `/api/v1/careers/apply` | multerMiddleware, handleAsyncRoute |
| GET | `/api/v1/careers/admin/stats` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/careers/admin/jobs` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/careers/admin/jobs` | authenticate, middleware, handleAsyncRoute |
| PUT | `/api/v1/careers/admin/jobs/:id` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/careers/admin/jobs/:id` | authenticate, middleware, handleAsyncRoute |
| DELETE | `/api/v1/careers/admin/jobs/:id` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/careers/admin/jobs/:id/status` | authenticate, middleware, handleAsyncRoute |
| POST | `/api/v1/careers/admin/jobs/:id/duplicate` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/careers/admin/applications` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/careers/admin/applications/:id` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/careers/admin/applications/:id/resume` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/careers/admin/applications/:id/status` | authenticate, middleware, handleAsyncRoute |
| PATCH | `/api/v1/careers/admin/applications/:id/notes` | authenticate, middleware, handleAsyncRoute |
| DELETE | `/api/v1/careers/admin/applications/:id` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/careers/admin/content` | authenticate, middleware, handleAsyncRoute |
| PUT | `/api/v1/careers/admin/content` | authenticate, middleware, handleAsyncRoute |
| GET | `/api/v1/maintenance/cleanup-expired` | middleware |
| GET | `/api/v1/contact` | getPublicContactInfo |
| GET | `/api/v1/admin/contact/settings` | authenticate, getAdminSettings |
| PUT | `/api/v1/admin/contact/settings` | authenticate, updateAdminSettings |
| GET | `/api/v1/admin/contact/phones` | authenticate, getAdminPhones |
| POST | `/api/v1/admin/contact/phones` | authenticate, createAdminPhone |
| PATCH | `/api/v1/admin/contact/phones/reorder` | authenticate, reorderAdminPhones |
| PUT | `/api/v1/admin/contact/phones/reorder` | authenticate, reorderAdminPhones |
| PUT | `/api/v1/admin/contact/phones/:id` | authenticate, updateAdminPhone |
| DELETE | `/api/v1/admin/contact/phones/:id` | authenticate, deleteAdminPhone |
| GET | `/api/v1/admin/contact/emails` | authenticate, getAdminEmails |
| POST | `/api/v1/admin/contact/emails` | authenticate, createAdminEmail |
| PATCH | `/api/v1/admin/contact/emails/reorder` | authenticate, reorderAdminEmails |
| PUT | `/api/v1/admin/contact/emails/reorder` | authenticate, reorderAdminEmails |
| PUT | `/api/v1/admin/contact/emails/:id` | authenticate, updateAdminEmail |
| DELETE | `/api/v1/admin/contact/emails/:id` | authenticate, deleteAdminEmail |
| GET | `/api/v1/admin/contact/offices` | authenticate, getAdminOffices |
| POST | `/api/v1/admin/contact/offices` | authenticate, createAdminOffice |
| PATCH | `/api/v1/admin/contact/offices/reorder` | authenticate, reorderAdminOffices |
| PUT | `/api/v1/admin/contact/offices/reorder` | authenticate, reorderAdminOffices |
| PUT | `/api/v1/admin/contact/offices/:id` | authenticate, updateAdminOffice |
| DELETE | `/api/v1/admin/contact/offices/:id` | authenticate, deleteAdminOffice |
| GET | `/api/v1/admin/contact/hours` | authenticate, getAdminWorkingHours |
| POST | `/api/v1/admin/contact/hours` | authenticate, createAdminWorkingHours |
| PATCH | `/api/v1/admin/contact/hours/reorder` | authenticate, reorderAdminWorkingHours |
| PUT | `/api/v1/admin/contact/hours/reorder` | authenticate, reorderAdminWorkingHours |
| PUT | `/api/v1/admin/contact/hours/:id` | authenticate, updateAdminWorkingHours |
| DELETE | `/api/v1/admin/contact/hours/:id` | authenticate, deleteAdminWorkingHours |
| GET | `/api/v1/video-showcase` | getPublicVideos |
| GET | `/api/v1/video-showcase/settings` | getPublicSettings |
| GET | `/api/v1/video-showcase/:slug` | getPublicVideoBySlug |
| POST | `/api/v1/video-showcase/:id/impression` | trackImpression |
| POST | `/api/v1/video-showcase/:id/play` | trackPlay |
| POST | `/api/v1/video-showcase/:id/complete` | trackComplete |
| POST | `/api/v1/video-showcase/:id/cta-click` | trackCtaClick |
| GET | `/api/v1/admin/video-showcase` | authenticate, getAdminVideos |
| POST | `/api/v1/admin/video-showcase` | authenticate, createAdminVideo |
| GET | `/api/v1/admin/video-showcase/settings` | authenticate, getAdminSettings |
| PUT | `/api/v1/admin/video-showcase/settings` | authenticate, updateAdminSettings |
| GET | `/api/v1/admin/video-showcase/analytics` | authenticate, getAdminAnalytics |
| GET | `/api/v1/admin/video-showcase/activity-logs` | authenticate, getAdminActivityLogs |
| PATCH | `/api/v1/admin/video-showcase/reorder` | authenticate, reorderAdminVideos |
| PUT | `/api/v1/admin/video-showcase/reorder` | authenticate, reorderAdminVideos |
| POST | `/api/v1/admin/video-showcase/bulk-action` | authenticate, bulkAdminAction |
| GET | `/api/v1/admin/video-showcase/:id` | authenticate, getAdminVideoById |
| PUT | `/api/v1/admin/video-showcase/:id` | authenticate, updateAdminVideo |
| DELETE | `/api/v1/admin/video-showcase/:id` | authenticate, softDeleteAdminVideo |
| DELETE | `/api/v1/admin/video-showcase/:id/permanent` | authenticate, middleware, permanentDeleteAdminVideo |
| PATCH | `/api/v1/admin/video-showcase/:id/status` | authenticate, toggleAdminStatus |
| PATCH | `/api/v1/admin/video-showcase/:id/featured` | authenticate, toggleAdminFeatured |
| POST | `/api/v1/admin/video-showcase/:id/duplicate` | authenticate, duplicateAdminVideo |
| POST | `/api/v1/admin/video-showcase/:id/restore` | authenticate, restoreAdminVideo |
