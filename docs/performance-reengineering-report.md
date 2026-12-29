# Performance reengineering: verification record

## Scope and deployment

Production client and server were on `26c066c2139b5b88a2b14303c80b6fe04d3a7950`; the prior optimization previews were on `39d73022bc62fe5f390931c5dd8919e3af8d595f`. Production aliases were not promoted. The server domain also serves the SPA, so it must be measured as a website, not replaced with a health response.

Production client: https://t-he-editing-table-client.vercel.app/

Production server: https://t-he-editing-table-server.vercel.app/

Both prior preview builds were ready. The server preview health response reported unavailable PostgreSQL and schema, and a CMS read returned 500 with a database authentication failure. Production health reported connected and schema ready. Preview database access must be repaired using a separately authorized, isolated database; never substitute the production connection. The frontend preview also needs the matching branch-scoped preview API URL.

## Findings and changes

Production client mobile transferred about 11.8 MB in the observed run, including approximately 6.3 MB media and 5.0 MB images. The grain layer was the reported LCP element. These are single baseline observations, not stable medians. Production and preview are different revisions; pushing a branch does not update production.

The previous optimization already split public/admin routes, deferred below-fold sections, and added mobile video variants and posters. This patch delays decorative playback until document load and browser idle, pauses off-screen videos, respects reduced-motion and data-saving preferences, and uses lossless WebP grain tiles. It excludes file paths from the SPA fallback so static files such as llms.txt can be served as files. Vercel routing still requires preview verification.

Lossless grain: light 70,739 to 49,262 bytes; dark 41,957 to 26,456 bytes. Initial static JS graph: 114,023 gzip bytes; entry 18,488; initial CSS 21,873. Mobile videos total 1,604,305 bytes. No dependencies or schema were changed. No production database writes or query tuning were performed without isolated query evidence.

## Local cold-load Lighthouse

Three sequential runs per mode against the built Vite preview, with Lighthouse storage reset enabled. These are local measurements, not Vercel results.

| Mode | Scores | Median LCP | Median TBT | Median SI | Median CLS |
| --- | --- | --- | --- | --- | --- |
| Mobile | 95, 98, 98 | 2.2 s | 90 ms | 1.5 s | 0.001 |
| Desktop | 100, 100, 100 | 0.6 s | 0 ms | 0.5 s | 0.002 |

Mobile transfer was approximately 1,902 KiB; desktop ranged from 5,144 to 5,880 KiB. The mobile target of 100 and 1.5 s LCP is not yet met. The video is intentionally retained; reducing its transfer further needs quality and playback verification.

## Verification and limitations

Client build, server build, lint, 59 PostgreSQL migration tests, 13 security tests, and the static delivery budget passed. Local browser smoke at 390, 768 and 1440 px confirmed the hero and three video elements without horizontal overflow. This is not a full visual regression or admin CRUD test.

The generated [API inventory](api-route-inventory.md) lists 230 canonical router registrations. Direct aliases are in app.js; handler names do not establish request/response contracts. Full authenticated CRUD, isolated load tests, query plans and database latency percentiles remain unverified. Production read-only health, public CMS and unauthenticated rejection checks were performed; do not infer full API correctness from those checks.

CI adds three-run Lighthouse checks and static bundle budgets. CI and deployed preview results must be checked after push. No production promotion was performed. Rollback before promotion is a revert of this patch on the feature branch; after an approved promotion, restore both prior production deployments together via Vercel, checking their SHA and health before changing aliases.
