# StudyForge performance audit

## Audit details

| Field | Value |
| --- | --- |
| Tool | Lighthouse (Chrome DevTools) |
| Tool version | 13.5.0 |
| Browser | Chrome 158.0.0.0 with devtools |
| Emulation | Mobile — Emulated Moto G Power, Slow 4G throttling |
| Session | Single page session, initial page load |
| URL | <https://studyforgecapstone.vercel.app/> |
| Captured | December 4, 2026, 12:25 AM GMT+5:30 (report header 12/4/26, 12:30 AM) |
| Raw report | [`docs/audit/lighthouse-before.pdf`](./audit/lighthouse-before.pdf) |

## BEFORE scores

| Category | Score |
| --- | --- |
| Performance | **93** |
| Accessibility | **100** |
| Best Practices | **100** |
| SEO | **100** |

Core metrics:

| Metric | Value |
| --- | --- |
| First Contentful Paint (FCP) | 1.5 s |
| Largest Contentful Paint (LCP) | 1.6 s |
| Total Blocking Time (TBT) | 300 ms |
| Cumulative Layout Shift (CLS) | 0 |
| Speed Index | 1.5 s |

Accessibility, Best Practices, and SEO had no scored failures. The findings
below are performance opportunities.

## Findings and changes

### 1. Network dependency tree

- **Before:** Lighthouse flagged the critical request chain as a performance
  insight.
- **Change:** Tailwind CSS is now inlined into the HTML via
  `experimental.inlineCss`, removing the stylesheet request from the critical
  path. The study-pack schema and Zod are now loaded with a dynamic import, so
  the 106 KB Zod chunk is no longer part of the initial dependency graph.
- **Files:** `next.config.ts`, `hooks/useStudyPack.ts`

### 2. Render-blocking requests

- **Before:** The stylesheet was a render-blocking request.
- **Change:** Enabled `experimental.inlineCss` in the Next.js config. The
  production build now emits a `<style>` block and no
  `<link rel="stylesheet">` (verified in `.next/server/app/index.html`).
- **Files:** `next.config.ts`

### 3. Legacy JavaScript — estimated savings 14 KiB

- **Before:** Lighthouse estimated 14 KiB of legacy JavaScript/polyfills.
- **Change:** No application change. Next.js 16 already targets modern browsers
  (Chrome, Edge, and Firefox 111+, Safari 16.4+) and only ships conditional
  polyfills for older browsers. The remaining bytes are framework-level; fixing
  them would require custom bundling or dropping supported browsers. Kept as a
  documented, accepted residual rather than an invasive build change.

### 4. Reduce JavaScript execution time — 1.4 s

- **Before:** 1.4 s spent parsing, compiling, and executing JavaScript.
- **Change:** Zod and `StudyPackSchema` are no longer statically imported by the
  client hook. They are imported only after a successful API response, so the
  initial page parse/execute work no longer includes the Zod library or schema
  construction. The error response is checked with a small hand-written type
  guard instead.
- **Files:** `hooks/useStudyPack.ts`
- **Regression tests:** `hooks/useStudyPack.test.tsx`

### 5. Minimize main-thread work — 2.3 s

- **Before:** 2.3 s of main-thread work during load.
- **Change:** The same Zod deferral removes its parse/compile/execute cost from
  the initial load, and inline CSS removes the render-blocking stylesheet
  round trip.
- **Files:** `hooks/useStudyPack.ts`, `next.config.ts`

### 6. Reduce unused JavaScript — estimated savings 300 KiB

- **Before:** About 300 KiB of JavaScript was downloaded but unused during the
  initial load.
- **Change:** Removed the static client import of Zod and the study-pack schema
  from `hooks/useStudyPack.ts`. In the production build, the Zod chunk
  (`240w8l5hp0o09.js`, 106,052 bytes) is no longer referenced by the initial
  HTML and is fetched only after a successful generation request.
- **Files:** `hooks/useStudyPack.ts`
- **Regression tests:** `hooks/useStudyPack.test.tsx` includes a source guard
  that fails if a static `zod` or `@/lib/schema` import is reintroduced, and a
  test that schema validation still runs after the lazy import resolves.

### 7. Avoid long main-thread tasks — 8 long tasks found

- **Before:** 8 long tasks during page load.
- **Change:** Addressed indirectly by removing the 106 KB Zod chunk from the
  initial bundle and eliminating the stylesheet request, both of which shorten
  the work required before the page becomes interactive.
- **Files:** `hooks/useStudyPack.ts`, `next.config.ts`

## Not changed (unscored opportunities)

These appeared only as informational "Trust and safety" opportunities and did
not affect the Best Practices score:

- **CSP, COOP, Trusted Types:** A Content-Security-Policy is still deferred
  because Next.js injects inline hydration scripts/styles and an unverified CSP
  could break the app. This remains a known improvement in
  `docs/deployment-checklist.md`.

## Verification

- `npm run verify` — lint, full test suite, and production build.
- Production build inspection:
  - Initial HTML has inline `<style>` and no render-blocking stylesheet link.
  - Initial HTML does not reference the Zod chunk; it is emitted as a lazy
    chunk and imported only after a successful generation request.

## AFTER scores

Re-run Lighthouse against <https://studyforgecapstone.vercel.app/> with the same
mobile emulation (Moto G Power, Slow 4G) after deploying these changes, then
fill in the table below.

| Category | After |
| --- | --- |
| Performance | |
| Accessibility | |
| Best Practices | |
| SEO | |

| Metric | After |
| --- | --- |
| First Contentful Paint (FCP) | |
| Largest Contentful Paint (LCP) | |
| Total Blocking Time (TBT) | |
| Cumulative Layout Shift (CLS) | |
| Speed Index | |
