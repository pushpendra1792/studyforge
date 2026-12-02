# StudyForge

Turn study notes or a topic into a structured summary, key concepts, and a five-question multiple-choice quiz. Built with Next.js (App Router), TypeScript, Tailwind CSS, and Zod.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

Copy `.env.example` to `.env.local` and fill in your own values:

```bash
cp .env.example .env.local
```

`LLM_*` variables are server-only. Never expose API keys to the browser.

## Scripts

| Command                 | Description                   |
| ----------------------- | ----------------------------- |
| `npm run dev`           | Start the development server  |
| `npm run build`         | Create a production build     |
| `npm run lint`          | Run ESLint                    |
| `npm test`              | Run the test suite once       |
| `npm run test:coverage` | Run tests with V8 coverage    |

## Project rules

See [AGENTS.md](./AGENTS.md) for engineering and accessibility standards.
