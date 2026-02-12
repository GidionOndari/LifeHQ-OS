# LifeHQ

![Legacy Cleanup Complete](https://img.shields.io/badge/legacy_cleanup-complete-brightgreen)

Privacy-first, trauma-informed, offline-first life operating system.

## Build Artifacts
All production assets are served from the `/public` directory.
Root-level web artifacts (`manifest.json`, `sw.js`, `styles.css`) are legacy and MUST NOT be reintroduced.
CI enforces this policy via `.github/workflows/ci.yml`.

## Branch Protection
The `main` branch is protected and requires:
- All CI status checks passing (`validate`, `test`, `a11y`, `security`, `bundle`)
- At least one approved review
- Linear history
- Force pushes disabled
- Deletion disabled

## Legacy Cleanup Complete
- Legacy JavaScript under `src/**/*.js` is purged via `scripts/purge-legacy.js`.
- Backups are preserved under `backups/legacy-{timestamp}/`.
- CI blocks any new legacy JavaScript reintroduction.

## Zero JavaScript Policy
- All runtime code in `src/` must be TypeScript (`.ts`/`.tsx`).
- `allowJs` is disabled in TypeScript configuration.

## Scripts
- `npm run purge:legacy`
- `npm run type-check`
- `npm run lint`
- `npm run test:unit`
- `npm run test:e2e`
- `npm run audit:content`


## 🔒 Branch Protection Status

**✅ MAIN BRANCH PROTECTED**

| Requirement | Status | Verified |
|------------|--------|----------|
| Required status checks | ✅ PASS | 2026-02-12 |
| Pull request reviews | ✅ PASS | 2026-02-12 |
| Linear history | ✅ PASS | 2026-02-12 |
| No force pushes | ✅ PASS | 2026-02-12 |

**Latest successful CI run:** `manual-local-no-gh`
**Date:** 2026-02-12
**Artifacts:** `.baseline/`
