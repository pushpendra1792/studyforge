/* eslint-disable @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars -- Declaration merging requires an empty extension of AxeMatchers with the exact type parameters used by Vitest's Assertion interface. */
import type { AxeMatchers } from "vitest-axe";

// vitest-axe 0.1.0 ships its types for the old global `Vi` namespace. Vitest 5
// augments the `vitest` module instead, so declare the matcher here.
declare module "vitest" {
  interface Assertion<
    R extends void | Promise<void> = void,
    T = unknown,
  > extends AxeMatchers {}

  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
