import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import NotFound from "@/app/not-found";
import { axe } from "@/test-utils/axe";

describe("NotFound", () => {
  it("explains the missing page and links back to the start", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /could not find that page/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to the start/i }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: /skip to main content/i }),
    ).toHaveAttribute("href", "#main");
    expect(
      screen.getByText(/AI-generated content can be inaccurate/i),
    ).toBeInTheDocument();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<NotFound />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
