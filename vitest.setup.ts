import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest globals are disabled in this project, so Testing Library's automatic
// cleanup is not registered. Do it explicitly for every test file.
afterEach(() => {
  cleanup();
});
