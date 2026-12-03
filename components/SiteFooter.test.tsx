import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/SiteFooter";
import { axe } from "@/test-utils/axe";

describe("SiteFooter", () => {
  it("renders the AI accuracy disclaimer", () => {
    render(<SiteFooter />);

    expect(
      screen.getByText(/AI-generated content can be inaccurate/i),
    ).toBeInTheDocument();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<SiteFooter />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
