import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoadingState } from "@/components/LoadingState";
import { axe } from "@/test-utils/axe";

describe("LoadingState", () => {
  it("announces that the study pack is being built", () => {
    render(<LoadingState />);

    const status = screen.getByRole("status");

    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveTextContent(/building your study pack/i);
    expect(status).toHaveTextContent(/writing quiz questions/i);
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<LoadingState />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
