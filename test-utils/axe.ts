import { configureAxe } from "vitest-axe";

// Restrict axe to WCAG 2.1 A/AA, which is the bar set in AGENTS.md. axe's
// best-practice rules (for example landmark/heading-order checks) assume a
// complete page and flag isolated components rendered in a test container.
export const axe = configureAxe({
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
  },
  rules: {
    // axe needs a real layout and canvas to compute rendered colours. jsdom
    // provides neither, so the rule can only report "incomplete" while
    // logging getContext warnings. The other WCAG 2.1 A/AA checks still run.
    "color-contrast": { enabled: false },
  },
});
