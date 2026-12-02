# StudyForge — Agent Rules

## Engineering standards

- TypeScript is strict. Do not use `any`. Prefer precise types and validate untrusted data with Zod.
- The LLM is called ONLY from server code (`app/api/*`). Never expose API keys to the client. Only server-side environment variables may hold credentials.
- Every interactive element must be keyboard accessible with a visible focus state. Use semantic HTML and meet WCAG 2.1 AA contrast.
- Every UI component gets a unit test (Vitest + Testing Library).
- Keep files small. In `/components`, put one component per file.

## Commands

- `npm run dev` — start the development server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm test` — run the test suite once
- `npm run test:coverage` — run tests with coverage

## Environment

Copy `.env.example` to `.env.local` and fill in local values. Never commit `.env*` files except `.env.example`.

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
