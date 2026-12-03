# Testing

## Run

| Command | What it does |
| --- | --- |
| `npm test` | Run the full Vitest suite once. |
| `npm run test:coverage` | Run the suite with V8 coverage. |
| `npm run verify` | Run lint, tests, and a production build (the CI gate). |

The LLM is mocked in tests, so no API key or network access is required.

## Stack and layout

- **Vitest 5** with the React plugin and the **jsdom** environment.
- **Testing Library** (`@testing-library/react`, `user-event`) for rendering and interaction.
- **vitest-axe** for WCAG 2.1 A/AA checks, wrapped by `test-utils/axe.ts`.
- Tests are co-located with the code as `*.test.ts` or `*.test.tsx`.
- Coverage is measured for `components/**`, `hooks/**`, and `lib/**`, with a 70% threshold for statements, branches, functions, and lines (`vitest.config.mts`).

## Latest results

From the most recent `npm run test:coverage` run:

- **23 test files, 100 tests passing.**
- Statements: **92.79%** (309/333)
- Branches: **89.95%** (224/249)
- Functions: **98.38%** (61/62)
- Lines: **93.51%** (303/324)

## What is covered

- **Components:** render, interaction, validation, focus, and axe checks for every component.
- **`hooks/useStudyPack`:** success, invalid output, rate limiting, offline handling, unmount aborts, lazy schema validation, and a guard against re-adding Zod to the initial client bundle.
- **`lib`:** LLM configuration and provider requests, prompt construction, parsing and schema validation, rate limiting, error messages/statuses, timeouts, and sample data.
- **Pages:** the home page integration flow, custom 404, and error boundary.
- **Config:** security headers and inline CSS settings in `next.config.ts`.

## CI

`.github/workflows/ci.yml` runs on every push and pull request to `main`:

```text
npm ci
npm run verify
```

CI uses Node 22 and needs no secrets because the LLM is mocked.

## Current gaps

- No browser-level E2E tests (Playwright/Cypress); the suite runs in jsdom.
- No real provider calls or contract tests against Anthropic/OpenAI.
- No visual regression tests.
- The rate limiter's prune/hard-cap branches are not fully exercised, which is why the `lib` branch percentage is below the overall average.
