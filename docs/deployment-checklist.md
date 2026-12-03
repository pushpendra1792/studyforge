# StudyForge production deployment checklist

Run through this list before promoting a deployment to production on Vercel.
Record evidence (screenshot, log query, or link) next to each item where useful.
Never paste secret values into this file.

## Environment

- [ ] All required environment variables are set in Vercel for the target
      environment. Names only:
  - [ ] `LLM_PROVIDER`
  - [ ] `LLM_API_KEY`
  - [ ] `LLM_MODEL`
  - [ ] `LLM_BASE_URL`
  - [ ] `LLM_FALLBACK_MODEL` (recommended for resilience)
  - [ ] `LLM_TIMEOUT_MS` (optional; defaults to 45000)
- [ ] No `.env*` file other than `.env.example` is tracked in git.
- [ ] `LLM_API_KEY` is available only to server code; no `NEXT_PUBLIC_` copy exists.

## Build and verification

- [ ] `npm run verify` is green locally.
- [ ] The GitHub Actions CI workflow is green for the commit being deployed.
- [ ] `app/api/generate/route.ts` still uses `maxDuration = 60`, and 60 seconds
      is allowed by the current Vercel plan (Hobby caps are lower than Pro).
- [ ] Security headers are present on the deployed preview:
      `X-Content-Type-Options: nosniff`,
      `Referrer-Policy: strict-origin-when-cross-origin`,
      `X-Frame-Options: DENY`, and a restrictive `Permissions-Policy`.

## Runtime checks

- [ ] `GET /api/health` returns HTTP 200 with `llmConfigured: true`.
- [ ] A fallback model is configured, and a forced primary failure still
      produces a valid study pack.
- [ ] Rate limiting behavior is understood: the current limiter is in-memory
      and per instance (5 requests per 60 seconds per IP per instance), so it
      is not a global limit across serverless instances or regions.
- [ ] Error states were manually tested:
  - [ ] invalid input (400)
  - [ ] invalid model output after retry (502)
  - [ ] timeout (504)
  - [ ] upstream unavailable (502)
  - [ ] rate limited (429 with visible countdown)
  - [ ] custom 404 page
  - [ ] custom error boundary page
- [ ] Keyboard navigation and visible focus work on the home, 404, and error pages.

## Accessibility and performance

- [ ] Lighthouse was run against the deployed preview, and the
      Performance, Accessibility, Best Practices, and SEO scores were recorded.
- [ ] axe was run on the home page (idle, success, and error states), the 404
      page, and the error boundary page with no violations.

## Known improvements

- [ ] Add a Content-Security-Policy after verifying a nonce or hash setup in a
      browser. It is intentionally omitted today because Next.js injects inline
      hydration scripts and styles, and an unverified CSP could break the app.
- [ ] Move rate limiting to shared storage (for example Upstash Redis) if a
      global limit across instances is required.
- [ ] Add real-user monitoring and error reporting.

## Rollback

- [ ] In Vercel, open Deployments, select the previous known-good deployment,
      and choose "Promote to Production".
- [ ] Or revert the bad commit on `main` (`git revert <sha>`) and push; CI will
      verify and Vercel will deploy the revert.
- [ ] After rollback, re-check `GET /api/health` and complete one real
      generation request.

## Monitoring

- [ ] An uptime check is configured for `GET /api/health` (expect HTTP 200 and
      `llmConfigured: true` when environment variables are present).
- [ ] Vercel logs are reviewed for the JSON `api_request` lines. Confirm they
      include `requestId`, `status`, `errorCode`, `durationMs`, and `modelUsed`,
      and that notes, prompts, API keys, and raw provider responses never appear.
- [ ] Alerts exist for elevated 5xx/429 rates and for `llmConfigured: false`
      after an environment change.

## Sign-off

- [ ] Deployed by: ______________________________  Date: ______________
- [ ] Reviewed by: ______________________________  Date: ______________
- [ ] Production URL: ____________________________________________________
- [ ] Notes / incident links: ____________________________________________
